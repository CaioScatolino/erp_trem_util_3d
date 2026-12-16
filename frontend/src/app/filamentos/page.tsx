'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, RefreshCw, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { apiRequest } from '@/lib/api';
import { cn, formatCurrencyBRL, formatGrams } from '@/lib/utils';
import { Filament, Supply } from '@/types';

export default function FilamentosPage() {
  const [activeTab, setActiveTab] = useState<'filaments' | 'supplies'>('filaments');

  const [filaments, setFilaments] = useState<Filament[]>([]);
  const [supplies, setSupplies] = useState<Supply[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Filament form
  const [brand, setBrand] = useState('Masterprint');
  const [material, setMaterial] = useState('PLA');
  const [color, setColor] = useState('');
  const [initialWeightGrams, setInitialWeightGrams] = useState('1000');
  const [pricePaid, setPricePaid] = useState('95.00');

  // Supply form
  const [supplyName, setSupplyName] = useState('');
  const [unitCost, setUnitCost] = useState('0.25');
  const [stockQuantity, setStockQuantity] = useState('100');
  const [minStockAlert, setMinStockAlert] = useState('20');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [fData, sData] = await Promise.all([
        apiRequest<Filament[]>('/api/filaments'),
        apiRequest<Supply[]>('/api/supplies'),
      ]);
      setFilaments(fData);
      setSupplies(sData);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleCreateFilament(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await apiRequest<Filament>('/api/filaments', {
        method: 'POST',
        body: JSON.stringify({
          brand,
          material,
          color,
          initialWeightGrams: Number(initialWeightGrams),
          pricePaid: Number(pricePaid),
        }),
      });
      setColor('');
      await loadAll();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteFilament(id: number) {
    try {
      await apiRequest(`/api/filaments/${id}`, { method: 'DELETE' });
      await loadAll();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleCreateSupply(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await apiRequest<Supply>('/api/supplies', {
        method: 'POST',
        body: JSON.stringify({
          name: supplyName,
          unitCost: Number(unitCost),
          stockQuantity: Number(stockQuantity),
          minStockAlert: Number(minStockAlert),
        }),
      });
      setSupplyName('');
      await loadAll();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAdjustSupplyStock(supply: Supply, delta: number) {
    const nextQty = Math.max(0, supply.stockQuantity + delta);
    try {
      await apiRequest<Supply>(`/api/supplies/${supply.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ stockQuantity: nextQty }),
      });
      await loadAll();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleDeleteSupply(id: number) {
    try {
      await apiRequest(`/api/supplies/${id}`, { method: 'DELETE' });
      await loadAll();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const lowStockCount = supplies.filter((s) => s.stockQuantity <= s.minStockAlert).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#0F172A]">
            Filamentos & Insumos
          </h1>
          <p className="text-sm text-[#475569]">
            Controle de carretéis de impressão 3D e insumos auxiliares (argolas, embalagens, fitas).
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void loadAll()}>
          <RefreshCw className="h-4 w-4" />
          Atualizar
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[#E2E8F0]">
        <button
          type="button"
          onClick={() => setActiveTab('filaments')}
          className={cn(
            'px-4 py-2.5 text-sm font-medium border-b-2 transition-colors',
            activeTab === 'filaments'
              ? 'border-[#FF6B00] text-[#0F172A]'
              : 'border-transparent text-[#475569] hover:text-[#0F172A]'
          )}
        >
          Carretéis de Filamento ({filaments.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('supplies')}
          className={cn(
            'px-4 py-2.5 text-sm font-medium border-b-2 transition-colors flex items-center gap-2',
            activeTab === 'supplies'
              ? 'border-[#FF6B00] text-[#0F172A]'
              : 'border-transparent text-[#475569] hover:text-[#0F172A]'
          )}
        >
          <span>Insumos Extras ({supplies.length})</span>
          {lowStockCount > 0 && <Badge variant="warning">{lowStockCount} baixo</Badge>}
        </button>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {activeTab === 'filaments' ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Cadastrar Novo Carretel</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleCreateFilament}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
              >
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Marca
                  </label>
                  <input
                    type="text"
                    required
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Material
                  </label>
                  <select
                    value={material}
                    onChange={(e) => setMaterial(e.target.value)}
                    className="w-full h-10 rounded-md border border-[#E2E8F0] bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                  >
                    <option value="PLA">PLA</option>
                    <option value="PETG">PETG</option>
                    <option value="ABS">ABS</option>
                    <option value="TPU">TPU</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Cor
                  </label>
                  <input
                    type="text"
                    required
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                    placeholder="Preto Fosco"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Peso Inicial (g)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={initialWeightGrams}
                    onChange={(e) => setInitialWeightGrams(e.target.value)}
                    className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Valor Pago (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={pricePaid}
                    onChange={(e) => setPricePaid(e.target.value)}
                    className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                  />
                </div>

                <Button type="submit" disabled={submitting} className="w-full">
                  <Plus className="h-4 w-4" />
                  {submitting ? 'Salvando...' : 'Adicionar'}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Carretéis Cadastrados ({filaments.length})</CardTitle>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                    <th className="py-3 px-4">ID</th>
                    <th className="py-3 px-4">Marca / Cor</th>
                    <th className="py-3 px-4">Material</th>
                    <th className="py-3 px-4 text-right">Saldo Atual</th>
                    <th className="py-3 px-4 text-right">Custo / g</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-sm">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[#475569]">
                        Carregando carretéis...
                      </td>
                    </tr>
                  ) : filaments.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[#475569]">
                        Nenhum filamento cadastrado ainda.
                      </td>
                    </tr>
                  ) : (
                    filaments.map((item) => (
                      <tr key={item.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-4 font-mono text-xs text-[#475569] tabular-nums">
                          #{item.id}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-medium text-[#0F172A]">{item.brand}</span>
                          <span className="text-[#475569]"> — {item.color}</span>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant="neutral">{item.material}</Badge>
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums font-medium">
                          {formatGrams(item.currentWeightGrams)}{' '}
                          <span className="text-xs text-[#475569]">
                            / {formatGrams(item.initialWeightGrams)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-[#0F172A]">
                          {formatCurrencyBRL(Number(item.costPerGram))}
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant={item.status === 'ACTIVE' ? 'success' : 'danger'}>
                            {item.status === 'ACTIVE' ? 'ATIVO' : 'VAZIO'}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void handleDeleteFilament(item.id)}
                            title="Remover filamento"
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Cadastrar Novo Insumo</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleCreateSupply}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
              >
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Nome do Insumo
                  </label>
                  <input
                    type="text"
                    required
                    value={supplyName}
                    onChange={(e) => setSupplyName(e.target.value)}
                    placeholder="Argola Chaveiro / Saquinho Zip / Fita 3M"
                    className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Custo Unitário (R$)
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    min="0"
                    required
                    value={unitCost}
                    onChange={(e) => setUnitCost(e.target.value)}
                    className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Estoque / Alerta Mín.
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min="0"
                      required
                      value={stockQuantity}
                      onChange={(e) => setStockQuantity(e.target.value)}
                      className="w-full h-10 rounded-md border border-[#E2E8F0] px-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                      title="Estoque atual"
                    />
                    <input
                      type="number"
                      min="0"
                      required
                      value={minStockAlert}
                      onChange={(e) => setMinStockAlert(e.target.value)}
                      className="w-full h-10 rounded-md border border-[#E2E8F0] px-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                      title="Alerta mínimo"
                    />
                  </div>
                </div>

                <Button type="submit" disabled={submitting} className="w-full">
                  <Plus className="h-4 w-4" />
                  {submitting ? 'Salvando...' : 'Adicionar'}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Insumos Cadastrados ({supplies.length})</CardTitle>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                    <th className="py-3 px-4">ID</th>
                    <th className="py-3 px-4">Nome</th>
                    <th className="py-3 px-4 text-right">Custo Unit.</th>
                    <th className="py-3 px-4 text-right">Estoque</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-sm">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#475569]">
                        Carregando insumos...
                      </td>
                    </tr>
                  ) : supplies.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#475569]">
                        Nenhum insumo cadastrado ainda.
                      </td>
                    </tr>
                  ) : (
                    supplies.map((item) => {
                      const isLow = item.stockQuantity <= item.minStockAlert;
                      return (
                        <tr key={item.id} className="hover:bg-[#F8FAFC]">
                          <td className="py-3 px-4 font-mono text-xs text-[#475569] tabular-nums">
                            #{item.id}
                          </td>
                          <td className="py-3 px-4 font-medium text-[#0F172A]">
                            {item.name}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums">
                            {formatCurrencyBRL(Number(item.unitCost))}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums font-semibold">
                            {item.stockQuantity} un{' '}
                            <span className="text-xs font-normal text-[#475569]">
                              (mín {item.minStockAlert})
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            {isLow ? (
                              <Badge variant="warning" className="gap-1">
                                <AlertTriangle className="h-3 w-3" /> Baixo
                              </Badge>
                            ) : (
                              <Badge variant="success">OK</Badge>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right space-x-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => void handleAdjustSupplyStock(item, 50)}
                            >
                              +50
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => void handleDeleteSupply(item.id)}
                              title="Remover insumo"
                            >
                              <Trash2 className="h-4 w-4 text-red-600" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
