'use client';

import React, { useEffect, useState } from 'react';
import { Calculator, Eye, Settings, ShieldAlert } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { apiRequest } from '@/lib/api';
import { formatCurrencyBRL } from '@/lib/utils';
import {
  ProductAnalysisResult,
  TrendCostProfile,
  TrendMarketplace,
  TrendTaxRegime,
} from '@/types';

export interface AnalyzerSeedData {
  title?: string;
  url?: string;
  price?: number;
  sales?: number;
  weightGrams?: number;
  printTimeMinutes?: number;
  marketplace?: TrendMarketplace;
}

const PRINTER_PRESETS = [
  { label: 'Bambu Lab A1 Mini (150W)', model: 'Bambu Lab A1 Mini', watts: 150 },
  { label: 'Bambu Lab A1 (180W)', model: 'Bambu Lab A1', watts: 180 },
  { label: 'Bambu Lab P1S / P1P (200W)', model: 'Bambu Lab P1S', watts: 200 },
  { label: 'Bambu Lab X1C (220W)', model: 'Bambu Lab X1C', watts: 220 },
  { label: 'Creality K1 / K1C (210W)', model: 'Creality K1', watts: 210 },
  { label: 'Ender 3 V3 (160W)', model: 'Ender 3 V3', watts: 160 },
];

interface AnalyzerTabProps {
  costProfile: TrendCostProfile | null;
  seedData: AnalyzerSeedData | null;
  onProfileUpdated: (profile: TrendCostProfile) => void;
  onWatchedAdded: () => void;
}

