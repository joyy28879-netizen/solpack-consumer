/**
 * Curated Solana Theme Baskets + Live CoinGecko Performance & Budget Splitter
 * Zero external dependencies.
 */

import { TOKEN_BY_SYMBOL, round2 } from './coingecko.mjs';
import { computeFdvMultiple } from './solana.mjs';

export const BASKET_DEFINITIONS = [
  {
    slug: 'solana-core-defi',
    name: 'Solana Core DeFi',
    tagline: 'Blue-chip Solana routing, liquidity, lending, and perpetuals.',
    description:
      'Balanced core sleeve anchored by native SOL plus Solana’s highest-volume fee-generating DeFi protocols: Jupiter, Raydium, Kamino, and Drift.',
    riskTier: 'Moderate',
    riskScore: 48,
    accent: '#14F195',
    gradient: ['#0F2928', '#14F195'],
    rebalanceCadence: 'Monthly',
    weights: [
      { symbol: 'SOL', weightPct: 35 },
      { symbol: 'JUP', weightPct: 25 },
      { symbol: 'RAY', weightPct: 15 },
      { symbol: 'KMNO', weightPct: 15 },
      { symbol: 'DRIFT', weightPct: 10 }
    ]
  },
  {
    slug: 'solana-depin-compute',
    name: 'Solana DePIN & Compute',
    tagline: 'Decentralized GPU rendering, wireless networks, and AI compute.',
    description:
      'Real-world physical infrastructure networks settled on Solana — combining GPU compute leaders Render and io.net with Helium wireless and core SOL.',
    riskTier: 'Growth',
    riskScore: 62,
    accent: '#6366F1',
    gradient: ['#1B1E3D', '#6366F1'],
    rebalanceCadence: 'Monthly',
    weights: [
      { symbol: 'RENDER', weightPct: 30 },
      { symbol: 'SOL', weightPct: 25 },
      { symbol: 'HNT', weightPct: 25 },
      { symbol: 'IO', weightPct: 20 }
    ]
  },
  {
    slug: 'solana-liquid-staking',
    name: 'Solana Liquid Staking',
    tagline: 'MEV-boosted staking yield across top Solana LST protocols.',
    description:
      'Lower-volatility SOL yield basket diversifying validator and smart-contract exposure across JitoSOL, Marinade mSOL, Binance BNSOL, and JTO governance.',
    riskTier: 'Defensive',
    riskScore: 28,
    accent: '#2DD4BF',
    gradient: ['#102B2E', '#2DD4BF'],
    rebalanceCadence: 'Quarterly',
    weights: [
      { symbol: 'JITOSOL', weightPct: 40 },
      { symbol: 'MSOL', weightPct: 30 },
      { symbol: 'BNSOL', weightPct: 20 },
      { symbol: 'JTO', weightPct: 10 }
    ]
  },
  {
    slug: 'long-tail-high-velocity',
    name: 'Long-Tail High-Velocity',
    tagline: 'High-beta Solana culture, oracle, and long-tail liquidity movers.',
    description:
      'Curated satellite sleeve capturing Solana’s most liquid long-tail community tokens paired with Pyth oracle and Orca DEX liquidity exposure.',
    riskTier: 'High-Beta',
    riskScore: 84,
    accent: '#FB923C',
    gradient: ['#341E12', '#FB923C'],
    rebalanceCadence: 'Bi-Weekly',
    weights: [
      { symbol: 'BONK', weightPct: 25 },
      { symbol: 'WIF', weightPct: 25 },
      { symbol: 'POPCAT', weightPct: 20 },
      { symbol: 'PYTH', weightPct: 15 },
      { symbol: 'ORCA', weightPct: 15 }
    ]
  }
];

export const BASKET_BY_SLUG = new Map(BASKET_DEFINITIONS.map((b) => [b.slug, b]));

/**
 * Computes live CoinGecko-weighted basket stats & normalized 7d index sparkline.
 */
