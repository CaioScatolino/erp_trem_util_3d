import assert from 'node:assert/strict';
import test from 'node:test';
import { isNonProductSearchTerm } from '../src/services/trends/googleAutocomplete.service';
import { CuratedRankingService } from '../src/services/trends/curatedRanking.service';
import {
  isNon3DListing,
  OpportunityScoreService,
} from '../src/services/trends/opportunityScore.service';
import {
  calculateMlTieredFee,
  calculateShopeeTieredFee,
  detectKitQuantity,
  detectMarketplaceFromUrl,
  ProductAnalyzerService,
} from '../src/services/trends/productAnalyzer.service';
import { parseJsonArray } from '../src/utils/json';

test('OpportunityScoreService detects IP risk and penalizes score', () => {
  const service = new OpportunityScoreService();

  const safeResult = service.evaluateOpportunity({
    term: 'organizador de cabos mesa',
    previousTotalSales: 1000,
    listings: [
      {
        title: 'Organizador de Cabos Mesa Escritório 3D',
        price: 39.9,
        salesCount: 650,
        url: null,
        marketplace: 'SHOPEE',
      },
      {
        title: 'Organizador Fios Mesa',
        price: 34.9,
        salesCount: 520,
        url: null,
        marketplace: 'MERCADO_LIVRE',
      },
    ],
  });

  assert.equal(safeResult.ipRisk, false);
  assert.equal(safeResult.strongListingsCount, 0);
  assert.equal(safeResult.salesDelta24h, 170);
  assert.equal(safeResult.typicalPrice, 37.4);
  assert.ok(safeResult.opportunityScore >= 70);

  const ipResult = service.evaluateOpportunity({
    term: 'chaveiro pokemon pikachu 3d',
    previousTotalSales: 1000,
    listings: [
      {
        title: 'Chaveiro Pokemon Pikachu Impressão 3D',
        price: 19.9,
        salesCount: 1500,
        url: null,
        marketplace: 'SHOPEE',
      },
    ],
  });

  assert.equal(ipResult.ipRisk, true);
  assert.ok(ipResult.ipRiskTerms.includes('pokemon'));
  assert.ok(ipResult.ipRiskTerms.includes('pikachu'));
  assert.ok(ipResult.opportunityScore <= 40);
});

test('ProductAnalyzerService parses Portuguese marketplace pasted text and detects URL marketplace', () => {
  const analyzer = new ProductAnalyzerService();

  assert.equal(
    detectMarketplaceFromUrl('https://shopee.com.br/Suporte-Fone-i.123.456'),
    'SHOPEE'
  );
  assert.equal(
    detectMarketplaceFromUrl('https://produto.mercadolivre.com.br/MLB-123456-suporte'),
    'MERCADO_LIVRE'
  );

  const parsed = analyzer.parsePastedListingText(
    `Suporte Articulado Controle PS5 e Xbox Mesa\n4,9\n(318 avaliações)\n1,2 mil vendidos\nR$ 49,90`
  );

  assert.equal(parsed.title, 'Suporte Articulado Controle PS5 e Xbox Mesa');
  assert.equal(parsed.price, 49.9);
  assert.equal(parsed.sales, 1200);
  assert.equal(parsed.reviews, 318);
  assert.equal(parsed.rating, 4.9);
});

test('Filters reject non-product city/service terms and non-3D materials (NAO3D)', () => {
  assert.equal(isNonProductSearchTerm('impressão 3d bh'), true);
  assert.equal(isNonProductSearchTerm('impressão 3d uberlandia'), true);
  assert.equal(isNonProductSearchTerm('curso de impressão 3d'), true);
  assert.equal(isNonProductSearchTerm('organizador de cabos 3d'), false);
  assert.equal(isNonProductSearchTerm('mini jesus sentado'), false);

  assert.equal(isNon3DListing('Topo de bolo 3D em papel fotográfico'), true);
  assert.equal(isNon3DListing('Letreiro 3D em acrílico espelhado'), true);
  assert.equal(isNon3DListing('Organizador de Cabos Impressão 3D PETG'), false);
});

test('Tiered Shopee/ML fee brackets and kit quantity detection', () => {
  assert.deepEqual(calculateShopeeTieredFee(45, false).pct, 20);
  assert.equal(calculateShopeeTieredFee(45, false).fixedFee, 4);
  assert.equal(calculateShopeeTieredFee(45, true).fixedFee, 7);
  assert.equal(calculateShopeeTieredFee(90, false).pct, 14);
  assert.equal(calculateShopeeTieredFee(90, false).fixedFee, 16);
  assert.equal(calculateShopeeTieredFee(150, false).fixedFee, 20);
  assert.equal(calculateShopeeTieredFee(250, false).fixedFee, 26);

  assert.equal(calculateMlTieredFee(39.9).pct, 12);
  assert.equal(calculateMlTieredFee(39.9).fixedFee, 6.5);
  assert.equal(calculateMlTieredFee(89.9).fixedFee, 0);

  assert.equal(detectKitQuantity('Kit 10 chaveiros articulados 3D 5cm'), 10);
  assert.equal(detectKitQuantity('Conjunto c/ 4 organizadores de cabos'), 4);
  assert.equal(detectKitQuantity('Suporte controle PS5 mesa'), 1);
});

test('parseJsonArray handles MariaDB JSON strings and CuratedRankingService returns 50 items', () => {
  assert.deepEqual(parseJsonArray<string>('["pokemon","pikachu"]'), ['pokemon', 'pikachu']);
  assert.deepEqual(parseJsonArray<string>(['marvel']), ['marvel']);
  assert.deepEqual(parseJsonArray<string>(null), []);
  assert.deepEqual(parseJsonArray<string>('invalid-json'), []);

  const ranking = new CuratedRankingService();
  const all = ranking.list();
  assert.equal(all.length, 50);
  assert.equal(ranking.list('utilitario').length, 10);
  assert.equal(ranking.list('brinquedo').length, 10);
  assert.equal(ranking.list('religioso').length, 10);
  assert.equal(ranking.list('decoracao').length, 10);
  assert.equal(ranking.list('sazonal').length, 10);
  assert.equal('licenseWarning' in all[0], false);
  assert.ok(all[0].whyRecommended.length > 10);
});
