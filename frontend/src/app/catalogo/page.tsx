'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Upload, Box, Clock, Scale, Plus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { apiRequest, resolveAssetUrl } from '@/lib/api';
import { formatCurrencyBRL, formatDuration, formatGrams } from '@/lib/utils';
import { ParsedThreeMfPreview, Product } from '@/types';

export default function CatalogoPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [unitsPerPlate, setUnitsPerPlate] = useState('1');
  const [parsing, setParsing] = useState(false);
  const [parsed, setParsed] = useState<ParsedThreeMfPreview | null>(null);

  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [suggestedPrice, setSuggestedPrice] = useState('29.90');
  const [laborAndEnergyCost, setLaborAndEnergyCost] = useState('2.50');
  const [saving, setSaving] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<Product[]>('/api/products');
      setProducts(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  async function handleParseFile() {
    if (!selectedFile) return;
    setParsing(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('unitsPerPlate', unitsPerPlate || '1');

      const data = await apiRequest<ParsedThreeMfPreview>('/api/products/parse-3mf', {
        method: 'POST',
        body: formData,
      });
      setParsed(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setParsing(false);
    }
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
      await apiRequest<Product>('/api/products', {
        method: 'POST',
        body: JSON.stringify({
          sku,
          name,
          defaultMaterial: parsed.material,
          weightPerUnitGrams: parsed.weightPerUnitGrams,
          printTimeSeconds: parsed.printTimePerUnitSeconds,
          unitsPerPlate: parsed.unitsPerPlate,
          platePreviewUrl: parsed.platePreviewUrl,
          laborAndEnergyCost: Number(laborAndEnergyCost),
          suggestedPrice: Number(suggestedPrice),
        }),
      });
      setSku('');
      setName('');
      setSelectedFile(null);
      setParsed(null);
      await loadProducts();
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
          Importação de arquivos fatiados do Bambu Studio com cálculo automático de peso e tempo unitário.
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
                    <span className="text-[11px] uppercase text-[#475569]">Peso / Peça</span>
                    <p className="mt-1 font-semibold text-sm tabular-nums">
                      {formatGrams(parsed.weightPerUnitGrams)}
                    </p>
                  </div>
                  <div className="rounded-md border border-[#E2E8F0] bg-white p-3">
                    <span className="text-[11px] uppercase text-[#475569]">Tempo / Peça</span>
                    <p className="mt-1 font-semibold text-sm tabular-nums">
                      {formatDuration(parsed.printTimePerUnitSeconds)}
                    </p>
                  </div>
                  <div className="rounded-md border border-[#E2E8F0] bg-white p-3">
                    <span className="text-[11px] uppercase text-[#475569]">Fonte</span>
                    <p className="mt-1 font-mono text-xs">{parsed.source}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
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
                    placeholder="Suporte Articulado de Celular"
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
                    onChange={(e) => setSuggestedPrice(e.target.value)}
                    className="w-full h-10 rounded-md border border-[#E2E8F0] bg-white px-3 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                  />
                </div>
              </div>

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
