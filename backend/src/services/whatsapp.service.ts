import { env } from '../config/env';
import { SettlementItem } from '../db/schema';

export interface SendSettlementSummaryParams {
  storeName: string;
  contactName: string;
  whatsappNumber: string;
  commissionPercentage: number;
  itemsSold: SettlementItem[];
  itemsRestocked: SettlementItem[];
  totalGrossValue: number;
  storeCommissionValue: number;
  netReceivableValue: number;
}

export class WhatsappService {
  public buildSettlementMessage(params: SendSettlementSummaryParams): string {
    const formatMoney = (val: number) =>
      new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

    const lines: string[] = [
      `*TREM ÚTIL 3D — Acerto de Consignação*`,
      `Loja: *${params.storeName}* (${params.contactName})`,
      '',
    ];

    if (params.itemsSold.length > 0) {
      lines.push('*Itens Vendidos:*');
      for (const item of params.itemsSold) {
        lines.push(
          `• ${item.quantity}x ${item.name} (${item.sku}) — ${formatMoney(item.subtotal)}`
        );
      }
      lines.push('');
    }

    if (params.itemsRestocked.length > 0) {
      lines.push('*Reposição Deixada:*');
      for (const item of params.itemsRestocked) {
        lines.push(`• +${item.quantity}x ${item.name} (${item.sku})`);
      }
      lines.push('');
    }

    lines.push(
      `Total Bruto: ${formatMoney(params.totalGrossValue)}`,
      `Comissão Loja (${params.commissionPercentage.toFixed(0)}%): ${formatMoney(params.storeCommissionValue)}`,
      `*Líquido a Receber: ${formatMoney(params.netReceivableValue)}*`
    );

    return lines.join('\n');
  }

  public async sendSettlementSummary(
    params: SendSettlementSummaryParams
  ): Promise<{ sent: boolean; message: string }> {
    const text = this.buildSettlementMessage(params);

    if (!env.WHATSAPP_API_URL || !env.WHATSAPP_API_KEY) {
      return { sent: false, message: text };
    }

    const cleanPhone = params.whatsappNumber.replace(/\D/g, '');
    if (!cleanPhone) {
      return { sent: false, message: text };
    }

    try {
      const endpoint = env.WHATSAPP_API_URL.replace(/\/$/, '');
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: env.WHATSAPP_API_KEY,
          Authorization: `Bearer ${env.WHATSAPP_API_KEY}`,
        },
        body: JSON.stringify({
          number: cleanPhone,
          text,
        }),
      });

      return { sent: response.ok, message: text };
    } catch {
      return { sent: false, message: text };
    }
  }
}

export const whatsappService = new WhatsappService();
