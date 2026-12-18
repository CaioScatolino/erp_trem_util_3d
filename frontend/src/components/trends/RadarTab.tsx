'use client';

import React, { useState } from 'react';
import { ShieldAlert, ExternalLink, Radar, Calculator, Trophy } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatCurrencyBRL } from '@/lib/utils';
import { TrendRadarItem } from '@/types';

interface RadarTabProps {
  items: TrendRadarItem[];
  loading: boolean;
  onAnalyzeLeader: (item: TrendRadarItem) => void;
}

export function RadarTab({ items, loading, onAnalyzeLeader }: RadarTabProps) {
  const [hideIpRisk, setHideIpRisk] = useState(false);
  const [minScore, setMinScore] = useState(0);

  const filtered = items.filter((item) => {
    if (hideIpRisk && item.ipRisk) return false;
    if (item.opportunityScore < minScore) return false;
    return true;
  });

  function scoreBadgeVariant(score: number) {
    if (score >= 65) return 'success' as const;
    if (score >= 45) return 'accent' as const;
    return 'neutral' as const;
  }

  function competitionLabel(strongCount: number) {
    if (strongCount === 0) return 'Concorrência baixa';
    if (strongCount <= 2) return 'Concorrência média';
    return 'Concorrência alta';
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Radar className="h-4 w-4 text-[#FF6B00]" />
              Radar de Oportunidades ({filtered.length})
            </CardTitle>
            <p className="text-xs text-[#475569] mt-1">
              Cruzamento de vendas, crescimento em 24h e concorrência (anúncios com 1.000+ vendas), filtrando itens não-3D.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-2 cursor-pointer text-[#475569]">
              <input
                type="checkbox"
                checked={hideIpRisk}
                onChange={(e) => setHideIpRisk(e.target.checked)}
                className="rounded border-[#E2E8F0]"
              />
              <span>Ocultar risco de IP</span>
            </label>

            <select
              value={minScore}
              onChange={(e) => setMinScore(Number(e.target.value))}
              className="h-9 rounded-md border border-[#E2E8F0] bg-white px-2.5 text-xs"
            >
              <option value={0}>Score: Todos</option>
              <option value={50}>Score ≥ 50</option>
              <option value={65}>Score ≥ 65 (Alta oportunidade)</option>
            </select>
          </div>
        </CardHeader>
      </Card>

      {loading ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-[#475569]">
            Calculando oportunidades...
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-[#475569]">
            Nenhum snapshot no radar. Clique em <strong>Coletar Agora</strong> na aba{' '}
            <strong>Subindo Hoje</strong>.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item, idx) => {
            const shopeeUrl = `https://shopee.com.br/search?keyword=${encodeURIComponent(
              item.term
            )}`;
            const makerWorldUrl = `https://makerworld.com/pt/search/models?keyword=${encodeURIComponent(
              item.term.replace(/\s*3d$/i, '')
            )}`;

            return (
              <Card
                key={item.id}
                className={`flex flex-col justify-between ${
                  idx < 3 ? 'border-[#FF6B00]/50' : ''
                }`}
              >
                <div>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-mono text-[#475569]">
                          #{idx + 1} • {item.provider}
                        </span>
                        <h3 className="text-sm font-bold text-[#0F172A] capitalize mt-0.5">
                          {item.term}
                        </h3>
                        <p className="text-[11px] text-[#475569]">
                          {competitionLabel(item.strongListingsCount)}
                        </p>
                      </div>
                      <Badge
                        variant={scoreBadgeVariant(item.opportunityScore)}
                        className="text-xs font-bold shrink-0"
                      >
                        {item.opportunityScore}/100
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-3 pt-4">
                    <div className="grid grid-cols-3 gap-2 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-center text-xs tabular-nums">
                      <div>
                        <span className="block font-bold text-[#0F172A]">
                          {item.totalSales.toLocaleString('pt-BR')}
                        </span>
                        <span className="text-[10px] text-[#475569]">
                          vendas
                          {item.salesDelta24h > 0 && (
                            <span className="text-emerald-700 font-semibold">
                              {' '}
                              (+{item.salesDelta24h})
                            </span>
                          )}
                        </span>
                      </div>
                      <div>
                        <span className="block font-bold text-[#0F172A]">
                          {item.strongListingsCount}
                        </span>
                        <span className="text-[10px] text-[#475569]">anúncios 1k+</span>
                      </div>
                      <div>
                        <span className="block font-bold text-[#FF6B00]">
                          {formatCurrencyBRL(item.typicalPrice)}
                        </span>
                        <span className="text-[10px] text-[#475569]">preço típico</span>
                      </div>
                    </div>

                    {item.ipRisk && (
                      <div className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs text-red-700 flex items-center gap-1.5">
                        <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          Risco de marca:{' '}
                          {(Array.isArray(item.ipRiskTerms) ? item.ipRiskTerms : []).join(', ')}
                        </span>
                      </div>
                    )}

                    {item.leaderTitle && (
                      <div className="rounded-md border border-[#E2E8F0] bg-white p-2.5 flex items-center gap-2.5">
                        {item.leaderImageUrl ? (
                          <img
                            src={item.leaderImageUrl}
                            alt={item.leaderTitle}
                            className="h-12 w-12 rounded object-cover border border-[#E2E8F0] shrink-0"
                          />
                        ) : (
                          <div className="h-12 w-12 rounded bg-[#0B192C] text-[#FF6B00] flex items-center justify-center shrink-0">
                            <Trophy className="h-5 w-5" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1 text-xs">
                          <span className="block font-medium text-[#0F172A] line-clamp-2">
                            {item.leaderTitle}
                          </span>
                          <span className="text-[11px] text-[#475569] tabular-nums">
                            {item.leaderPrice ? formatCurrencyBRL(item.leaderPrice) : '-'} •{' '}
                            {item.leaderSales.toLocaleString('pt-BR')} vendas
                          </span>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </div>

                <div className="px-5 pb-4 pt-2 border-t border-[#E2E8F0] flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={() => onAnalyzeLeader(item)}
                  >
                    <Calculator className="h-3.5 w-3.5" />
                    Analisar Líder
                  </Button>
                  <a
                    href={shopeeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1 h-8 px-2.5 rounded-md border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                  >
                    Shopee <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={makerWorldUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1 h-8 px-2.5 rounded-md border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                  >
                    MakerWorld <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
