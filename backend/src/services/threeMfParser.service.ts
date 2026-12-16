import AdmZip from 'adm-zip';
import crypto from 'crypto';
import { XMLParser } from 'fast-xml-parser';
import fs from 'fs';
import path from 'path';
import { env } from '../config/env';
import { AppError } from '../utils/appError';

export interface ParseThreeMfOptions {
  unitsPerPlate?: number;
  filamentCostPerGram?: number;
}

export interface ParsedThreeMfFilament {
  id: string;
  type: string;
  color: string | null;
  usedGrams: number;
  usedMeters: number | null;
}

export interface ParsedThreeMfResult {
  platePreviewUrl: string | null;
  totalWeightGrams: number;
  weightPerUnitGrams: number;
  printTimeSeconds: number;
  printTimePerUnitSeconds: number;
  unitsPerPlate: number;
  material: string;
  filaments: ParsedThreeMfFilament[];
  estimatedFilamentCostPerPlate: number | null;
  estimatedFilamentCostPerUnit: number | null;
  isSliced: boolean;
  warning: string | null;
  source: 'slice_info' | 'gcode' | 'mixed' | 'project_only';
}

interface XmlMetadataNode {
  '@_key'?: string;
  '@_value'?: string | number;
}

interface XmlFilamentNode {
  '@_id'?: string | number;
  '@_type'?: string;
  '@_color'?: string;
  '@_used_g'?: string | number;
  '@_used_m'?: string | number;
}

interface XmlPlateNode {
  metadata?: XmlMetadataNode | XmlMetadataNode[];
  filament?: XmlFilamentNode | XmlFilamentNode[];
}

function toArray<T>(val: T | T[] | undefined): T[] {
  if (!val) return [];
  return Array.isArray(val) ? val : [val];
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function parseDurationToSeconds(raw: string): number {
  const trimmed = raw.trim();
  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    return Math.round(Number(trimmed));
  }

  let total = 0;
  const days = trimmed.match(/(\d+)\s*d/i);
  const hours = trimmed.match(/(\d+)\s*h/i);
  const minutes = trimmed.match(/(\d+)\s*m(?!s)/i);
  const seconds = trimmed.match(/(\d+)\s*s/i);

  if (days) total += Number(days[1]) * 86400;
  if (hours) total += Number(hours[1]) * 3600;
  if (minutes) total += Number(minutes[1]) * 60;
  if (seconds) total += Number(seconds[1]);

  return total;
}

export class ThreeMfParserService {
  private readonly uploadBaseDir: string;
  private readonly xmlParser: XMLParser;

