'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Box,
  Factory,
  Layers,
  Store,
  ArrowRight,
  Scale,
  PackageCheck,
  AlertTriangle,
  Wallet,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { apiRequest } from '@/lib/api';
import { formatCurrencyBRL, formatGrams } from '@/lib/utils';
import { DashboardSummaryResponse } from '@/types';

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await apiRequest<DashboardSummaryResponse>('/api/dashboard');
        if (!active) return;
        setSummary(data);
        setApiOnline(true);
      } catch {
        if (!active) return;
        setApiOnline(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-md border border-[#E2E8F0] bg-[#0B192C] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="p-5 md:p-6 lg:col-span-7 space-y-2 text-white">
            <div className="flex items-center gap-2">
              <Badge variant="accent">ERP Completo</Badge>
              <Badge
                variant={
                  apiOnline === true
                    ? 'success'
                    : apiOnline === false
                    ? 'warning'
                    : 'neutral'
                }
              >
                {apiOnline === true
                  ? summary?.cached
                    ? 'API Online (Cache)'
                    : 'API Conectada'
                  : apiOnline === false
                  ? 'API Offline'
                  : 'Conectando...'}
              </Badge>
            </div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight">
              TREM ÚTIL <span className="text-[#FF6B00]">3D</span> — Painel Operacional
            </h1>
            <p className="text-sm text-slate-300 max-w-xl">
              Gestão técnica de matéria-prima, catálogo fatiado (.gcode.3mf),
              ordens de produção por turno e consignação em lojas parceiras.
            </p>
          </div>
          <div className="hidden lg:block lg:col-span-5 h-44 relative">
            <img
              src="/images/banner.jpg"
              alt="Trem Útil 3D Engenharia"
              className="w-full h-full object-cover opacity-90"
            />
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 flex items-start justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#475569]">
                Filamento Disponível
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[#0F172A]">
                {formatGrams(summary?.filaments.totalAvailableGrams ?? 0)}
              </p>
              <p className="mt-1 text-xs text-[#475569] tabular-nums">
                {summary?.filaments.activeSpools ?? 0} carretéis •{' '}
                {formatCurrencyBRL(summary?.filaments.avgCostPerKg ?? 0)}/kg
              </p>
            </div>
            <div className="p-2 rounded-md bg-[#0B192C] text-white">
              <Scale className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-start justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#475569]">
                Estoque Central
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[#0F172A]">
                {summary?.catalog.totalCentralUnits ?? 0} un
              </p>
              <p className="mt-1 text-xs text-[#475569] tabular-nums">
                {summary?.catalog.activeProducts ?? 0} SKUs •{' '}
                {formatCurrencyBRL(summary?.catalog.estimatedCentralStockValue ?? 0)}
              </p>
            </div>
            <div className="p-2 rounded-md bg-[#0B192C] text-white">
              <PackageCheck className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-start justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#475569]">
                Produção Acumulada
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[#0F172A]">
                {summary?.production.totalUnitsProduced ?? 0} un
              </p>
              <p className="mt-1 text-xs text-[#475569] tabular-nums">
                {summary?.production.totalOrders ?? 0} ordens • Custo{' '}
                {formatCurrencyBRL(summary?.production.totalProductionCost ?? 0)}
              </p>
            </div>
            <div className="p-2 rounded-md bg-[#FF6B00] text-white">
              <Factory className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-start justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#475569]">
                A Receber (Consignação)
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[#0F172A]">
                {formatCurrencyBRL(summary?.consignment.pendingReceivables ?? 0)}
              </p>
              <p className="mt-1 text-xs text-[#475569] tabular-nums">
                {summary?.consignment.totalUnitsInStores ?? 0} un em{' '}
                {summary?.consignment.activeStores ?? 0} lojas
              </p>
            </div>
            <div className="p-2 rounded-md bg-[#0B192C] text-white">
              <Wallet className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Low Stock Alerts */}
      {summary && summary.supplies.lowStockCount > 0 && (
        <Card className="border-amber-200 bg-amber-50/40">
          <CardHeader>
            <CardTitle className="text-amber-800 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Alerta de Insumos com Estoque Baixo ({summary.supplies.lowStockCount})
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {summary.supplies.lowStockItems.map((item) => (
              <Badge key={item.id} variant="warning">
                {item.name}: {item.stockQuantity} un (mín {item.minStockAlert})
              </Badge>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#FF6B00]" />
              Filamentos & Insumos
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <p className="text-sm text-[#475569]">
              Carretéis em uso, custo por grama e estoque de insumos auxiliares.
            </p>
            <Link
              href="/filamentos"
              className="shrink-0 inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-3 py-2 text-xs font-medium text-white hover:bg-[#152842]"
            >
              Abrir <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Box className="h-4 w-4 text-[#FF6B00]" />
              Catálogo Técnico (.gcode.3mf)
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <p className="text-sm text-[#475569]">
              Importe placas do Bambu Studio com extração de peso, tempo e preview.
            </p>
            <Link
              href="/catalogo"
              className="shrink-0 inline-flex items-center gap-1.5 rounded-md bg-[#FF6B00] px-3 py-2 text-xs font-medium text-white hover:bg-[#E05E00]"
            >
              Importar .3mf <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Factory className="h-4 w-4 text-[#FF6B00]" />
              Ordens de Produção
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <p className="text-sm text-[#475569]">
              Registre turnos com baixa automática de filamento e insumos.
            </p>
            <Link
              href="/producao"
              className="shrink-0 inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-3 py-2 text-xs font-medium text-white hover:bg-[#152842]"
            >
              Apontar Turno <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Store className="h-4 w-4 text-[#FF6B00]" />
              Consignação em Lojas
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <p className="text-sm text-[#475569]">
              Saldo por loja, acerto de vendas no balcão, reposição e WhatsApp.
            </p>
            <Link
              href="/consignacao"
              className="shrink-0 inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-3 py-2 text-xs font-medium text-white hover:bg-[#152842]"
            >
              Fazer Acerto <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
