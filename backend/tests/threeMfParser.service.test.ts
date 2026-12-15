import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import AdmZip from 'adm-zip';
import { ThreeMfParserService } from '../src/services/threeMfParser.service';
import { AppError } from '../src/utils/appError';

const TINY_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

test('ThreeMfParserService extracts slice_info.config, preview PNG, and calculates per-unit metrics', async () => {
  const tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'trem-util-3mf-'));
  try {
    const zip = new AdmZip();
    const sliceInfoXml = `<?xml version="1.0" encoding="UTF-8"?>
<config>
  <plate>
    <metadata key="index" value="1"/>
    <metadata key="prediction" value="5400"/>
    <metadata key="weight" value="96.40"/>
    <filament id="1" type="PETG" color="#FF6B00" used_m="32.10" used_g="96.40"/>
  </plate>
</config>`;

    zip.addFile('Metadata/slice_info.config', Buffer.from(sliceInfoXml, 'utf-8'));
    zip.addFile('Metadata/plate_1.png', Buffer.from(TINY_PNG_BASE64, 'base64'));

    const service = new ThreeMfParserService(tmpDir);
    const result = await service.parseBuffer(zip.toBuffer(), {
      unitsPerPlate: 4,
      filamentCostPerGram: 0.12,
    });

    assert.equal(result.totalWeightGrams, 96.4);
    assert.equal(result.weightPerUnitGrams, 24.1);
    assert.equal(result.printTimeSeconds, 5400);
    assert.equal(result.printTimePerUnitSeconds, 1350);
    assert.equal(result.unitsPerPlate, 4);
    assert.equal(result.material, 'PETG');
    assert.equal(result.source, 'slice_info');
    assert.equal(result.estimatedFilamentCostPerPlate, 11.57);
    assert.equal(result.estimatedFilamentCostPerUnit, 2.89);

    assert.ok(result.platePreviewUrl?.startsWith('/uploads/plates/'));
    const filename = path.basename(result.platePreviewUrl!);
    const savedImagePath = path.join(tmpDir, 'plates', filename);
    assert.equal(fs.existsSync(savedImagePath), true);
  } finally {
    await fs.promises.rm(tmpDir, { recursive: true, force: true });
  }
});

test('ThreeMfParserService falls back to Metadata/plate_1.gcode header parsing', async () => {
  const tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'trem-util-3mf-gcode-'));
  try {
    const zip = new AdmZip();
    const gcodeContent = `; HEADER_BLOCK_START
; estimated printing time (normal mode) = 1h 30m 20s
; filament_type = PLA;PLA
; filament used [g] = 20.5, 29.5
; HEADER_BLOCK_END
G28 ; home
`;
    zip.addFile('Metadata/plate_1.gcode', Buffer.from(gcodeContent, 'utf-8'));

    const service = new ThreeMfParserService(tmpDir);
    const result = await service.parseBuffer(zip.toBuffer(), {
      unitsPerPlate: 2,
    });

    assert.equal(result.totalWeightGrams, 50);
    assert.equal(result.weightPerUnitGrams, 25);
    assert.equal(result.printTimeSeconds, 5420);
    assert.equal(result.printTimePerUnitSeconds, 2710);
    assert.equal(result.material, 'PLA');
    assert.equal(result.platePreviewUrl, null);
    assert.equal(result.source, 'gcode');
  } finally {
    await fs.promises.rm(tmpDir, { recursive: true, force: true });
  }
});

test('ThreeMfParserService rejects invalid or corrupt ZIP buffers with AppError(400)', async () => {
  const tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'trem-util-3mf-err-'));
  try {
    const service = new ThreeMfParserService(tmpDir);
    await assert.rejects(
      () => service.parseBuffer(Buffer.from('not-a-zip-file', 'utf-8')),
      (err: unknown) => {
        assert.ok(err instanceof AppError);
        assert.equal(err.statusCode, 400);
        assert.equal(err.code, 'INVALID_3MF_ARCHIVE');
        return true;
      }
    );
  } finally {
    await fs.promises.rm(tmpDir, { recursive: true, force: true });
  }
});
