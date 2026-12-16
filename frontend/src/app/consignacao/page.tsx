'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Store,
  Plus,
  RefreshCw,
  CheckCircle2,
  Send,
  ClipboardCheck,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { apiRequest } from '@/lib/api';
import { formatCurrencyBRL } from '@/lib/utils';
import {
  ConsignmentSettlement,
  PartnerStore,
  Product,
  StoreInventoryItem,
} from '@/types';

export default function ConsignacaoPage() {
  const [stores, setStores] = useState<PartnerStore[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settlements, setSettlements] = useState<ConsignmentSettlement[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [storeInventory, setStoreInventory] = useState<StoreInventoryItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lastWhatsappPreview, setLastWhatsappPreview] = useState<string | null>(null);

  // New store form
  const [showStoreForm, setShowStoreForm] = useState(false);
  const [storeName, setStoreName] = useState('');
  const [contactName, setContactName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [commissionPercentage, setCommissionPercentage] = useState('30');
  const [address, setAddress] = useState('');

  // Settlement quantities by productId
  const [soldQty, setSoldQty] = useState<Record<number, number>>({});
  const [restockedQty, setRestockedQty] = useState<Record<number, number>>({});
  const [sendWhatsapp, setSendWhatsapp] = useState(true);

  const loadBase = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sData, pData, setData] = await Promise.all([
        apiRequest<PartnerStore[]>('/api/consignment/stores'),
        apiRequest<Product[]>('/api/products'),
        apiRequest<ConsignmentSettlement[]>('/api/consignment/settlements'),
      ]);
      setStores(sData);
      setProducts(pData);
      setSettlements(setData);
      if (sData.length > 0 && !selectedStoreId) {
        setSelectedStoreId(String(sData[0].id));
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [selectedStoreId]);

  const loadInventory = useCallback(async (storeId: string) => {
    if (!storeId) {
      setStoreInventory([]);
      return;
    }
    try {
      const data = await apiRequest<StoreInventoryItem[]>(
        `/api/consignment/stores/${storeId}/inventory`
      );
      setStoreInventory(data);
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    void loadBase();
  }, [loadBase]);

  useEffect(() => {
    void loadInventory(selectedStoreId);
  }, [loadInventory, selectedStoreId]);

  async function handleCreateStore(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const created = await apiRequest<PartnerStore>('/api/consignment/stores', {
        method: 'POST',
        body: JSON.stringify({
          name: storeName,
          contactName,
          whatsappNumber,
          commissionPercentage: Number(commissionPercentage),
          address,
        }),
      });
      setStoreName('');
      setContactName('');
      setWhatsappNumber('');
      setAddress('');
      setShowStoreForm(false);
      setSelectedStoreId(String(created.id));
      await loadBase();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateSettlement(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedStoreId) return;

    const itemsSold = Object.entries(soldQty)
      .filter(([, q]) => q > 0)
      .map(([productId, quantity]) => ({ productId: Number(productId), quantity }));

    const itemsRestocked = Object.entries(restockedQty)
      .filter(([, q]) => q > 0)
      .map(([productId, quantity]) => ({ productId: Number(productId), quantity }));

    if (itemsSold.length === 0 && itemsRestocked.length === 0) {
      setError('Informe ao menos 1 unidade vendida ou reposta para registrar o acerto.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setLastWhatsappPreview(null);
    try {
      const created = await apiRequest<ConsignmentSettlement>(
        `/api/consignment/stores/${selectedStoreId}/settlements`,
        {
          method: 'POST',
          body: JSON.stringify({
            itemsSold,
            itemsRestocked,
            sendWhatsapp,
          }),
        }
      );
      setSoldQty({});
      setRestockedQty({});
      if (created.whatsappMessagePreview) {
        setLastWhatsappPreview(created.whatsappMessagePreview);
      }
      await Promise.all([loadBase(), loadInventory(selectedStoreId)]);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMarkPaid(id: number) {
    try {
      await apiRequest(`/api/consignment/settlements/${id}/pay`, { method: 'PATCH' });
      await loadBase();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const invMap = new Map(storeInventory.map((i) => [i.productId, i.quantityInStore]));
  const selectedStore = stores.find((s) => String(s.id) === selectedStoreId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#0F172A]">
            Consignação em Lojas Parceiras
          </h1>
          <p className="text-sm text-[#475569]">
            Acerto no balcão, reposição do estoque central e resumo automático para WhatsApp.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => setShowStoreForm((v) => !v)}>
            <Plus className="h-4 w-4" />
            Nova Loja
          </Button>
          <Button variant="outline" size="sm" onClick={() => void loadBase()}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {lastWhatsappPreview && (
        <Card className="border-emerald-200 bg-emerald-50/50">
          <CardHeader>
            <CardTitle className="text-emerald-800 flex items-center gap-2">
              <Send className="h-4 w-4" />
              Resumo do Acerto (WhatsApp)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="whitespace-pre-wrap font-sans text-xs text-slate-800 bg-white border border-[#E2E8F0] rounded-md p-3">
              {lastWhatsappPreview}
            </pre>
          </CardContent>
        </Card>
      )}

      {showStoreForm && (
        <Card>
          <CardHeader>
            <CardTitle>Cadastrar Loja Parceira</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleCreateStore}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
            >
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Nome da Loja
                </label>
                <input
                  type="text"
                  required
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm"
                  placeholder="Armazém Central"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Responsável
                </label>
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm"
                  placeholder="João Silva"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  WhatsApp
                </label>
                <input
                  type="text"
                  required
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm"
                  placeholder="5531999999999"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Comissão Loja (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="100"
                  required
                  value={commissionPercentage}
                  onChange={(e) => setCommissionPercentage(e.target.value)}
                  className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Endereço
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm"
                  placeholder="Rua Principal, 120"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-5 flex justify-end">
                <Button type="submit" disabled={submitting}>
                  Salvar Loja
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Store Selector + Settlement Counter Form */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <CardTitle className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-[#FF6B00]" />
            Acerto & Reposição no Balcão
          </CardTitle>
          <div className="w-full sm:w-72">
            <select
              value={selectedStoreId}
              onChange={(e) => setSelectedStoreId(e.target.value)}
              className="w-full h-10 rounded-md border border-[#E2E8F0] bg-white px-3 text-sm"
            >
              <option value="">Selecione uma loja parceira...</option>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.commissionPercentage}% comissão)
                </option>
              ))}
            </select>
          </div>
        </CardHeader>

        <CardContent>
          {!selectedStore ? (
            <p className="text-sm text-[#475569] py-4">
              Cadastre ou selecione uma loja parceira acima para iniciar o acerto.
            </p>
          ) : (
            <form onSubmit={handleCreateSettlement} className="space-y-4">
              <div className="overflow-x-auto border border-[#E2E8F0] rounded-md">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                      <th className="py-2.5 px-3">SKU / Produto</th>
                      <th className="py-2.5 px-3 text-right">Na Loja</th>
                      <th className="py-2.5 px-3 text-right">Central</th>
                      <th className="py-2.5 px-3 text-right">Vendido</th>
                      <th className="py-2.5 px-3 text-right">Repor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] text-sm">
                    {products.map((p) => {
                      const inStore = invMap.get(p.id) ?? 0;
                      return (
                        <tr key={p.id}>
                          <td className="py-2.5 px-3">
                            <span className="font-mono text-xs text-[#475569] mr-1.5">
                              {p.sku}
                            </span>
                            <span className="font-medium">{p.name}</span>
                            <span className="block text-xs text-[#475569] tabular-nums">
                              {formatCurrencyBRL(p.suggestedPrice)}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums font-semibold">
                            {inStore} un
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums text-[#475569]">
                            {p.centralStockQuantity} un
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <input
                              type="number"
                              min="0"
                              max={inStore}
                              value={soldQty[p.id] ?? 0}
                              onChange={(e) =>
                                setSoldQty((prev) => ({
                                  ...prev,
                                  [p.id]: Number(e.target.value),
                                }))
                              }
                              className="w-20 h-10 rounded-md border border-[#E2E8F0] px-2 text-right tabular-nums"
                            />
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <input
                              type="number"
                              min="0"
                              max={p.centralStockQuantity}
                              value={restockedQty[p.id] ?? 0}
                              onChange={(e) =>
                                setRestockedQty((prev) => ({
                                  ...prev,
                                  [p.id]: Number(e.target.value),
                                }))
                              }
                              className="w-20 h-10 rounded-md border border-[#E2E8F0] px-2 text-right tabular-nums"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <label className="flex items-center gap-2 text-sm text-[#475569] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sendWhatsapp}
                    onChange={(e) => setSendWhatsapp(e.target.checked)}
                    className="rounded border-[#E2E8F0]"
                  />
                  <span>Gerar / enviar comprovante via WhatsApp</span>
                </label>

                <Button type="submit" size="lg" disabled={submitting} className="w-full sm:w-auto">
                  <Store className="h-4 w-4" />
                  {submitting ? 'Registrando acerto...' : 'Fechar Acerto na Loja'}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Settlements History */}
      <Card>
        <CardHeader>
          <CardTitle>Histórico de Acertos ({settlements.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Loja</th>
                <th className="py-3 px-4 text-right">Bruto</th>
                <th className="py-3 px-4 text-right">Comissão</th>
                <th className="py-3 px-4 text-right">Líquido</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#475569]">
                    Carregando acertos...
                  </td>
                </tr>
              ) : settlements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#475569]">
                    Nenhum acerto registrado ainda.
                  </td>
                </tr>
              ) : (
                settlements.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 font-mono text-xs text-[#475569] tabular-nums">
                      #{s.id}
                    </td>
                    <td className="py-3 px-4 font-medium">{s.storeName}</td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {formatCurrencyBRL(s.totalGrossValue)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-[#475569]">
                      {formatCurrencyBRL(s.storeCommissionValue)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-bold">
                      {formatCurrencyBRL(s.netReceivableValue)}
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={s.paymentStatus === 'PAID' ? 'success' : 'warning'}>
                        {s.paymentStatus === 'PAID' ? 'PAGO' : 'PENDENTE'}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {s.paymentStatus === 'PENDING' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void handleMarkPaid(s.id)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          Marcar Pago
                        </Button>
                      )}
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