  constructor(uploadBaseDir = env.UPLOAD_DIR) {
    this.uploadBaseDir = path.resolve(uploadBaseDir);
    this.xmlParser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
      parseAttributeValue: false,
    });
  }

  public async parseBuffer(
    buffer: Buffer,
    options: ParseThreeMfOptions = {}
  ): Promise<ParsedThreeMfResult> {
    if (!buffer || buffer.length === 0) {
      throw new AppError('Arquivo .gcode.3mf vazio', 400, 'EMPTY_3MF_FILE');
    }

    const unitsPerPlate =
      options.unitsPerPlate && options.unitsPerPlate >= 1
        ? Math.floor(options.unitsPerPlate)
        : 1;

    let zip: AdmZip;
    try {
      zip = new AdmZip(buffer);
    } catch {
      throw new AppError(
        'Arquivo .gcode.3mf inválido ou corrompido (ZIP ilegível)',
        400,
        'INVALID_3MF_ARCHIVE'
      );
    }

    const entries = zip.getEntries();
    if (entries.length === 0) {
      throw new AppError('Pacote .gcode.3mf sem entradas internas', 400, 'EMPTY_3MF_ARCHIVE');
    }

    const findEntry = (pattern: RegExp) =>
      entries.find((entry) => !entry.isDirectory && pattern.test(entry.entryName));

    // 1. Extract plate preview image
    const previewEntry =
      findEntry(/^Metadata\/plate_1\.png$/i) ??
      findEntry(/^Metadata\/plate_\d+\.png$/i) ??
      findEntry(/^Metadata\/thumbnail\.png$/i);

    let platePreviewUrl: string | null = null;
    if (previewEntry) {
      const platesDir = path.join(this.uploadBaseDir, 'plates');
      await fs.promises.mkdir(platesDir, { recursive: true });
      const filename = `${crypto.randomUUID()}.png`;
      const outputPath = path.join(platesDir, filename);
      await fs.promises.writeFile(outputPath, previewEntry.getData());
      platePreviewUrl = `/uploads/plates/${filename}`;
    }

    // 2. Parse Metadata/slice_info.config
    let sliceWeight = 0;
    let sliceTimeSeconds = 0;
    let sliceMaterial = '';
    const parsedFilaments: ParsedThreeMfFilament[] = [];
    let hasSliceInfo = false;

    const sliceInfoEntry = findEntry(/^Metadata\/slice_info\.config$/i);
    if (sliceInfoEntry) {
      try {
        const xmlText = sliceInfoEntry.getData().toString('utf-8');
        const parsedXml = this.xmlParser.parse(xmlText) as {
          config?: { plate?: XmlPlateNode | XmlPlateNode[] };
        };

        const plates = toArray(parsedXml?.config?.plate);
        const targetPlate =
          plates.find((plate) =>
            toArray(plate.metadata).some(
              (m) => m['@_key'] === 'index' && String(m['@_value']) === '1'
            )
          ) ?? plates[0];

        if (targetPlate) {
          hasSliceInfo = true;
          const metaList = toArray(targetPlate.metadata);
          for (const meta of metaList) {
            const key = meta['@_key'];
            const value = meta['@_value'];
            if (key === 'weight' && value !== undefined) {
              const num = Number(value);
              if (!Number.isNaN(num) && num > 0) sliceWeight = num;
            }
            if (key === 'prediction' && value !== undefined) {
              const num = Number(value);
              if (!Number.isNaN(num) && num > 0) sliceTimeSeconds = Math.round(num);
            }
          }

          const filamentList = toArray(targetPlate.filament);
          let filamentSum = 0;
          for (const f of filamentList) {
            const usedG = Number(f['@_used_g'] ?? 0);
            const usedM = f['@_used_m'] !== undefined ? Number(f['@_used_m']) : null;
            const type = (f['@_type'] ?? '').trim();
            if (!sliceMaterial && type) {
              sliceMaterial = type;
            }
            if (!Number.isNaN(usedG) && usedG > 0) {
              filamentSum += usedG;
            }
            parsedFilaments.push({
              id: String(f['@_id'] ?? parsedFilaments.length + 1),
              type: type || 'PLA',
              color: f['@_color'] ?? null,
              usedGrams: Number.isNaN(usedG) ? 0 : roundTo(usedG, 2),
              usedMeters: usedM !== null && !Number.isNaN(usedM) ? roundTo(usedM, 2) : null,
            });
          }

          if (sliceWeight <= 0 && filamentSum > 0) {
            sliceWeight = filamentSum;
          }
        }
      } catch {
        // Fallback to gcode header parsing below
      }
    }

    // 3. Parse Metadata/plate_*.gcode for missing or gcode-only metadata
    let gcodeWeight = 0;
    let gcodeTimeSeconds = 0;
    let gcodeMaterial = '';
    let hasGcodeData = false;

    const gcodeEntry =
      findEntry(/^Metadata\/plate_1\.gcode$/i) ??
      findEntry(/^Metadata\/plate_\d+\.gcode$/i) ??
      findEntry(/\.gcode$/i);

    if (gcodeEntry) {
      const gcodeText = gcodeEntry.getData().toString('utf-8');
      const headerChunk = gcodeText.slice(0, 64 * 1024);
      const footerChunk = gcodeText.length > 64 * 1024 ? gcodeText.slice(-32 * 1024) : '';
      const scanText = `${headerChunk}\n${footerChunk}`;

      // Weight regexes: Bambu Studio / OrcaSlicer / PrusaSlicer
      const weightMatch =
        scanText.match(/;\s*total filament weight \[g\]\s*[:=]\s*([^\r\n]+)/i) ??
        scanText.match(/;\s*filament used \[g\]\s*[:=]\s*([^\r\n]+)/i);

      if (weightMatch?.[1]) {
        const nums = weightMatch[1]
          .split(/[,;]/)
          .map((part) => Number(part.trim()))
          .filter((n) => !Number.isNaN(n) && n > 0);
        if (nums.length > 0) {
          gcodeWeight = nums.reduce((acc, n) => acc + n, 0);
          hasGcodeData = true;
        }
      }

      // Time regexes
      const timeMatch =
        scanText.match(/;\s*estimated printing time \(normal mode\)\s*[:=]\s*([^\r\n]+)/i) ??
        scanText.match(/;\s*total estimated time\s*[:=]\s*([^\r\n]+)/i) ??
        scanText.match(/;\s*model printing time\s*[:=]\s*([^\r\n]+)/i);

      if (timeMatch?.[1]) {
        const seconds = parseDurationToSeconds(timeMatch[1]);
        if (seconds > 0) {
          gcodeTimeSeconds = seconds;
          hasGcodeData = true;
        }
      }

      // Material regex
      const materialMatch = scanText.match(/;\s*filament_type\s*[:=]\s*([^\r\n]+)/i);
      if (materialMatch?.[1]) {
        const firstMat = materialMatch[1]
          .split(/[;,]/)
          .map((s) => s.trim().replace(/^"|"$/g, ''))
          .find((s) => s.length > 0);
        if (firstMat) {
          gcodeMaterial = firstMat;
          hasGcodeData = true;
        }
      }
    }

    const totalWeightGrams = roundTo(sliceWeight > 0 ? sliceWeight : gcodeWeight, 2);
    const printTimeSeconds = sliceTimeSeconds > 0 ? sliceTimeSeconds : gcodeTimeSeconds;

    let projectMaterial = '';
    if (!sliceMaterial && !gcodeMaterial) {
      const projectSettingsEntry = findEntry(/^Metadata\/project_settings\.config$/i);
      if (projectSettingsEntry) {
        try {
          const settings = JSON.parse(projectSettingsEntry.getData().toString('utf-8')) as {
            filament_type?: string[];
          };
          if (Array.isArray(settings.filament_type) && settings.filament_type[0]) {
            projectMaterial = String(settings.filament_type[0]).trim();
          }
        } catch {
          // Ignore invalid JSON
        }
      }
    }

    const material = (sliceMaterial || gcodeMaterial || projectMaterial || 'PLA').toUpperCase();

    if (totalWeightGrams <= 0 && printTimeSeconds <= 0 && !platePreviewUrl) {
      throw new AppError(
        'Não foi possível extrair metadados de fatiamento do arquivo .gcode.3mf',
        400,
        'UNPARSEABLE_3MF_METADATA'
      );
    }

    const isSliced = totalWeightGrams > 0 || printTimeSeconds > 0;
    const warning = isSliced
      ? null
      : 'Arquivo .3mf sem dados de fatiamento (somente projeto/preview). No Bambu Studio, use "Export plate sliced file" (.gcode.3mf) ou informe peso e tempo manualmente abaixo.';

    const weightPerUnitGrams = roundTo(totalWeightGrams / unitsPerPlate, 2);
    const printTimePerUnitSeconds = Math.round(printTimeSeconds / unitsPerPlate);

    const hasCost =
      typeof options.filamentCostPerGram === 'number' &&
      !Number.isNaN(options.filamentCostPerGram) &&
      options.filamentCostPerGram >= 0;

    const estimatedFilamentCostPerPlate = hasCost
      ? roundTo(totalWeightGrams * options.filamentCostPerGram!, 2)
      : null;
    const estimatedFilamentCostPerUnit = hasCost
      ? roundTo(weightPerUnitGrams * options.filamentCostPerGram!, 2)
      : null;

    const source: ParsedThreeMfResult['source'] =
      hasSliceInfo && hasGcodeData
        ? 'mixed'
        : hasSliceInfo
        ? 'slice_info'
        : hasGcodeData
        ? 'gcode'
        : 'project_only';

    return {
      platePreviewUrl,
      totalWeightGrams,
      weightPerUnitGrams,
      printTimeSeconds,
      printTimePerUnitSeconds,
      unitsPerPlate,
      material,
      filaments: parsedFilaments,
      estimatedFilamentCostPerPlate,
      estimatedFilamentCostPerUnit,
      isSliced,
      warning,
      source,
    };
  }
}

export const threeMfParserService = new ThreeMfParserService();