export function AnalyzerTab({
  costProfile,
  seedData,
  onProfileUpdated,
  onWatchedAdded,
}: AnalyzerTabProps) {
  const [url, setUrl] = useState('');
  const [pastedText, setPastedText] = useState('');
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [sales, setSales] = useState('');
  const [marketplace, setMarketplace] = useState<TrendMarketplace>('SHOPEE');
  const [weightGrams, setWeightGrams] = useState('45');
  const [printTimeMinutes, setPrintTimeMinutes] = useState('90');
  const [taxRegime, setTaxRegime] = useState<TrendTaxRegime>('MEI');
  const [includeOptionalTax, setIncludeOptionalTax] = useState(true);

  const [analyzing, setAnalyzing] = useState(false);
  const [savingWatch, setSavingWatch] = useState(false);
  const [result, setResult] = useState<ProductAnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [watchMessage, setWatchMessage] = useState<string | null>(null);

  // Cost Profile modal/drawer toggle
  const [showProfile, setShowProfile] = useState(false);
  const [printerModel, setPrinterModel] = useState('Bambu Lab A1 Mini');
  const [printerPowerWatts, setPrinterPowerWatts] = useState('150');
  const [filamentCostPerKg, setFilamentCostPerKg] = useState('95.00');
  const [kwhCost, setKwhCost] = useState('0.95');
  const [packagingCost, setPackagingCost] = useState('2.50');
  const [shopeeCommissionPct, setShopeeCommissionPct] = useState('20.00');
  const [shopeeFixedFee, setShopeeFixedFee] = useState('4.00');
  const [mlCommissionPct, setMlCommissionPct] = useState('16.50');
  const [mlFixedFee, setMlFixedFee] = useState('6.00');
  const [optionalTaxPct, setOptionalTaxPct] = useState('0.00');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (!costProfile) return;
    setPrinterModel(costProfile.printerModel);
    setPrinterPowerWatts(String(costProfile.printerPowerWatts));
    setFilamentCostPerKg(costProfile.filamentCostPerKg);
    setKwhCost(costProfile.kwhCost);
    setPackagingCost(costProfile.packagingCost);
    setTaxRegime(costProfile.taxRegime);
    setShopeeCommissionPct(costProfile.shopeeCommissionPct);
    setShopeeFixedFee(costProfile.shopeeFixedFee);
    setMlCommissionPct(costProfile.mlCommissionPct);
    setMlFixedFee(costProfile.mlFixedFee);
    setOptionalTaxPct(costProfile.optionalTaxPct);
  }, [costProfile]);

  useEffect(() => {
    if (!seedData) return;
    if (seedData.title) setTitle(seedData.title);
    if (seedData.url) setUrl(seedData.url);
    if (seedData.price !== undefined) setPrice(String(seedData.price));
    if (seedData.sales !== undefined) setSales(String(seedData.sales));
    if (seedData.weightGrams !== undefined) setWeightGrams(String(seedData.weightGrams));
    if (seedData.printTimeMinutes !== undefined) {
      setPrintTimeMinutes(String(seedData.printTimeMinutes));
    }
    if (seedData.marketplace) setMarketplace(seedData.marketplace);
    setWatchMessage(null);
  }, [seedData]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setError(null);
    try {
      const updated = await apiRequest<TrendCostProfile>('/api/trends/cost-profile', {
        method: 'PUT',
        body: JSON.stringify({
          printerModel,
          printerPowerWatts: Number(printerPowerWatts),
          filamentCostPerKg: Number(filamentCostPerKg),
          kwhCost: Number(kwhCost),
          packagingCost: Number(packagingCost),
          taxRegime,
          shopeeCommissionPct: Number(shopeeCommissionPct),
          shopeeFixedFee: Number(shopeeFixedFee),
          mlCommissionPct: Number(mlCommissionPct),
          mlFixedFee: Number(mlFixedFee),
          optionalTaxPct: Number(optionalTaxPct),
        }),
      });
      onProfileUpdated(updated);
      setShowProfile(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    setAnalyzing(true);
    setError(null);
    setWatchMessage(null);
    try {
      const data = await apiRequest<ProductAnalysisResult>('/api/trends/analyze', {
        method: 'POST',
        body: JSON.stringify({
          ...(url.trim() ? { url: url.trim() } : {}),
          ...(pastedText.trim() ? { pastedText: pastedText.trim() } : {}),
          ...(title.trim() ? { title: title.trim() } : {}),
          ...(price !== '' ? { price: Number(price) } : {}),
          ...(sales !== '' ? { sales: Number(sales) } : {}),
          marketplace,
          weightGrams: Number(weightGrams),
          printTimeMinutes: Number(printTimeMinutes),
          taxRegime,
          includeOptionalTax,
        }),
      });
      setResult(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleWatchProduct() {
    if (!result) return;
    setSavingWatch(true);
    setError(null);
    try {
      await apiRequest('/api/trends/watched', {
        method: 'POST',
        body: JSON.stringify({
          title: result.listing.title,
          marketplace: result.listing.marketplace,
          productUrl: result.listing.productUrl,
          externalId: result.listing.externalId,
          currentPrice: result.listing.price,
          currentSales: result.listing.sales,
          rating: result.listing.rating,
          reviewsCount: result.listing.reviews,
          estimatedWeightGrams: result.inputs.weightGrams,
          estimatedPrintMinutes: result.inputs.printTimeMinutes,
          estimatedNetProfit: result.profitability.netProfit,
          estimatedProfitPerHour: result.profitability.profitPerHour,
        }),
      });
      setWatchMessage('Produto adicionado na aba "Acompanhando"!');
      onWatchedAdded();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingWatch(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="text-xs text-[#475569]">
          Perfil ativo: <strong className="text-[#0F172A]">{printerModel}</strong> • Filamento{' '}
          <strong className="tabular-nums">{formatCurrencyBRL(filamentCostPerKg)}/kg</strong> • Regime{' '}
          <strong>{taxRegime}</strong>
        </div>
        <Button variant="outline" size="sm" onClick={() => setShowProfile((v) => !v)}>
          <Settings className="h-4 w-4" />
          Configurar Perfil de Custos
        </Button>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {showProfile && (
        <Card className="border-[#0B192C]/30">
          <CardHeader>
            <CardTitle>Perfil de Custos (Impressora, Energia & Taxas)</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSaveProfile}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
            >
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Impressora (Preset)
                </label>
                <select
                  value={printerModel}
                  onChange={(e) => {
                    const preset = PRINTER_PRESETS.find((p) => p.model === e.target.value);
                    setPrinterModel(e.target.value);
                    if (preset) setPrinterPowerWatts(String(preset.watts));
                  }}
                  className="w-full h-9 rounded-md border border-[#E2E8F0] bg-white px-2 text-xs"
                >
                  {PRINTER_PRESETS.map((p) => (
                    <option key={p.model} value={p.model}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Potência (W)
                </label>
                <input
                  type="number"
                  value={printerPowerWatts}
                  onChange={(e) => setPrinterPowerWatts(e.target.value)}
                  className="w-full h-9 rounded-md border border-[#E2E8F0] px-3 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Filamento (R$/kg)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={filamentCostPerKg}
                  onChange={(e) => setFilamentCostPerKg(e.target.value)}
                  className="w-full h-9 rounded-md border border-[#E2E8F0] px-3 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Energia (R$/kWh)
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={kwhCost}
                  onChange={(e) => setKwhCost(e.target.value)}
                  className="w-full h-9 rounded-md border border-[#E2E8F0] px-3 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Embalagem (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={packagingCost}
                  onChange={(e) => setPackagingCost(e.target.value)}
                  className="w-full h-9 rounded-md border border-[#E2E8F0] px-3 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Shopee (%) / Fixo (R$)
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    step="0.1"
                    value={shopeeCommissionPct}
                    onChange={(e) => setShopeeCommissionPct(e.target.value)}
                    className="w-full h-9 rounded-md border border-[#E2E8F0] px-2 text-xs tabular-nums"
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={shopeeFixedFee}
                    onChange={(e) => setShopeeFixedFee(e.target.value)}
                    className="w-full h-9 rounded-md border border-[#E2E8F0] px-2 text-xs tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  ML (%) / Fixo (R$)
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    step="0.1"
                    value={mlCommissionPct}
                    onChange={(e) => setMlCommissionPct(e.target.value)}
                    className="w-full h-9 rounded-md border border-[#E2E8F0] px-2 text-xs tabular-nums"
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={mlFixedFee}
                    onChange={(e) => setMlFixedFee(e.target.value)}
                    className="w-full h-9 rounded-md border border-[#E2E8F0] px-2 text-xs tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Imposto Opcional (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={optionalTaxPct}
                  onChange={(e) => setOptionalTaxPct(e.target.value)}
                  className="w-full h-9 rounded-md border border-[#E2E8F0] px-3 text-xs tabular-nums"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2">
                <Button type="submit" size="sm" disabled={savingProfile}>
                  {savingProfile ? 'Salvando...' : 'Salvar Perfil Padrão'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-[#FF6B00]" />
              Analisador de Anúncio & Calculadora de Lucro Real
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAnalyze} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    URL do Anúncio (Shopee ou Mercado Livre — opcional)
                  </label>
                  <input
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://shopee.com.br/... ou https://produto.mercadolivre.com.br/MLB-..."
                    className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Marketplace
                  </label>
                  <select
                    value={marketplace}
                    onChange={(e) => setMarketplace(e.target.value as TrendMarketplace)}
                    className="w-full h-10 rounded-md border border-[#E2E8F0] bg-white px-3 text-sm"
                  >
                    <option value="SHOPEE">Shopee</option>
                    <option value="MERCADO_LIVRE">Mercado Livre</option>
                    <option value="OTHER">Venda Direta / Outro</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Ou cole o texto copiado do anúncio (extrai título, preço, vendas e avaliações)
                </label>
                <textarea
                  rows={3}
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  placeholder="Ex: Organizador de Cabos Mesa 3D&#10;4,9 (142 avaliações)&#10;1,2 mil vendidos&#10;R$ 39,90"
                  className="w-full rounded-md border border-[#E2E8F0] p-2.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Título (manual / sobrescrever)
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Suporte Organizador 3D"
                    className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Preço de Venda (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="Auto do texto/URL"
                    className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Vendas do Anúncio
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={sales}
                    onChange={(e) => setSales(e.target.value)}
                    placeholder="0"
                    className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Peso Estimado (g)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    required
                    value={weightGrams}
                    onChange={(e) => setWeightGrams(e.target.value)}
                    className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Tempo de Impressão (min)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={printTimeMinutes}
                    onChange={(e) => setPrintTimeMinutes(e.target.value)}
                    className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Regime (Taxas)
                  </label>
                  <select
                    value={taxRegime}
                    onChange={(e) => setTaxRegime(e.target.value as TrendTaxRegime)}
                    className="w-full h-10 rounded-md border border-[#E2E8F0] bg-white px-3 text-sm"
                  >
                    <option value="MEI">MEI / CNPJ</option>
                    <option value="CPF">CPF (+R$ 3,00 taxa Shopee)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
                <label className="flex items-center gap-2 text-xs text-[#475569] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeOptionalTax}
                    onChange={(e) => setIncludeOptionalTax(e.target.checked)}
                    className="rounded border-[#E2E8F0]"
                  />
                  <span>Aplicar imposto opcional ({optionalTaxPct}%)</span>
                </label>

                <Button type="submit" disabled={analyzing}>
                  <Calculator className="h-4 w-4" />
                  {analyzing ? 'Calculando...' : 'Calcular Lucro Real'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Analysis Result Panel */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Resultado Financeiro &amp; R$/Hora</CardTitle>
          </CardHeader>
          <CardContent>
            {!result ? (
              <div className="py-12 text-center text-sm text-[#475569]">
                Preencha os dados ao lado e clique em <strong>Calcular Lucro Real</strong> para ver a margem e o retorno por hora de máquina.
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="neutral">{result.listing.marketplace}</Badge>
                    {result.ipRisk && (
                      <Badge variant="danger" className="gap-1">
                        <ShieldAlert className="h-3 w-3" /> Risco IP (
                        {(Array.isArray(result.ipRiskTerms) ? result.ipRiskTerms : []).join(', ')})
                      </Badge>
                    )}
                  </div>
                  <h4 className="mt-2 font-semibold text-sm text-[#0F172A]">
                    {result.listing.title}
                  </h4>
                  <p className="text-xs text-[#475569] tabular-nums">
                    Preço: <strong>{formatCurrencyBRL(result.listing.price)}</strong> •{' '}
                    {result.listing.sales.toLocaleString('pt-BR')} vendas
                    {result.detectedKitQuantity && result.detectedKitQuantity > 1 && (
                      <span className="ml-2 text-[#FF6B00] font-semibold">
                        (Kit com {result.detectedKitQuantity} un. detectado)
                      </span>
                    )}
                  </p>
                  {result.feeTierDescription && (
                    <p className="text-[11px] text-[#475569] mt-0.5">
                      Regra aplicada: {result.feeTierDescription}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                    <span className="text-[11px] uppercase text-[#475569]">Lucro Líquido</span>
                    <p
                      className={`mt-1 text-lg font-bold tabular-nums ${
                        result.profitability.netProfit > 0 ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {formatCurrencyBRL(result.profitability.netProfit)}
                    </p>
                  </div>
                  <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                    <span className="text-[11px] uppercase text-[#475569]">Margem</span>
                    <p className="mt-1 text-lg font-bold tabular-nums text-[#0F172A]">
                      {result.profitability.marginPct.toFixed(1)}%
                    </p>
                  </div>
                  <div className="rounded-md border border-[#E2E8F0] bg-[#0B192C] text-white p-3">
                    <span className="text-[11px] uppercase text-slate-300">Lucro / Hora</span>
                    <p className="mt-1 text-lg font-bold tabular-nums text-[#FF6B00]">
                      {formatCurrencyBRL(result.profitability.profitPerHour)}/h
                    </p>
                  </div>
                </div>

                <div className="rounded-md border border-[#E2E8F0] divide-y divide-[#E2E8F0] text-xs">
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-[#475569]">Filamento ({result.inputs.weightGrams} g)</span>
                    <span className="font-medium tabular-nums">
                      {formatCurrencyBRL(result.costBreakdown.filamentCost)}
                    </span>
                  </div>
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-[#475569]">Energia elétrica ({result.inputs.printTimeMinutes} min)</span>
                    <span className="font-medium tabular-nums">
                      {formatCurrencyBRL(result.costBreakdown.energyCost)}
                    </span>
                  </div>
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-[#475569]">Embalagem</span>
                    <span className="font-medium tabular-nums">
                      {formatCurrencyBRL(result.costBreakdown.packagingCost)}
                    </span>
                  </div>
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-[#475569]">
                      Taxas Marketplace ({result.inputs.taxRegime})
                    </span>
                    <span className="font-medium tabular-nums">
                      {formatCurrencyBRL(result.costBreakdown.marketplaceFeeTotal)}
                    </span>
                  </div>
                  <div className="flex justify-between px-3 py-2 bg-[#F8FAFC] font-semibold">
                    <span>Custo Total</span>
                    <span className="tabular-nums">
                      {formatCurrencyBRL(result.costBreakdown.totalCost)}
                    </span>
                  </div>
                </div>

                {watchMessage && (
                  <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700 font-medium">
                    {watchMessage}
                  </div>
                )}

                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={() => void handleWatchProduct()}
                  disabled={savingWatch}
                >
                  <Eye className="h-4 w-4" />
                  {savingWatch ? 'Adicionando...' : 'Acompanhar Produto (Rastrear Vendas/Dia)'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
