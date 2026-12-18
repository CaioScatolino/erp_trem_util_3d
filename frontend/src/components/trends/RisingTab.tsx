'use client';

import React, { useState } from 'react';
import { Sparkles, Search, RefreshCw, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TrendKeywordItem } from '@/types';

interface RisingTabProps {
  keywords: TrendKeywordItem[];
  loading: boolean;
  collecting: boolean;
  onRunCollect: () => void;
  onAnalyzeTerm: (term: string) => void;
}

export function RisingTab({
  keywords,
  loading,
  collecting,
  onRunCollect,
  onAnalyzeTerm,
}: RisingTabProps) {
  const [filterSeed, setFilterSeed] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const seeds = Array.from(new Set(keywords.map((k) => k.seed)));

  const filtered = keywords.filter((item) => {
    if (filterSeed !== 'ALL' && item.seed !== filterSeed) return false;
    if (
      searchTerm.trim() &&
      !item.term.toLowerCase().includes(searchTerm.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const newCount = keywords.filter((k) => k.isNew).length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs uppercase tracking-wider text-[#475569]">
              Termos Monitorados
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{keywords.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs uppercase tracking-wider text-[#475569]">
              Novos nas Últimas 24h
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-[#FF6B00]">
              {newCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#475569]">
                Coleta Google + Marketplaces
              </p>
              <p className="mt-1 text-xs text-[#475569]">Agendada diária às 06:00</p>
            </div>
            <Button size="sm" onClick={onRunCollect} disabled={collecting}>
              <RefreshCw className={`h-4 w-4 ${collecting ? 'animate-spin' : ''}`} />
              {collecting ? 'Coletando...' : 'Coletar Agora'}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#FF6B00]" />
            Sugestões do Google Autocomplete ({filtered.length})
          </CardTitle>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative">
              <Search className="h-4 w-4 text-[#475569] absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filtrar termo..."
                className="h-9 pl-9 pr-3 rounded-md border border-[#E2E8F0] text-xs focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
              />
            </div>
            <select
              value={filterSeed}
              onChange={(e) => setFilterSeed(e.target.value)}
              className="h-9 rounded-md border border-[#E2E8F0] bg-white px-3 text-xs"
            >
              <option value="ALL">Todas as seeds</option>
              {seeds.map((seed) => (
                <option key={seed} value={seed}>
                  {seed}
                </option>
              ))}
            </select>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                <th className="py-3 px-4">Termo Buscado</th>
                <th className="py-3 px-4">Seed</th>
                <th className="py-3 px-4">Status 24h</th>
                <th className="py-3 px-4">Primeira Detecção</th>
                <th className="py-3 px-4 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#475569]">
                    Carregando termos...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#475569]">
                    Nenhum termo coletado ainda. Clique em <strong>Coletar Agora</strong> para rodar o Autocomplete + Radar.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 font-medium text-[#0F172A]">{item.term}</td>
                    <td className="py-3 px-4">
                      <Badge variant="neutral">{item.seed}</Badge>
                    </td>
                    <td className="py-3 px-4">
                      {item.isNew ? (
                        <Badge variant="accent">Novo hoje</Badge>
                      ) : (
                        <Badge variant="neutral">Recorrente</Badge>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#475569] tabular-nums">
                      {new Date(item.firstSeenAt).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <a
                          href={`https://shopee.com.br/search?keyword=${encodeURIComponent(
                            item.term
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                        >
                          Shopee <ExternalLink className="h-3 w-3" />
                        </a>
                        <a
                          href={`https://makerworld.com/pt/search/models?keyword=${encodeURIComponent(
                            item.term.replace(/\s*3d$/i, '')
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                        >
                          MakerWorld <ExternalLink className="h-3 w-3" />
                        </a>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onAnalyzeTerm(item.term)}
                        >
                          Analisar
                        </Button>
                      </div>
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
