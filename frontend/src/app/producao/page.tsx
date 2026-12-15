import React from 'react';
import { Factory } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function ProducaoPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#0F172A]">
            Ordens de Produção
          </h1>
          <p className="text-sm text-[#475569]">
            Apontamento por turno (Manhã / Tarde / Noite) com baixa transacional de estoque.
          </p>
        </div>
        <Badge variant="accent">Etapa 2</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Factory className="h-4 w-4 text-[#FF6B00]" />
            Módulo de Produção em Turnos
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-[#475569] space-y-2">
          <p>
            O schema <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">production_orders</code> já está estruturado e migrado no banco MySQL.
          </p>
          <p>
            Na Etapa 2, este módulo debitará automaticamente o peso do carretel em <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">filaments</code>, os insumos vinculados em <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">supplies</code> e incrementará <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">products.centralStockQuantity</code> dentro de uma única transação Drizzle.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
