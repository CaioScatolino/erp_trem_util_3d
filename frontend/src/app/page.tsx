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
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { apiRequest } from '@/lib/api';
import { formatCurrencyBRL, formatGrams } from '@/lib/utils';
import { Filament, Product } from '@/types';

export default function DashboardPage() {
  const [filaments, setFilaments] = useState<Filament[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [fData, pData] = await Promise.all([
          apiRequest<Filament[]>('/api/filaments'),
          apiRequest<Product[]>('/api/products'),
        ]);
        if (!active) return;
        setFilaments(fData);
        setProducts(pData);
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

  const activeSpools = filaments.filter((f) => f.status === 'ACTIVE');
  const totalAvailableGrams = activeSpools.reduce(
    (sum, f) => sum + Number(f.currentWeightGrams),
    0
  );
  const totalCentralUnits = products.reduce(
    (sum, p) => sum + Number(p.centralStockQuantity),
    0
  );
  const avgCostPerKg =
    activeSpools.length > 0
      ? (activeSpools.reduce((s, f) => s + Number(f.costPerGram), 0) / activeSpools.length) *
        1000
      : 0;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-md border border-[#E2E8F0] bg-[#0B192C] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="p-5 md:p-6 lg:col-span-7 space-y-2 text-white">
            <div className="flex items-center gap-2">
              <Badge variant="accent">MVP Etapa 1</Badge>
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
                  ? 'API Conectada'
                  : apiOnline === false
                  ? 'API Offline (configure .env)'
                  : 'Conectando...'}
              </Badge>
            </div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight">
              TREM ÚTIL <span className="text-[#FF6B00]">3D</span> — Controle Industrial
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
                {formatGrams(totalAvailableGrams)}
              </p>
              <p className="mt-1 text-xs text-[#475569] tabular-nums">
                {activeSpools.length} carretéis ativos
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
                Custo Médio / kg
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[#0F172A]">
                {formatCurrencyBRL(avgCostPerKg)}
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                Baseado nos carretéis ativos
              </p>
            </div>
            <div className="p-2 rounded-md bg-[#FF6B00] text-white">
              <Layers className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-start justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#475569]">
                SKUs no Catálogo
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[#0F172A]">
                {products.length}
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                Fatiados via .gcode.3mf
              </p>
            </div>
            <div className="p-2 rounded-md bg-[#0B192C] text-white">
              <Box className="h-4 w-4" />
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
                {totalCentralUnits} un
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                Prontas para expedição
              </p>
            </div>
            <div className="p-2 rounded-md bg-[#0B192C] text-white">
              <PackageCheck className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Module Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#FF6B00]" />
              Matéria-Prima (Filamentos)
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <p className="text-sm text-[#475569]">
              Cadastre carretéis, acompanhe peso líquido em gramas e custo unitário por grama.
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
              Faça upload de arquivos fatiados do Bambu Studio para extrair preview, peso e tempo.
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
              <Factory className="h-4 w-4 text-[#475569]" />
              Ordens de Produção (Etapa 2)
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <p className="text-sm text-[#475569]">
              Apontamento de turnos com baixa automática de filamento, insumos e entrada no estoque.
            </p>
            <Link
              href="/producao"
              className="shrink-0 inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              Visualizar <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Store className="h-4 w-4 text-[#475569]" />
              Consignação em Lojas (Etapa 2)
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <p className="text-sm text-[#475569]">
              Saldo por loja parceira, acerto de vendas no balcão, reposição e resumo via WhatsApp.
            </p>
            <Link
              href="/consignacao"
              className="shrink-0 inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              Visualizar <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
