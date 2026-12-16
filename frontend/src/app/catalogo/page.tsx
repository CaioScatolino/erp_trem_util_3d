'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Upload, Box, Clock, Scale, Plus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { apiRequest, resolveAssetUrl } from '@/lib/api';
import { formatCurrencyBRL, formatDuration, formatGrams } from '@/lib/utils';
import { ParsedThreeMfPreview, Product, Supply, Filament } from '@/types';

export default function CatalogoPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [supplies, setSupplies] = useState<Supply[]>([]);
  const [filaments, setFilaments] = useState<Filament[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [unitsPerPlate, setUnitsPerPlate] = useState('1');
  const [parsing, setParsing] = useState(false);
  const [parsed, setParsed] = useState<ParsedThreeMfPreview | null>(null);

  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [weightPerUnitGrams, setWeightPerUnitGrams] = useState('0');
  const [printTimeMinutes, setPrintTimeMinutes] = useState('0');
  const [markup, setMarkup] = useState('2.5');
  const [suggestedPrice, setSuggestedPrice] = useState('');
  const [priceManuallyEdited, setPriceManuallyEdited] = useState(false);
  const [laborAndEnergyCost, setLaborAndEnergyCost] = useState('');
  const [selectedSupplies, setSelectedSupplies] = useState<Record<number, number>>({});
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [pData, sData, fData] = await Promise.all([
        apiRequest<Product[]>('/api/products'),
        apiRequest<Supply[]>('/api/supplies'),
        apiRequest<Filament[]>('/api/filaments?status=ACTIVE'),
      ]);
      setProducts(pData);
      setSupplies(sData);
      setFilaments(fData);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const getCostPerGram = useCallback(
    (material?: string): number | null => {
      const mat = (material || 'PLA').toUpperCase();
      const matching = filaments.filter((f) => f.material.toUpperCase() === mat);
      if (matching.length === 0) return null;
      return matching.reduce((sum, f) => sum + Number(f.costPerGram), 0) / matching.length;
    },
    [filaments]
  );

  const activeCostPerGram = getCostPerGram(parsed?.material);
  const hasRegisteredFilament = activeCostPerGram !== null;
  const estimatedFilamentCost =
    activeCostPerGram !== null ? Number(weightPerUnitGrams || 0) * activeCostPerGram : 0;
  const estimatedSuppliesCost = Object.entries(selectedSupplies).reduce(
    (sum, [supplyId, qty]) => {
      const sup = supplies.find((s) => s.id === Number(supplyId));
      return sum + (sup ? Number(sup.unitCost) * qty : 0);
    },
    0
  );
  const estimatedUnitCost =
    estimatedFilamentCost + estimatedSuppliesCost + Number(laborAndEnergyCost || 0);

  useEffect(() => {
    if (!parsed || priceManuallyEdited) return;
    if (!hasRegisteredFilament) {
      setSuggestedPrice('');
      return;
    }
    const nextPrice = estimatedUnitCost * Number(markup || 2.5);
    setSuggestedPrice(nextPrice.toFixed(2));
  }, [parsed, hasRegisteredFilament, estimatedUnitCost, markup, priceManuallyEdited]);

  async function handleParseFile() {
    if (!selectedFile) return;
    setParsing(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('unitsPerPlate', unitsPerPlate || '1');
      const costPerGram = getCostPerGram();
      if (costPerGram !== null) {
        formData.append('filamentCostPerGram', String(costPerGram));
      }

      const data = await apiRequest<ParsedThreeMfPreview>('/api/products/parse-3mf', {
        method: 'POST',
        body: formData,
      });
      setParsed(data);
      setWeightPerUnitGrams(String(data.weightPerUnitGrams));
      setPrintTimeMinutes(String(Math.round(data.printTimePerUnitSeconds / 60)));
      setPriceManuallyEdited(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setParsing(false);
    }
  }

  function toggleSupply(supplyId: number, checked: boolean) {
    setSelectedSupplies((prev) => {
      const next = { ...prev };
      if (checked) {
        next[supplyId] = next[supplyId] ?? 1;
      } else {
        delete next[supplyId];
      }
      return next;
    });
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!parsed) {
      setError('Analise um arquivo .gcode.3mf antes de salvar o SKU.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const linkedSupplies = Object.entries(selectedSupplies)
        .filter(([, qty]) => qty > 0)
        .map(([supplyId, quantityPerUnit]) => ({
          supplyId: Number(supplyId),
          quantityPerUnit,
        }));

      await apiRequest<Product>('/api/products', {
        method: 'POST',
        body: JSON.stringify({
          sku,
          name,
          defaultMaterial: parsed.material,
          weightPerUnitGrams: Number(weightPerUnitGrams || 0),
          printTimeSeconds: Math.round(Number(printTimeMinutes || 0) * 60),
          unitsPerPlate: parsed.unitsPerPlate,
          platePreviewUrl: parsed.platePreviewUrl,
          laborAndEnergyCost: Number(laborAndEnergyCost || 0),
          suggestedPrice: Number(suggestedPrice),
          supplies: linkedSupplies,
        }),
      });
      setSku('');
      setName('');
      setSelectedFile(null);
      setParsed(null);
      setSelectedSupplies({});
      await loadData();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#0F172A]">
          Catálogo Técnico (.gcode.3mf)
        </h1>
        <p className="text-sm text-[#475569]">
          Importação de arquivos fatiados do Bambu Studio com cálculo automático de peso, tempo e ficha de insumos.
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* .gcode.3mf Parser & Product Creation */}
      <Card>
        <CardHeader>
          <CardTitle>Importar Novo SKU via .gcode.3mf</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-6">
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Arquivo fatiado (.gcode.3mf)
              </label>
              <input
                type="file"
                accept=".3mf,.gcode.3mf"
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                className="block w-full text-sm text-[#475569] file:mr-3 file:py-2 file:px-3 file:rounded-md file:border file:border-[#E2E8F0] file:text-xs file:font-medium file:bg-[#F8FAFC] file:text-[#0F172A] hover:file:bg-slate-100"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Peças por Placa (unitsPerPlate)
              </label>
              <input
                type="number"
                min="1"
                value={unitsPerPlate}
                onChange={(e) => setUnitsPerPlate(e.target.value)}
                className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
              />
            </div>

            <div className="md:col-span-3">
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                disabled={!selectedFile || parsing}
                onClick={() => void handleParseFile()}
              >
                <Upload className="h-4 w-4" />
                {parsing ? 'Extraindo...' : 'Analisar .3mf'}
              </Button>
            </div>
          </div>

          {parsed && (
            <form
              onSubmit={handleSaveProduct}
              className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-4"
            >
              {parsed.warning && (
                <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  {parsed.warning}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-3">
                  {resolveAssetUrl(parsed.platePreviewUrl) ? (
                    <img
                      src={resolveAssetUrl(parsed.platePreviewUrl)!}
                      alt="Preview da placa"
                      className="w-full h-32 object-contain rounded-md border border-[#E2E8F0] bg-white p-2"
                    />
                  ) : (
                    <div className="w-full h-32 rounded-md border border-dashed border-[#E2E8F0] bg-white flex items-center justify-center text-xs text-[#475569]">
                      Sem preview PNG
                    </div>
                  )}
                </div>

                <div className="md:col-span-9 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-md border border-[#E2E8F0] bg-white p-3">
                    <span className="text-[11px] uppercase text-[#475569]">Material</span>
                    <p className="mt-1 font-semibold text-sm">{parsed.material}</p>
                  </div>
                  <div className="rounded-md border border-[#E2E8F0] bg-white p-3">
                    <label className="block text-[11px] uppercase text-[#475569]">
                      Peso / Peça (g)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={weightPerUnitGrams}
                      onChange={(e) => setWeightPerUnitGrams(e.target.value)}
                      className="mt-1 w-full h-8 rounded border border-[#E2E8F0] px-2 text-sm font-semibold tabular-nums"
                    />
                  </div>
                  <div className="rounded-md border border-[#E2E8F0] bg-white p-3">
                    <label className="block text-[11px] uppercase text-[#475569]">
                      Tempo / Peça (min)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={printTimeMinutes}
                      onChange={(e) => setPrintTimeMinutes(e.target.value)}
                      className="mt-1 w-full h-8 rounded border border-[#E2E8F0] px-2 text-sm font-semibold tabular-nums"
                    />
                  </div>
                  <div className="rounded-md border border-[#E2E8F0] bg-white p-3">
                    <span className="text-[11px] uppercase text-[#475569]">Fonte</span>
                    <p className="mt-1 font-mono text-xs">{parsed.source}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    SKU
                  </label>
                  <input
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="TU-SUP-001"
                    className="w-full h-10 rounded-md border border-[#E2E8F0] bg-white px-3 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Nome do Produto
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Bola de Natal Trem 3D"
                    className="w-full h-10 rounded-md border border-[#E2E8F0] bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Energia/Mão Obra (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={laborAndEnergyCost}
                    onChange={(e) => setLaborAndEnergyCost(e.target.value)}
                    placeholder="0.00"
                    className="w-full h-10 rounded-md border border-[#E2E8F0] bg-white px-3 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Markup (x)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    value={markup}
                    onChange={(e) => {
                      setMarkup(e.target.value);
                      setPriceManuallyEdited(false);
                    }}
                    className="w-full h-10 rounded-md border border-[#E2E8F0] bg-white px-3 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Preço Sugerido (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={suggestedPrice}
                    onChange={(e) => {
                      setSuggestedPrice(e.target.value);
                      setPriceManuallyEdited(true);
                    }}
                    className="w-full h-10 rounded-md border border-[#E2E8F0] bg-white px-3 text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                  />
                </div>
              </div>

              {!hasRegisteredFilament ? (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700 font-medium">
                  Material <strong>{parsed.material}</strong> não cadastrado! Cadastre um carretel ativo de{' '}
                  <strong>{parsed.material}</strong> em <strong>Filamentos &amp; Insumos</strong> para calcular o custo real e o preço sugerido (ou informe o preço manualmente).
                </div>
              ) : (
                <div className="rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-xs text-[#475569] flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums">
                  <span>
                    Filamento {parsed.material} ({formatCurrencyBRL(activeCostPerGram)}/g):{' '}
                    <strong className="text-[#0F172A]">{formatCurrencyBRL(estimatedFilamentCost)}</strong>
                  </span>
                  <span>
                    Insumos:{' '}
                    <strong className="text-[#0F172A]">{formatCurrencyBRL(estimatedSuppliesCost)}</strong>
                  </span>
                  <span>
                    Energia/Mão Obra:{' '}
                    <strong className="text-[#0F172A]">{formatCurrencyBRL(Number(laborAndEnergyCost || 0))}</strong>
                  </span>
                  <span>
                    Custo Unitário Est.:{' '}
                    <strong className="text-[#FF6B00]">{formatCurrencyBRL(estimatedUnitCost)}</strong>
                  </span>
                </div>
              )}

              {supplies.length > 0 && (
                <div className="space-y-2">
                  <span className="block text-xs font-medium text-[#475569]">
                    Insumos vinculados por unidade (opcional):
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {supplies.map((s) => {
                      const checked = selectedSupplies[s.id] !== undefined;
                      return (
                        <div
                          key={s.id}
                          className="flex items-center justify-between gap-2 rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-xs"
                        >
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => toggleSupply(s.id, e.target.checked)}
                              className="rounded border-[#E2E8F0]"
                            />
                            <span className="font-medium text-[#0F172A]">{s.name}</span>
                          </label>
                          {checked && (
                            <input
                              type="number"
                              step="0.5"
                              min="0.1"
                              value={selectedSupplies[s.id]}
                              onChange={(e) =>
                                setSelectedSupplies((prev) => ({
                                  ...prev,
                                  [s.id]: Number(e.target.value),
                                }))
                              }
                              className="w-16 h-7 rounded border border-[#E2E8F0] px-2 text-right tabular-nums"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <Button type="submit" disabled={saving}>
                  <Plus className="h-4 w-4" />
                  {saving ? 'Cadastrando...' : 'Salvar Produto no Catálogo'}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Catalog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <Card className="col-span-full">
            <CardContent className="py-10 text-center text-sm text-[#475569]">
              Carregando catálogo...
            </CardContent>
          </Card>
        ) : products.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="py-10 text-center text-sm text-[#475569]">
              Nenhum produto cadastrado. Envie um arquivo .gcode.3mf acima para começar.
            </CardContent>
          </Card>
        ) : (
          products.map((product) => {
            const previewUrl = resolveAssetUrl(product.platePreviewUrl);
            return (
              <Card key={product.id} className="overflow-hidden flex flex-col">
                <div className="h-40 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-center p-3">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt={product.name}
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <Box className="h-10 w-10 text-slate-300" />
                  )}
                </div>
                <CardContent className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#475569]">
                        {product.sku}
                      </span>
                      <Badge variant="neutral">{product.defaultMaterial}</Badge>
                    </div>
                    <h3 className="mt-1 font-semibold text-[#0F172A] line-clamp-2">
                      {product.name}
                    </h3>
                    {product.supplies.length > 0 && (
                      <p className="mt-1 text-[11px] text-[#475569]">
                        Insumos: {product.supplies.map((s) => `${s.quantityPerUnit}x ${s.name}`).join(', ')}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E2E8F0] text-xs">
                    <div>
                      <span className="flex items-center gap-1 text-[#475569]">
                        <Scale className="h-3 w-3" /> Peso
                      </span>
                      <span className="font-semibold tabular-nums">
                        {formatGrams(product.weightPerUnitGrams)}
                      </span>
                    </div>
                    <div>
                      <span className="flex items-center gap-1 text-[#475569]">
                        <Clock className="h-3 w-3" /> Tempo
                      </span>
                      <span className="font-semibold tabular-nums">
                        {formatDuration(product.printTimeSeconds)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#475569]">Estoque</span>
                      <span className="font-semibold tabular-nums">
                        {product.centralStockQuantity} un
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0]">
                    <span className="text-xs text-[#475569]">
                      {product.unitsPerPlate} pç/placa
                    </span>
                    <span className="text-base font-bold tabular-nums text-[#FF6B00]">
                      {formatCurrencyBRL(product.suggestedPrice)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
