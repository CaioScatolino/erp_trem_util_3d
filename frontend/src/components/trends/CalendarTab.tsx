'use client';

import React, { useState } from 'react';
import { Calendar, Plus, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { apiRequest } from '@/lib/api';
import { SeasonalEventItem, SeasonalStatus } from '@/types';

interface CalendarTabProps {
  events: SeasonalEventItem[];
  loading: boolean;
  onRefresh: () => void;
}

const STATUS_BADGE: Record<SeasonalStatus, 'success' | 'warning' | 'danger'> = {
  ON_TRACK: 'success',
  START_NOW: 'warning',
  LOCAL_ONLY: 'danger',
};

export function CalendarTab({ events, loading, onRefresh }: CalendarTabProps) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [leadTimeDays, setLeadTimeDays] = useState('21');
  const [productsText, setProductsText] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const suggestedProducts = productsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      await apiRequest('/api/trends/calendar', {
        method: 'POST',
        body: JSON.stringify({
          name,
          eventDate,
          leadTimeDays: Number(leadTimeDays),
          suggestedProducts,
          notes: notes || null,
        }),
      });
      setName('');
      setEventDate('');
      setProductsText('');
      setNotes('');
      setShowForm(false);
      onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    try {
      await apiRequest(`/api/trends/calendar/${id}`, { method: 'DELETE' });
      onRefresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  function formatDateBR(iso: string) {
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p className="text-xs text-[#475569]">
          Antecedência padrão de produção e logística: <strong>21 dias antes da data comercial</strong>.
        </p>
        <Button variant="secondary" size="sm" onClick={() => setShowForm((v) => !v)}>
          <Plus className="h-4 w-4" />
          Nova Data Sazonal
        </Button>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Adicionar Data Comercial</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleCreate}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
            >
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Nome do Evento
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Feira Local / Halloween"
                  className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Data
                </label>
                <input
                  type="date"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Antecedência (dias)
                </label>
                <input
                  type="number"
                  min="1"
                  max="120"
                  required
                  value={leadTimeDays}
                  onChange={(e) => setLeadTimeDays(e.target.value)}
                  className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm tabular-nums"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Sugestões de Produtos (separados por vírgula)
                </label>
                <input
                  type="text"
                  value={productsText}
                  onChange={(e) => setProductsText(e.target.value)}
                  placeholder="Luminária Abóbora, Porta-Doces 3D"
                  className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Observações
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full h-10 rounded-md border border-[#E2E8F0] px-3 text-sm"
                />
              </div>
              <Button type="submit" disabled={saving}>
                {saving ? 'Salvando...' : 'Salvar Data'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-[#475569]">
            Carregando calendário sazonal...
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {events.map((ev) => (
            <Card key={ev.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-[#FF6B00]" />
                    {ev.name}
                  </CardTitle>
                  <p className="text-xs text-[#475569] tabular-nums mt-1">
                    Data: <strong>{formatDateBR(ev.eventDate)}</strong> • Faltam{' '}
                    <strong>{ev.daysRemaining} dias</strong>
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge variant={STATUS_BADGE[ev.status]}>{ev.statusLabel}</Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleDelete(ev.id)}
                    title="Remover data"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-slate-400 hover:text-red-600" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs tabular-nums">
                  Data limite para iniciar impressão:{' '}
                  <strong className="text-[#0F172A]">
                    {formatDateBR(ev.startPrintingDate)}
                  </strong>{' '}
                  ({ev.leadTimeDays} dias antes)
                </div>

                {Array.isArray(ev.suggestedProducts) && ev.suggestedProducts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {ev.suggestedProducts.map((prod) => (
                      <Badge key={prod} variant="neutral">
                        {prod}
                      </Badge>
                    ))}
                  </div>
                )}

                {ev.notes && <p className="text-xs text-[#475569]">{ev.notes}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
