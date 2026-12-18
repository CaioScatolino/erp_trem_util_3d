import { desc, eq } from 'drizzle-orm';
import { db } from '../../config/database';
import { TrendKeyword, trendKeywords } from '../../db/schema';

export const DEFAULT_3D_SEEDS = [
  'suporte 3d',
  'organizador 3d',
  'vaso 3d',
  'chaveiro 3d',
  'luminaria 3d',
  'fidget 3d',
  'cortador biscoito 3d',
  'boneco articulado 3d',
  'mini jesus 3d',
  'dummy 13',
];

const NON_PRODUCT_PATTERNS: RegExp[] = [
  /\b(bh|belo horizonte|uberlandia|uberaba|sp|sao paulo|rj|rio de janeiro|curitiba|campinas|goiania|fortaleza|recife|salvador|porto alegre|brasilia|floripa|florianopolis|sorocaba|ribeirao preto|joinville|manaus|belem|guarulhos|osasco|santo andre|maringa|londrina)\b/i,
  /\b(curso|cursos|servico|servicos|empresa|empresas|preco|valor|quanto custa|impressora|filamento|como fazer|o que e|gratis|download|site|loja|perto de mim|onde fazer|trabalhe|vaga|emprego|salario|faculdade|pdf|tcc)\b/i,
];

function normalizeSearchTerm(term: string): string {
  return term
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function isNonProductSearchTerm(term: string): boolean {
  const normalized = normalizeSearchTerm(term);
  return NON_PRODUCT_PATTERNS.some((regex) => regex.test(normalized));
}

export interface AutocompleteCollectionSummary {
  seedsProcessed: number;
  termsFound: number;
  newTermsCount: number;
}

export class GoogleAutocompleteService {
  public async fetchSuggestions(seed: string): Promise<string[]> {
    const url = `https://suggestqueries.google.com/complete/search?client=firefox&hl=pt-BR&q=${encodeURIComponent(
      seed
    )}`;

    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; TremUtil3D-Radar/1.0)',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(8000),
      });

      if (!response.ok) {
        return [];
      }

      const payload = (await response.json()) as unknown;
      if (!Array.isArray(payload) || !Array.isArray(payload[1])) {
        return [];
      }

      return payload[1]
        .map((item) => String(item).trim().toLowerCase())
        .filter(
          (term) =>
            term.length >= 3 && term.length <= 220 && !isNonProductSearchTerm(term)
        );
    } catch {
      return [];
    }
  }

  public async collectAll(
    seeds: string[] = DEFAULT_3D_SEEDS
  ): Promise<AutocompleteCollectionSummary> {
    const now = new Date();
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const seenTerms = new Set<string>();
    let newTermsCount = 0;

    for (const seed of seeds) {
      const suggestions = await this.fetchSuggestions(seed);

      for (const term of suggestions) {
        if (seenTerms.has(term) || isNonProductSearchTerm(term)) continue;
        seenTerms.add(term);

        const [existing] = await db
          .select()
          .from(trendKeywords)
          .where(eq(trendKeywords.term, term))
          .limit(1);

        if (!existing) {
          await db.insert(trendKeywords).values({
            term,
            seed,
            source: 'GOOGLE_AUTOCOMPLETE',
            isNew: true,
            active: true,
            firstSeenAt: now,
            lastSeenAt: now,
          });
          newTermsCount += 1;
        } else {
          const isStillNew = existing.firstSeenAt >= twentyFourHoursAgo;
          await db
            .update(trendKeywords)
            .set({
              lastSeenAt: now,
              isNew: isStillNew,
            })
            .where(eq(trendKeywords.id, existing.id));
        }
      }
    }

    return {
      seedsProcessed: seeds.length,
      termsFound: seenTerms.size,
      newTermsCount,
    };
  }

  public async listRising(): Promise<TrendKeyword[]> {
    const rows = await db
      .select()
      .from(trendKeywords)
      .where(eq(trendKeywords.active, true))
      .orderBy(desc(trendKeywords.isNew), desc(trendKeywords.lastSeenAt))
      .limit(160);

    return rows.filter((row) => !isNonProductSearchTerm(row.term)).slice(0, 120);
  }
}

export const googleAutocompleteService = new GoogleAutocompleteService();
