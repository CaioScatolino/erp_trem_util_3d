'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Factory, Plus, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { apiRequest } from '@/lib/api';
import { formatCurrencyBRL, formatGrams } from '@/lib/utils';
import { Filament, Product, ProductionOrder, ProductionShift } from '@/types';

const SHIFT_LABEL: Record<ProductionShift, string> = {
  MORNING: 'Manhã',
  AFTERNOON: 'Tarde',
  NIGHT: 'Noite',
};

export default function ProducaoPage() {
  const [orders, setOrders] = useState<ProductionOrder[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [filaments, setFilaments] = useState<Filament[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [productId, setProductId] = useState('');
  const [filamentId, setFilamentId] = useState('');
  const [platesPrinted, setPlatesPrinted] = useState('1');
  const [unitsProduced, setUnitsProduced] = useState('1');
  const [failedUnits, setFailedUnits] = useState('0');
  const [totalWeightUsedGrams, setTotalWeightUsedGrams] = useState('');
  const [shift, setShift] = useState<ProductionShift>('MORNING');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [oData, pData, fData] = await Promise.all([
        apiRequest<ProductionOrder[]>('/api/production'),
        apiRequest<Product[]>('/api/products'),
        apiRequest<Filament[]>('/api/filaments?status=ACTIVE'),
      ]);
      setOrders(oData);
      setProducts(pData);
      setFilaments(fData);

      if (pData.length > 0 && !productId) {
        setProductId(String(pData[0].id));
        setUnitsProduced(String(pData[0].unitsPerPlate));
      }
      if (fData.length > 0 && !filamentId) {
        setFilamentId(String(fData[0].id));
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [filamentId, productId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const selectedProduct = useMemo(
    () => products.find((p) => String(p.id) === productId),
    [products, productId]
  );

  const selectedFilament = useMemo(
    () => filaments.find((f) => String(f.id) === filamentId),
    [filaments, filamentId]
  );

  const estimatedWeight = useMemo(() => {
    if (!selectedProduct) return 0;
    const totalPieces = Number(unitsProduced || 0) + Number(failedUnits || 0);
    return Math.round(Number(selectedProduct.weightPerUnitGrams) * totalPieces * 100) / 100;
  }, [failedUnits, selectedProduct, unitsProduced]);

  const effectiveWeightNeeded =
    totalWeightUsedGrams && Number(totalWeightUsedGrams) > 0
      ? Number(totalWeightUsedGrams)
      : estimatedWeight;

  const availableSpoolWeight = selectedFilament
    ? Number(selectedFilament.currentWeightGrams)
    : 0;

  const hasInsufficientFilament =
    Boolean(selectedFilament) &&
    effectiveWeightNeeded > 0 &&
    effectiveWeightNeeded > availableSpoolWeight;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!productId || !filamentId) {
      setError('Selecione um produto e um carretel ativo.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await apiRequest<ProductionOrder>('/api/production', {
        method: 'POST',
        body: JSON.stringify({
          productId: Number(productId),
          filamentId: Number(filamentId),
          platesPrinted: Number(platesPrinted),
          unitsProduced: Number(unitsProduced),
          failedUnits: Number(failedUnits || 0),
          ...(totalWeightUsedGrams
            ? { totalWeightUsedGrams: Number(totalWeightUsedGrams) }
            : {}),
          shift,
        }),
      });
      setTotalWeightUsedGrams('');
      setFailedUnits('0');
      await loadAll();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#0F172A]">
            Ordens de Produção
          </h1>
          <p className="text-sm text-[#475569]">
            Apontamento por turno com baixa transacional de filamento, insumos e entrada no estoque central.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void loadAll()}>
          <RefreshCw className="h-4 w-4" />
          Atualizar
        </Button>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Register Shift Production */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Factory className="h-4 w-4 text-[#FF6B00]" />
            Registrar Turno de Impressão
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
          >
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Produto (SKU)
              </label>
              <select
                required
                value={productId}
                onChange={(e) => {
                  const id = e.target.value;
                  setProductId(id);
                  const prod = products.find((p) => String(p.id) === id);
                  if (prod) {
                    setUnitsProduced(String(prod.unitsPerPlate * Number(platesPrinted || 1)));
                  }
                }}
                className="w-full h-10 rounded-md border border-[#E2E8F0] bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
              >
                <option value="">Selecione um produto...</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sku} — {p.name} ({formatGrams(p.weightPerUnitGrams)}/un)
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Carretel de Filamento (Ativos)
              </label>
              <select
                required
                value={filamentId}
                onChange={(e) => setFilamentId(e.target.value)}
                className="w-full h-10 rounded-md border border-[#E2E8F0] bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
              >
                <option value="">Selecione um carretel...</option>
                {filaments.map((f) => (
                  <option key={f.id} value={f.id}>
                    #{f.id} {f.brand} {f.material} {f.color} ({formatGrams(f.currentWeightGrams)} disp.)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Turno
              </label>
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value as ProductionShift)}
                className="w-full h-10 rounded-md border border-[#E2E8F0] bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
              >
                <option value="MORNING">Manhã</option>
                <option value="AFTERNOON">Tarde</option>
                <option value="NIGHT">Noite</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Placas Impressas
              </label>
              <input
                type="number"
                min="1"
                required
                value={platesPrinted}
                onChange={(e) => {
                  const val = e.target.value;
                  setPlatesPrinted(val);
                  if (selectedProduct) {
                    setUnitsProduced(String(selectedProduct.unitsPerPlate * Number(val || 1)));
                  }
                }}
                className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Peças Boas / Falhas
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min="1"
                  required
                  value={unitsProduced}
                  onChange={(e) => setUnitsProduced(e.target.value)}
                  className="w-full h-10 rounded-md border border-[#E2E8F0] px-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                  title="Unidades boas"
                />
                <input
                  type="number"
                  min="0"
                  required
                  value={failedUnits}
                  onChange={(e) => setFailedUnits(e.target.value)}
                  className="w-full h-10 rounded-md border border-[#E2E8F0] px-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                  title="Falhas / Refugo"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Peso Usado (g) — est. {formatGrams(estimatedWeight)}
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={totalWeightUsedGrams}
                onChange={(e) => setTotalWeightUsedGrams(e.target.value)}
                placeholder={estimatedWeight ? String(estimatedWeight) : 'Auto'}
                className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
              />
            </div>

            {hasInsufficientFilament && (
              <div className="sm:col-span-2 lg:col-span-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 font-medium tabular-nums">
                Você não tem filamento suficiente neste carretel: disponíveis{' '}
                <strong>{formatGrams(availableSpoolWeight)}</strong>, necessários{' '}
                <strong>{formatGrams(effectiveWeightNeeded)}</strong> (faltam{' '}
                <strong>{formatGrams(effectiveWeightNeeded - availableSpoolWeight)}</strong>).
              </div>
            )}

            <div className="sm:col-span-2 lg:col-span-4 flex justify-end pt-1">
              <Button
                type="submit"
                size="lg"
                disabled={submitting || hasInsufficientFilament}
                className="w-full sm:w-auto"
              >
                <Plus className="h-4 w-4" />
                {submitting ? 'Processando baixa...' : 'Concluir Ordem de Produção'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Production History */}
      <Card>
        <CardHeader>
          <CardTitle>Histórico de Produção ({orders.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Turno</th>
                <th className="py-3 px-4">Produto</th>
                <th className="py-3 px-4">Carretel</th>
                <th className="py-3 px-4 text-right">Boas / Falhas</th>
                <th className="py-3 px-4 text-right">Peso</th>
                <th className="py-3 px-4 text-right">Custo Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#475569]">
                    Carregando ordens...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#475569]">
                    Nenhuma ordem de produção registrada ainda.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 font-mono text-xs text-[#475569] tabular-nums">
                      #{order.id}
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant="neutral">{SHIFT_LABEL[order.shift]}</Badge>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono text-xs text-[#475569] mr-1.5">
                        {order.productSku}
                      </span>
                      <span className="font-medium text-[#0F172A]">{order.productName}</span>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#475569]">
                      {order.filamentLabel}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      <span className="font-semibold text-emerald-700">
                        +{order.unitsProduced}
                      </span>
                      {order.failedUnits > 0 && (
                        <span className="text-xs text-red-600 ml-1.5">
                          ({order.failedUnits} falha)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {formatGrams(order.totalWeightUsedGrams)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-semibold">
                      {formatCurrencyBRL(order.totalCost)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