export function buildEnrichedBasket(definition, marketTokens) {
  const tokenMap = new Map((marketTokens || []).map((t) => [t.symbol.toUpperCase(), t]));
  const totalWeight = definition.weights.reduce((s, w) => s + w.weightPct, 0);

  let weightedChange24h = 0;
  let weightedChange7d = 0;
  let weightedFdvMultiple = 0;
  let sparkLen = 12;

  const constituents = definition.weights.map((entry) => {
    const token =
      tokenMap.get(entry.symbol.toUpperCase()) || TOKEN_BY_SYMBOL.get(entry.symbol.toUpperCase());
    const weightFrac = entry.weightPct / totalWeight;
    const priceUsd = Number(token?.priceUsd ?? 1);
    const change24h = round2(Number(token?.change24h ?? 0));
    const change7d = round2(Number(token?.change7d ?? 0));
    const fdvMultiple = computeFdvMultiple(token?.marketCap, token?.fdv);
    const sparkline = Array.isArray(token?.sparkline7d) && token.sparkline7d.length >= 4
      ? token.sparkline7d
      : [priceUsd, priceUsd];
    sparkLen = Math.min(sparkLen, sparkline.length);

    weightedChange24h += weightFrac * change24h;
    weightedChange7d += weightFrac * change7d;
    weightedFdvMultiple += weightFrac * fdvMultiple;

    return {
      symbol: token?.symbol || entry.symbol,
      name: token?.name || entry.symbol,
      mint: token?.mint || '',
      category: token?.category || 'defi',
      color: token?.color || definition.accent,
      weightPct: entry.weightPct,
      priceUsd,
      change24h,
      change7d,
      marketCap: Number(token?.marketCap ?? 0),
      fdv: Number(token?.fdv ?? 0),
      fdvMultiple,
      sparkline
    };
  });

  // Normalized 7d index series starting at 100.0
  const pointsCount = Math.max(8, sparkLen);
  const compositeSparkline = [];
  for (let i = 0; i < pointsCount; i++) {
    let idxValue = 0;
    for (const c of constituents) {
      const series = c.sparkline;
      const base = series[0] || 1;
      const pos = Math.min(
        series.length - 1,
        Math.round((i / (pointsCount - 1)) * (series.length - 1))
      );
      const normalized = (series[pos] / base) * 100;
      idxValue += (c.weightPct / totalWeight) * normalized;
    }
    compositeSparkline.push(round2(idxValue));
  }

  return {
    slug: definition.slug,
    name: definition.name,
    tagline: definition.tagline,
    description: definition.description,
    riskTier: definition.riskTier,
    riskScore: definition.riskScore,
    accent: definition.accent,
    gradient: definition.gradient,
    rebalanceCadence: definition.rebalanceCadence,
    totalWeightPct: totalWeight,
    weightedChange24h: round2(weightedChange24h),
    weightedChange7d: round2(weightedChange7d),
    weightedFdvMultiple: round2(weightedFdvMultiple),
    compositeSparkline,
    constituents: constituents.map(({ sparkline, ...rest }) => rest)
  };
}

export function getAllEnrichedBaskets(marketTokens) {
  return BASKET_DEFINITIONS.map((def) => buildEnrichedBasket(def, marketTokens));
}

/**
 * Interactive Budget Splitter ($50 to $5,000 in USDC or SOL equivalent).
 */
export function simulateBasketAllocation(slug, amount, currency = 'USDC', marketTokens = []) {
  const def = BASKET_BY_SLUG.get(slug);
  if (!def) {
    throw new Error(`Unknown basket slug: ${slug}`);
  }
  const basket = buildEnrichedBasket(def, marketTokens);
  const solToken =
    (marketTokens || []).find((t) => t.symbol === 'SOL') || TOKEN_BY_SYMBOL.get('SOL');
  const solPriceUsd = Number(solToken?.priceUsd || 184.6);

  const normalizedCurrency = String(currency || 'USDC').toUpperCase() === 'SOL' ? 'SOL' : 'USDC';
  const rawInput = Number(amount);
  if (!Number.isFinite(rawInput) || rawInput <= 0) {
    throw new Error('Allocation amount must be a positive number');
  }

  let budgetUsd;
  let inputSol;
  if (normalizedCurrency === 'SOL') {
    inputSol = round4(Math.min(Math.max(rawInput, 0.05), 500));
    budgetUsd = round2(inputSol * solPriceUsd);
  } else {
    budgetUsd = round2(Math.min(Math.max(rawInput, 50), 5000));
    inputSol = round4(budgetUsd / solPriceUsd);
  }

  const legs = basket.constituents.map((c) => {
    const legUsd = round2((budgetUsd * c.weightPct) / 100);
    const estimatedTokens = c.priceUsd > 0 ? legUsd / c.priceUsd : 0;
    return {
      symbol: c.symbol,
      name: c.name,
      mint: c.mint,
      color: c.color,
      weightPct: c.weightPct,
      priceUsd: c.priceUsd,
      change24h: c.change24h,
      fdvMultiple: c.fdvMultiple,
      allocationUsd: legUsd,
      allocationSol: round4(legUsd / solPriceUsd),
      estimatedTokens: formatTokenQty(estimatedTokens)
    };
  });

  const projected7dDeltaUsd = round2(budgetUsd * (basket.weightedChange7d / 100));

  return {
    basketSlug: basket.slug,
    basketName: basket.name,
    currency: normalizedCurrency,
    budgetUsd,
    budgetSol: inputSol,
    solPriceUsd,
    weightedChange24h: basket.weightedChange24h,
    weightedChange7d: basket.weightedChange7d,
    weightedFdvMultiple: basket.weightedFdvMultiple,
    projected7dDeltaUsd,
    legs
  };
}

function round4(n) {
  return Math.round((Number(n) + Number.EPSILON) * 10_000) / 10_000;
}

function formatTokenQty(qty) {
  if (qty >= 1000) return Math.round(qty);
  if (qty >= 1) return Math.round(qty * 1000) / 1000;
  return Math.round(qty * 1_000_000) / 1_000_000;
}
