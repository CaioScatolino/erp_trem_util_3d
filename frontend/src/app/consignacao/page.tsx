import React from 'react';
import { Store } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function ConsignacaoPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#0F172A]">
            Consignação em Lojas Parceiras
          </h1>
          <p className="text-sm text-[#475569]">
            Controle de saldo em loja, acerto financeiro no balcão, reposição e envio por WhatsApp.
          </p>
        </div>
        <Badge variant="accent">Etapa 2</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Store className="h-4 w-4 text-[#FF6B00]" />
            Lojas & Acertos de Consignação
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-[#475569] space-y-2">
          <p>
            Os schemas <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">partner_stores</code>, <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">consignment_inventories</code> e <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">consignment_settlements</code> já estão prontos no backend.
          </p>
          <p>
            Na Etapa 2, será implementado o fluxo mobile-first de conferência no balcão, cálculo de comissão e disparo de comprovante via WhatsApp API.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
