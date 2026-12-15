'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { apiRequest } from '@/lib/api';
import { formatCurrencyBRL, formatGrams } from '@/lib/utils';
import { Filament } from '@/types';

export default function FilamentosPage() {
  const [filaments, setFilaments] = useState<Filament[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [brand, setBrand] = useState('Masterprint');
  const [material, setMaterial] = useState('PLA');
  const [color, setColor] = useState('');
  const [initialWeightGrams, setInitialWeightGrams] = useState('1000');
  const [pricePaid, setPricePaid] = useState('95.00');

  const loadFilaments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<Filament[]>('/api/filaments');
      setFilaments(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFilaments();
  }, [loadFilaments]);

  async function handleCreate(e: React.FormEvent) {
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
      await loadFilaments();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: number) {
    try {
      await apiRequest(`/api/filaments/${id}`, { method: 'DELETE' });
      await loadFilaments();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#0F172A]">
            Filamentos & Insumos
          </h1>
          <p className="text-sm text-[#475569]">
            Controle de carretéis de impressão 3D e custo calculado por grama.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void loadFilaments()}>
          <RefreshCw className="h-4 w-4" />
          Atualizar
        </Button>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* New Filament Form */}
      <Card>
        <CardHeader>
          <CardTitle>Cadastrar Novo Carretel</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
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
                placeholder="Masterprint"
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

      {/* Spools Table */}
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
                        onClick={() => void handleDelete(item.id)}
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
    </div>
  );
}
