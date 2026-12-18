'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { TrendingUp, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AnalyzerSeedData, AnalyzerTab } from '@/components/trends/AnalyzerTab';
import { CalendarTab } from '@/components/trends/CalendarTab';
import { RadarTab } from '@/components/trends/RadarTab';
import { RankingTab } from '@/components/trends/RankingTab';
import { RisingTab } from '@/components/trends/RisingTab';
import { WatchedTab } from '@/components/trends/WatchedTab';
import { apiRequest } from '@/lib/api';
import { cn } from '@/lib/utils';
import {
  CuratedRankingItem,
  SeasonalEventItem,
  TrendCostProfile,
  TrendKeywordItem,
  TrendRadarItem,
  WatchedProductItem,
} from '@/types';

type TrendsTabId = 'ranking' | 'rising' | 'radar' | 'analyzer' | 'watched' | 'calendar';

const TABS: Array<{ id: TrendsTabId; label: string }> = [
  { id: 'ranking', label: 'Ranking do Dia' },
  { id: 'radar', label: 'Radar de Oportunidades' },
  { id: 'rising', label: 'Subindo Hoje' },
  { id: 'analyzer', label: 'Analisar Produto' },
  { id: 'watched', label: 'Acompanhando' },
  { id: 'calendar', label: 'Calendário Sazonal' },
];

export default function TendenciasPage() {
  const [activeTab, setActiveTab] = useState<TrendsTabId>('ranking');
  const [loading, setLoading] = useState(true);
  const [collecting, setCollecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [rankingItems, setRankingItems] = useState<CuratedRankingItem[]>([]);
  const [keywords, setKeywords] = useState<TrendKeywordItem[]>([]);
  const [radarItems, setRadarItems] = useState<TrendRadarItem[]>([]);
  const [costProfile, setCostProfile] = useState<TrendCostProfile | null>(null);
  const [watchedItems, setWatchedItems] = useState<WatchedProductItem[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<SeasonalEventItem[]>([]);
  const [analyzerSeed, setAnalyzerSeed] = useState<AnalyzerSeedData | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rankingData, risingData, radarData, profileData, watchedData, calendarData] =
        await Promise.all([
          apiRequest<CuratedRankingItem[]>('/api/trends/ranking'),
          apiRequest<TrendKeywordItem[]>('/api/trends/rising'),
          apiRequest<TrendRadarItem[]>('/api/trends/radar'),
          apiRequest<TrendCostProfile>('/api/trends/cost-profile'),
          apiRequest<WatchedProductItem[]>('/api/trends/watched'),
          apiRequest<SeasonalEventItem[]>('/api/trends/calendar'),
        ]);
      setRankingItems(rankingData);
      setKeywords(risingData);
      setRadarItems(radarData);
      setCostProfile(profileData);
      setWatchedItems(watchedData);
      setCalendarEvents(calendarData);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleRunCollect() {
    setCollecting(true);
    setError(null);
    setStatusMessage(null);
    try {
      const res = await apiRequest<{
        autocomplete?: { termsFound: number; newTermsCount: number };
        snapshots?: { snapshotsSaved: number };
      }>('/api/trends/collect', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setStatusMessage(
        `Coleta concluída: ${res.autocomplete?.termsFound ?? 0} termos (${
          res.autocomplete?.newTermsCount ?? 0
        } novos) e ${res.snapshots?.snapshotsSaved ?? 0} nichos avaliados.`
      );
      await loadAll();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setCollecting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#0F172A] flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-[#FF6B00]" />
            Inteligência de Mercado &amp; Radar de Tendências 3D
          </h1>
          <p className="text-sm text-[#475569]">
            Produtos em alta para imprimir, radar de oportunidades Shopee, cálculo real de lucro/hora e calendário sazonal.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={() => void loadAll()}>
          <RefreshCw className="h-4 w-4" />
          Atualizar Dados
        </Button>
      </div>

      {/* Tabs Navigation */}
      <div className="flex gap-1 overflow-x-auto border-b border-[#E2E8F0]">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'shrink-0 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors',
              activeTab === tab.id
                ? 'border-[#FF6B00] text-[#0F172A]'
                : 'border-transparent text-[#475569] hover:text-[#0F172A]'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {statusMessage && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {statusMessage}
        </div>
      )}

      {activeTab === 'ranking' && (
        <RankingTab
          items={rankingItems}
          loading={loading}
          onAnalyzeItem={(item) => {
            setAnalyzerSeed({
              title: item.title,
              price: item.suggestedPrice,
              weightGrams: item.suggestedWeightGrams,
              printTimeMinutes: item.suggestedMinutes,
              marketplace: 'SHOPEE',
            });
            setActiveTab('analyzer');
          }}
        />
      )}

      {activeTab === 'radar' && (
        <RadarTab
          items={radarItems}
          loading={loading}
          onAnalyzeLeader={(item) => {
            setAnalyzerSeed({
              title: item.leaderTitle || item.term,
              url: item.leaderUrl || undefined,
              price: item.leaderPrice ? Number(item.leaderPrice) : Number(item.typicalPrice),
              sales: item.leaderSales || item.totalSales,
              marketplace:
                item.leaderMarketplace === 'MERCADO_LIVRE'
                  ? 'MERCADO_LIVRE'
                  : 'SHOPEE',
            });
            setActiveTab('analyzer');
          }}
        />
      )}

      {activeTab === 'rising' && (
        <RisingTab
          keywords={keywords}
          loading={loading}
          collecting={collecting}
          onRunCollect={() => void handleRunCollect()}
          onAnalyzeTerm={(term) => {
            setAnalyzerSeed({ title: term });
            setActiveTab('analyzer');
          }}
        />
      )}

      {activeTab === 'analyzer' && (
        <AnalyzerTab
          costProfile={costProfile}
          seedData={analyzerSeed}
          onProfileUpdated={(updated) => setCostProfile(updated)}
          onWatchedAdded={() => void loadAll()}
        />
      )}

      {activeTab === 'watched' && (
        <WatchedTab
          items={watchedItems}
          loading={loading}
          onRefresh={() => void loadAll()}
        />
      )}

      {activeTab === 'calendar' && (
        <CalendarTab
          events={calendarEvents}
          loading={loading}
          onRefresh={() => void loadAll()}
        />
      )}
    </div>
  );
}
