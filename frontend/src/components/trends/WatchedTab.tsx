'use client';

import React, { useState } from 'react';
import { Eye, Trash2, PlusCircle, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { apiRequest } from '@/lib/api';
import { formatCurrencyBRL } from '@/lib/utils';
import { WatchedProductItem } from '@/types';

interface WatchedTabProps {
  items: WatchedProductItem[];
  loading: boolean;
  onRefresh: () => void;
}

export function WatchedTab({ items, loading, onRefresh }: WatchedTabProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [newSales, setNewSales] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSaveSnapshot(item: WatchedProductItem) {
    setSaving(true);
    setError(null);
    try {
      await apiRequest(`/api/trends/watched/${item.id}/snapshot`, {
        method: 'POST',
        body: JSON.stringify({
          salesCount: Number(newSales),
          ...(newPrice ? { price: Number(newPrice) } : {}),
        }),
      });
      setEditingId(null);
      onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    try {
      await apiRequest(`/api/trends/watched/${id}`, { method: 'DELETE' });
      onRefresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-[#FF6B00]" />
            Produtos em Acompanhamento ({items.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                <th className="py-3 px-4">Produto</th>
                <th className="py-3 px-4">Canal</th>
                <th className="py-3 px-4 text-right">Preço Atual</th>
                <th className="py-3 px-4 text-right">Vendas Totais</th>
                <th className="py-3 px-4 text-right">Velocidade / Dia</th>
                <th className="py-3 px-4 text-right">Lucro / Hora</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#475569]">
                    Carregando produtos acompanhados...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#475569]">
                    Nenhum produto acompanhado. Use o botão <strong>Acompanhar Produto</strong> na aba <strong>Analisar Produto</strong>.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <React.Fragment key={item.id}>
                    <tr className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4">
                        <span className="font-medium text-[#0F172A] block">
                          {item.title}
                        </span>
                        {item.productUrl && (
                          <a
                            href={item.productUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-[#FF6B00] hover:underline"
                          >
                            Abrir anúncio <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant="neutral">{item.marketplace}</Badge>
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        {formatCurrencyBRL(item.currentPrice)}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold">
                        {item.currentSales.toLocaleString('pt-BR')}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        <Badge variant={Number(item.dailySalesVelocity) > 0 ? 'success' : 'neutral'}>
                          {Number(item.dailySalesVelocity).toFixed(1)} un/dia
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold text-[#FF6B00]">
                        {item.estimatedProfitPerHour
                          ? `${formatCurrencyBRL(item.estimatedProfitPerHour)}/h`
                          : '-'}
                      </td>
                      <td className="py-3 px-4 text-right space-x-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingId(editingId === item.id ? null : item.id);
                            setNewSales(String(item.currentSales));
                            setNewPrice(item.currentPrice);
                          }}
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          Atualizar Vendas
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleDelete(item.id)}
                          title="Remover"
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </td>
                    </tr>
                    {editingId === item.id && (
                      <tr className="bg-[#F8FAFC]">
                        <td colSpan={7} className="px-4 py-3">
                          <div className="flex flex-wrap items-end gap-3">
                            <div>
                              <label className="block text-[11px] font-medium text-[#475569] mb-1">
                                Novo Total de Vendas
                              </label>
                              <input
                                type="number"
                                min="0"
                                value={newSales}
                                onChange={(e) => setNewSales(e.target.value)}
                                className="h-9 w-36 rounded-md border border-[#E2E8F0] bg-white px-3 text-xs tabular-nums"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-[#475569] mb-1">
                                Novo Preço (R$)
                              </label>
                              <input
                                type="number"
                                step="0.01"
                                value={newPrice}
                                onChange={(e) => setNewPrice(e.target.value)}
                                className="h-9 w-32 rounded-md border border-[#E2E8F0] bg-white px-3 text-xs tabular-nums"
                              />
                            </div>
                            <Button
                              size="sm"
                              disabled={saving}
                              onClick={() => void handleSaveSnapshot(item)}
                            >
                              {saving ? 'Salvando...' : 'Registrar Snapshot'}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
