'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Star,
  ExternalLink,
  Calculator,
  ShieldAlert,
  Wrench,
  TrendingUp,
  Play,
  Search,
  Image as ImageIcon,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { apiRequest } from '@/lib/api';
import { cn, formatCurrencyBRL } from '@/lib/utils';
import { CuratedRankingItem, RankingCategory } from '@/types';

interface RankingTabProps {
  items: CuratedRankingItem[];
  loading: boolean;
  onAnalyzeItem: (item: CuratedRankingItem) => void;
}

const CATEGORIES: Array<{ id: 'ALL' | RankingCategory; label: string }> = [
  { id: 'ALL', label: 'Todos' },
  { id: 'utilitario', label: 'Utilitários' },
  { id: 'brinquedo', label: 'Brinquedos' },
  { id: 'religioso', label: 'Religioso' },
  { id: 'decoracao', label: 'Decoração' },
  { id: 'sazonal', label: 'Sazonal' },
];

interface PreviewResponse {
  imageUrl: string | null;
  videoUrl: string | null;
}

function RankingCard({
  item,
  index,
  onAnalyzeItem,
}: {
  item: CuratedRankingItem;
  index: number;
  onAnalyzeItem: (item: CuratedRankingItem) => void;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(item.previewImageUrl);
  const [videoUrl, setVideoUrl] = useState<string | null>(item.previewVideoUrl);
  const [loadedPreview, setLoadedPreview] = useState(Boolean(item.previewImageUrl));

  useEffect(() => {
    if (loadedPreview || !cardRef.current) return;

    const el = cardRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          setLoadedPreview(true);
          void apiRequest<PreviewResponse>(
            `/api/trends/preview?q=${encodeURIComponent(item.searchQuery)}`
          )
            .then((res) => {
              if (res.imageUrl) setImageUrl(res.imageUrl);
              if (res.videoUrl) setVideoUrl(res.videoUrl);
            })
            .catch(() => {
              // Silent fallback to icon placeholder
            });
        }
      },
      { rootMargin: '120px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [item.searchQuery, loadedPreview]);

  return (
    <div ref={cardRef} className="h-full">
      <Card className="h-full flex flex-col justify-between overflow-hidden">
        <div>
          {/* Visual Preview Thumbnail */}
          <div className="relative h-44 bg-[#0B192C] border-b border-[#E2E8F0] overflow-hidden">
            {imageUrl ? (
              <a
                href={videoUrl || item.makerWorldUrl}
                target="_blank"
                rel="noreferrer"
                className="group block w-full h-full relative"
                title="Ver demonstração do produto impresso"
              >
                <img
                  src={imageUrl}
                  alt={item.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-black/75 px-2 py-1 text-[11px] font-medium text-white">
                  <Play className="h-3 w-3 text-[#FF6B00] fill-[#FF6B00]" />
                  Ver vídeo
                </span>
              </a>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 gap-1.5">
                <ImageIcon className="h-7 w-7 opacity-60" />
                <span className="text-[11px]">Carregando preview...</span>
              </div>
            )}
            <span className="absolute top-2.5 left-2.5 rounded-md bg-[#0B192C]/90 border border-white/15 px-2 py-0.5 font-mono text-xs font-bold text-[#FF6B00]">
              #{index + 1}
            </span>
            <div className="absolute top-2.5 right-2.5 flex flex-wrap gap-1 justify-end max-w-[70%]">
              {item.badges.map((b) => (
                <Badge key={b} variant="accent" className="bg-[#0B192C]/90 text-white border-[#FF6B00]/60">
                  {b}
                </Badge>
              ))}
            </div>
          </div>

          <CardHeader className="pb-3">
            <CardTitle className="text-sm leading-snug">{item.title}</CardTitle>
          </CardHeader>

          <CardContent className="space-y-3 pt-3">
            <p className="text-xs text-[#475569] leading-relaxed">{item.description}</p>

            {/* Why Recommended + Demand Numbers */}
            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-[#0B192C]">
                <TrendingUp className="h-3.5 w-3.5 text-[#FF6B00]" />
                <span>Por que recomendamos</span>
              </div>
              <p className="text-[#475569] leading-relaxed">{item.whyRecommended}</p>
              <div className="grid grid-cols-1 gap-1 pt-1.5 border-t border-[#E2E8F0] text-[11px] tabular-nums text-[#0F172A]">
                <div>
                  <span className="text-[#475569]">Buscas:</span>{' '}
                  <strong>{item.estimatedMonthlySearches}</strong>
                </div>
                <div>
                  <span className="text-[#475569]">Saída:</span>{' '}
                  <strong>{item.estimatedMonthlySales}</strong>
                </div>
                <div>
                  <span className="text-[#475569]">Volume no nicho:</span>{' '}
                  <strong className="text-emerald-700">{item.estimatedMonthlyRevenue}</strong>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-md border border-[#E2E8F0] bg-white p-2.5 text-center text-xs tabular-nums">
              <div>
                <span className="block text-[10px] uppercase text-[#475569]">Peso est.</span>
                <strong>{item.suggestedWeightGrams} g</strong>
              </div>
              <div>
                <span className="block text-[10px] uppercase text-[#475569]">Tempo</span>
                <strong>{item.suggestedMinutes} min</strong>
              </div>
              <div>
                <span className="block text-[10px] uppercase text-[#475569]">Ticket</span>
                <strong className="text-[#FF6B00]">
                  {formatCurrencyBRL(item.suggestedPrice)}
                </strong>
              </div>
            </div>

            <div className="rounded-md border border-[#E2E8F0] bg-white p-2.5 text-xs text-[#0F172A]">
              <span className="flex items-center gap-1.5 font-semibold text-[#0B192C] mb-1">
                <Wrench className="h-3.5 w-3.5 text-[#FF6B00]" /> Dica de Impressão
              </span>
              <p className="text-[#475569] leading-relaxed">{item.printingTip}</p>
            </div>

            {item.brandWarning && (
              <div className="rounded-md border border-red-200 bg-red-50 p-2.5 text-xs text-red-800 flex items-start gap-2">
                <ShieldAlert className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                <span>{item.brandWarning}</span>
              </div>
            )}
          </CardContent>
        </div>

        <div className="px-5 pb-4 pt-2 border-t border-[#E2E8F0] flex flex-wrap gap-2">
          <Button size="sm" className="flex-1" onClick={() => onAnalyzeItem(item)}>
            <Calculator className="h-3.5 w-3.5" />
            Calcular Lucro
          </Button>
          <a
            href={item.shopeeSearchUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1 h-8 px-2.5 rounded-md border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            Shopee <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href={item.makerWorldUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1 h-8 px-2.5 rounded-md border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            MakerWorld <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </Card>
    </div>
  );
}

export function RankingTab({ items, loading, onAnalyzeItem }: RankingTabProps) {
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | RankingCategory>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const categoryCounts = items.reduce<Record<string, number>>((acc, item) => {
    acc[item.category] = (acc[item.category] ?? 0) + 1;
    return acc;
  }, {});

  const filtered = items.filter((item) => {
    if (selectedCategory !== 'ALL' && item.category !== selectedCategory) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.whyRecommended.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A] flex items-center gap-2">
            <Star className="h-4 w-4 text-[#FF6B00]" />
            Ranking do Dia: O que imprimir agora ({filtered.length})
          </h2>
          <p className="text-xs text-[#475569]">
            Catálogo com 50 ideias validadas, volume estimado no nicho, dicas técnicas e busca automática de preview.
          </p>
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="h-4 w-4 text-[#475569] absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar produto ou nicho..."
            className="w-full h-9 pl-9 pr-3 rounded-md border border-[#E2E8F0] bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((cat) => {
          const count = cat.id === 'ALL' ? items.length : categoryCounts[cat.id] ?? 0;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={cn(
                'px-3 py-1.5 rounded-md text-xs font-medium border transition-colors tabular-nums',
                selectedCategory === cat.id
                  ? 'bg-[#0B192C] text-white border-[#0B192C]'
                  : 'bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F8FAFC]'
              )}
            >
              {cat.label} ({count})
            </button>
          );
        })}
      </div>

      {loading ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-[#475569]">
            Carregando catálogo de tendências...
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-[#475569]">
            Nenhum produto encontrado para esse filtro.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item, idx) => (
            <RankingCard
              key={item.id}
              item={item}
              index={idx}
              onAnalyzeItem={onAnalyzeItem}
            />
          ))}
        </div>
      )}
    </div>
  );
}
