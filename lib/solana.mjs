/**
 * Solana RPC Client, Base58 Codec, Sample Wallets, and Portfolio Health X-Ray Engine
 * Zero external dependencies — pure Node.js 22 ES2022.
 */

import { TOKEN_BY_MINT, TOKEN_BY_SYMBOL, round2 } from './coingecko.mjs';

export const SPL_TOKEN_PROGRAM_ID = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
export const SOL_NATIVE_MINT = 'So11111111111111111111111111111111111111112';
export const LAMPORTS_PER_SOL = 1_000_000_000;

const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const BASE58_MAP = new Map([...BASE58_ALPHABET].map((ch, idx) => [ch, idx]));

export function decodeBase58(input) {
  if (typeof input !== 'string' || input.length === 0) {
    throw new Error('Invalid base58 input');
  }
  const bytes = [0];
  for (let i = 0; i < input.length; i++) {
    const val = BASE58_MAP.get(input[i]);
    if (val === undefined) {
      throw new Error(`Invalid base58 character: ${input[i]}`);
    }
    let carry = val;
    for (let j = 0; j < bytes.length; j++) {
      carry += bytes[j] * 58;
      bytes[j] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  let leadingZeros = 0;
  while (leadingZeros < input.length && input[leadingZeros] === '1') {
    leadingZeros++;
  }
  const decoded = new Uint8Array(leadingZeros + bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    decoded[leadingZeros + i] = bytes[bytes.length - 1 - i];
  }
  return decoded;
}

export function encodeBase58(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  if (bytes.length === 0) return '';
  let leadingZeros = 0;
  while (leadingZeros < bytes.length && bytes[leadingZeros] === 0) {
    leadingZeros++;
  }
  const digits = [0];
  for (let i = leadingZeros; i < bytes.length; i++) {
    let carry = bytes[i];
    for (let j = 0; j < digits.length; j++) {
      carry += digits[j] << 8;
      digits[j] = carry % 58;
      carry = Math.floor(carry / 58);
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = Math.floor(carry / 58);
    }
  }
  let out = '1'.repeat(leadingZeros);
  for (let i = digits.length - 1; i >= 0; i--) {
    out += BASE58_ALPHABET[digits[i]];
  }
  return out;
}

export function isValidSolanaAddress(address) {
  if (typeof address !== 'string') return false;
  const trimmed = address.trim();
  if (trimmed.length < 32 || trimmed.length > 44) return false;
  try {
    const decoded = decodeBase58(trimmed);
    return decoded.length === 32;
  } catch {
    return false;
  }
}

/**
 * Curated 1-click sample Solana wallets for instant consumer X-Ray exploration
 */
export const SAMPLE_WALLETS = {
  'sample-balanced': {
    id: 'sample-balanced',
    label: 'Balanced DeFi Power User',
    shortLabel: 'Balanced DeFi',
    address: '9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin',
    persona: 'Diversified SOL + LST + DeFi + DePIN allocation with a USDC dry-powder buffer.',
    holdings: [
      { symbol: 'SOL', mint: SOL_NATIVE_MINT, amount: 18.5 },
      { symbol: 'JITOSOL', mint: TOKEN_BY_SYMBOL.get('JITOSOL').mint, amount: 11.2 },
      { symbol: 'USDC', mint: TOKEN_BY_SYMBOL.get('USDC').mint, amount: 2250 },
      { symbol: 'JUP', mint: TOKEN_BY_SYMBOL.get('JUP').mint, amount: 1850 },
      { symbol: 'RAY', mint: TOKEN_BY_SYMBOL.get('RAY').mint, amount: 260 },
      { symbol: 'RENDER', mint: TOKEN_BY_SYMBOL.get('RENDER').mint, amount: 170 },
      { symbol: 'HNT', mint: TOKEN_BY_SYMBOL.get('HNT').mint, amount: 140 },
      { symbol: 'BONK', mint: TOKEN_BY_SYMBOL.get('BONK').mint, amount: 18_000_000 }
    ]
  },
  'sample-longtail': {
    id: 'sample-longtail',
    label: 'Long-Tail Meme & DePIN Explorer',
    shortLabel: 'Long-Tail Degen',
    address: '5Q544fKrFoe6tsEbD7S8EmxGTJYAKtTVhAW5Q5pge4j1',
    persona: 'High-beta long-tail memes and high-FDV ecosystem tokens with minimal stablecoin buffer.',
    holdings: [
      { symbol: 'SOL', mint: SOL_NATIVE_MINT, amount: 4.2 },
      { symbol: 'BONK', mint: TOKEN_BY_SYMBOL.get('BONK').mint, amount: 92_000_000 },
      { symbol: 'WIF', mint: TOKEN_BY_SYMBOL.get('WIF').mint, amount: 1050 },
      { symbol: 'POPCAT', mint: TOKEN_BY_SYMBOL.get('POPCAT').mint, amount: 1600 },
      { symbol: 'IO', mint: TOKEN_BY_SYMBOL.get('IO').mint, amount: 640 },
      { symbol: 'KMNO', mint: TOKEN_BY_SYMBOL.get('KMNO').mint, amount: 11_500 },
      { symbol: 'TNSR', mint: TOKEN_BY_SYMBOL.get('TNSR').mint, amount: 1900 },
      { symbol: 'USDC', mint: TOKEN_BY_SYMBOL.get('USDC').mint, amount: 180 }
    ]
  },
  'sample-maxi': {
    id: 'sample-maxi',
    label: 'Concentrated SOL Staker',
    shortLabel: 'SOL Maxi',
    address: 'GThUX1Atko4tqhN2NaiTazWSeFWMuiUvfFnyJyUghFMJ',
    persona: 'Heavy single-asset SOL exposure with minor liquid staking and no DeFi/DePIN hedge.',
    holdings: [
      { symbol: 'SOL', mint: SOL_NATIVE_MINT, amount: 48.0 },
      { symbol: 'MSOL', mint: TOKEN_BY_SYMBOL.get('MSOL').mint, amount: 6.5 },
      { symbol: 'USDC', mint: TOKEN_BY_SYMBOL.get('USDC').mint, amount: 220 }
    ]
  }
};

export class SolanaRpcClient {
  constructor(options = {}) {
    this.rpcUrl = options.rpcUrl || process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch;
    this.timeoutMs = options.timeoutMs ?? 6000;
  }

  async rpcCall(method, params = []) {
    if (typeof this.fetchImpl !== 'function') {
      throw new Error('fetch is unavailable for Solana RPC');
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await this.fetchImpl(this.rpcUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method,
          params
        }),
        signal: controller.signal
      });
      if (!res.ok) {
        throw new Error(`Solana RPC HTTP ${res.status}`);
      }
      const json = await res.json();
      if (json.error) {
        throw new Error(json.error.message || 'Solana RPC returned error');
      }
      return json.result;
    } finally {
      clearTimeout(timer);
    }
  }

  async getBalance(address) {
    const result = await this.rpcCall('getBalance', [address, { commitment: 'confirmed' }]);
    const lamports = Number(result?.value ?? 0);
    return lamports / LAMPORTS_PER_SOL;
  }

  async getTokenAccountsByOwner(address) {
    const result = await this.rpcCall('getTokenAccountsByOwner', [
      address,
      { programId: SPL_TOKEN_PROGRAM_ID },
      { encoding: 'jsonParsed', commitment: 'confirmed' }
    ]);
    const list = Array.isArray(result?.value) ? result.value : [];
    const byMint = new Map();

    for (const item of list) {
      const info = item?.account?.data?.parsed?.info;
      const mint = info?.mint;
      const uiAmount = Number(info?.tokenAmount?.uiAmount ?? 0);
      if (!mint || !Number.isFinite(uiAmount) || uiAmount <= 0) continue;
      byMint.set(mint, (byMint.get(mint) || 0) + uiAmount);
    }

    return [...byMint.entries()].map(([mint, amount]) => ({ mint, amount }));
  }

  async getLatestBlockhash() {
    const result = await this.rpcCall('getLatestBlockhash', [{ commitment: 'finalized' }]);
    const blockhash = result?.value?.blockhash;
    if (!blockhash || !isValidSolanaAddress(blockhash)) {
      throw new Error('Invalid blockhash returned by Solana RPC');
    }
    return {
      blockhash,
      lastValidBlockHeight: result?.value?.lastValidBlockHeight ?? null,
      live: true
    };
  }

  async fetchWalletHoldings(address) {
    const [solAmount, tokenAccounts] = await Promise.all([
      this.getBalance(address),
      this.getTokenAccountsByOwner(address)
    ]);

    const holdings = [];
    if (solAmount > 0) {
      holdings.push({
        symbol: 'SOL',
        mint: SOL_NATIVE_MINT,
        amount: solAmount
      });
    }
    for (const acc of tokenAccounts) {
      const known = TOKEN_BY_MINT.get(acc.mint);
      holdings.push({
        symbol: known ? known.symbol : `${acc.mint.slice(0, 4)}…${acc.mint.slice(-3)}`,
        mint: acc.mint,
        amount: acc.amount
      });
    }
    return holdings;
  }
}

/**
 * Computes FDV/MCap dilution multiple for a token.
 */
export function computeFdvMultiple(marketCap, fdv) {
  const mc = Number(marketCap || 0);
  const f = Number(fdv || 0);
  if (mc <= 0 || f <= 0) return 1.0;
  return round2(Math.max(1.0, f / mc));
}

/**
 * Core Consumer Portfolio X-Ray Engine
 */
export function analyzePortfolio(rawHoldings, marketTokens, meta = {}) {
  const tokenByMint = new Map();
  const tokenBySymbol = new Map();
  for (const t of marketTokens || []) {
    if (t.mint) tokenByMint.set(t.mint, t);
    if (t.symbol) tokenBySymbol.set(t.symbol.toUpperCase(), t);
  }

  const solToken = tokenBySymbol.get('SOL') || TOKEN_BY_SYMBOL.get('SOL');
  const solPrice = Number(solToken?.priceUsd || 184.6);

  const enriched = [];
  for (const item of rawHoldings || []) {
    const amount = Number(item.amount || 0);
    if (!Number.isFinite(amount) || amount <= 0) continue;

    const match =
      (item.mint && tokenByMint.get(item.mint)) ||
      (item.symbol && tokenBySymbol.get(String(item.symbol).toUpperCase())) ||
      (item.mint && TOKEN_BY_MINT.get(item.mint)) ||
      null;

    const priceUsd = Number(item.priceUsd ?? match?.priceUsd ?? 0);
    const usdValue = amount * priceUsd;
    const marketCap = Number(match?.marketCap ?? 0);
    const fdv = Number(match?.fdv ?? marketCap);
    const fdvMultiple = match?.category === 'stable' ? 1.0 : computeFdvMultiple(marketCap, fdv);
    const category = match?.category || 'long-tail';
    const change24h = round2(Number(item.change24h ?? match?.change24h ?? 0));
    const change7d = round2(Number(match?.change7d ?? 0));

    enriched.push({
      symbol: match?.symbol || item.symbol || 'SPL',
      name: match?.name || `SPL Token (${(item.mint || '').slice(0, 6)}…)`,
      mint: item.mint || match?.mint || '',
      category,
      color: match?.color || '#64748B',
      amount: round6(amount),
      priceUsd,
      usdValue: round2(usdValue),
      change24h,
      change7d,
      marketCap,
      fdv,
      fdvMultiple,
      priced: priceUsd > 0
    });
  }

  const totalUsd = round2(enriched.reduce((acc, h) => acc + h.usdValue, 0));
  const totalSolEquivalent = solPrice > 0 ? round2(totalUsd / solPrice) : 0;

  // Sort by USD descending and assign weights
  enriched.sort((a, b) => b.usdValue - a.usdValue);
  for (const h of enriched) {
    h.weightPct = totalUsd > 0 ? round2((h.usdValue / totalUsd) * 100) : 0;
    h.riskTag = classifyHoldingRisk(h);
  }

  // Category aggregation
  const catTotals = {
    core: 0,
    lst: 0,
    defi: 0,
    depin: 0,
    'long-tail': 0,
    stable: 0
  };
  for (const h of enriched) {
    const key = catTotals[h.category] !== undefined ? h.category : 'long-tail';
    catTotals[key] += h.usdValue;
  }

  const categoryBreakdown = Object.entries(catTotals)
    .map(([category, usd]) => ({
      category,
      label: formatCategoryLabel(category),
      usd: round2(usd),
      pct: totalUsd > 0 ? round2((usd / totalUsd) * 100) : 0
    }))
    .filter((c) => c.usd > 0)
    .sort((a, b) => b.usd - a.usd);

  // 1. Diversification Score (0-100)
  // HHI ranges from 1/N (well spread) to 1.0 (single asset)
  const pricedHoldings = enriched.filter((h) => h.usdValue > 0);
  const hhi =
    totalUsd > 0
      ? pricedHoldings.reduce((sum, h) => {
          const w = h.usdValue / totalUsd;
          return sum + w * w;
        }, 0)
      : 1;

  const effectiveAssets = hhi > 0 ? 1 / hhi : 0;
  const top1Pct = pricedHoldings[0]?.weightPct ?? 0;
  const stablePct = totalUsd > 0 ? round2((catTotals.stable / totalUsd) * 100) : 0;
  const activeCategories = categoryBreakdown.filter((c) => c.pct >= 5).length;

  let diversificationScore = 0;
  if (totalUsd > 0) {
    const hhiComponent = Math.min(55, (effectiveAssets / 6.5) * 55);
    const categoryComponent = Math.min(25, (activeCategories / 4) * 25);
    const cushionComponent =
      stablePct >= 10 && stablePct <= 35
        ? 15
        : stablePct > 0
          ? Math.max(5, 15 - Math.abs(stablePct - 20) * 0.25)
          : 0;
    const concentrationPenalty = top1Pct > 45 ? Math.min(28, (top1Pct - 45) * 0.65) : 0;
    const baseBonus = pricedHoldings.length >= 4 ? 5 : 0;

    diversificationScore = Math.round(
      clamp(hhiComponent + categoryComponent + cushionComponent + baseBonus - concentrationPenalty, 8, 98)
    );
  }

  // 2. Long-Tail Volatility Exposure (0-100)
  const longTailPct = totalUsd > 0 ? round2((catTotals['long-tail'] / totalUsd) * 100) : 0;
  const weightedAbs24h =
    totalUsd > 0
      ? pricedHoldings.reduce((acc, h) => acc + (h.usdValue / totalUsd) * Math.abs(h.change24h), 0)
      : 0;
  const weightedAbs7d =
    totalUsd > 0
      ? pricedHoldings.reduce((acc, h) => acc + (h.usdValue / totalUsd) * Math.abs(h.change7d), 0)
      : 0;

  const longTailVolatilityScore =
    totalUsd > 0
      ? Math.round(clamp(longTailPct * 0.68 + weightedAbs24h * 3.1 + weightedAbs7d * 1.15, 5, 99))
      : 0;
  const volatilityTier =
    longTailVolatilityScore >= 65
      ? 'High'
      : longTailVolatilityScore >= 38
        ? 'Moderate'
        : 'Calm';

  // 3. FDV / MCap Dilution Risk
  const nonStableHoldings = pricedHoldings.filter((h) => h.category !== 'stable');
  const nonStableUsd = nonStableHoldings.reduce((acc, h) => acc + h.usdValue, 0);
  const weightedFdvMultiple =
    nonStableUsd > 0
      ? round2(
          nonStableHoldings.reduce((acc, h) => acc + (h.usdValue / nonStableUsd) * h.fdvMultiple, 0)
        )
      : 1.0;

  const highDilutionHoldings = nonStableHoldings
    .filter((h) => h.fdvMultiple >= 2.5 && h.weightPct >= 3)
    .map((h) => ({
      symbol: h.symbol,
      fdvMultiple: h.fdvMultiple,
      weightPct: h.weightPct
    }));

  const dilutionTier =
    weightedFdvMultiple >= 3.2
      ? 'High'
      : weightedFdvMultiple >= 2.0
        ? 'Elevated'
        : weightedFdvMultiple >= 1.35
          ? 'Moderate'
          : 'Low';

  // Portfolio weighted 24h & 7d performance
  const portfolioChange24h =
    totalUsd > 0
      ? round2(pricedHoldings.reduce((acc, h) => acc + (h.usdValue / totalUsd) * h.change24h, 0))
      : 0;
  const portfolioChange7d =
    totalUsd > 0
      ? round2(pricedHoldings.reduce((acc, h) => acc + (h.usdValue / totalUsd) * h.change7d, 0))
      : 0;

  // Overall Health Grade
  const riskPenalty =
    (longTailVolatilityScore > 65 ? 12 : 0) + (weightedFdvMultiple > 3.0 ? 10 : 0);
  const compositeHealth = clamp(diversificationScore - riskPenalty + (totalUsd > 0 ? 5 : 0), 0, 100);
  const { grade: healthGrade, label: healthLabel } = scoreToGrade(compositeHealth, totalUsd);

  // Plain-English Consumer Recommendations
  const recommendations = buildConsumerRecommendations({
    totalUsd,
    topHolding: pricedHoldings[0] || null,
    top1Pct,
    stablePct,
    longTailPct,
    depinPct: totalUsd > 0 ? round2((catTotals.depin / totalUsd) * 100) : 0,
    lstPct: totalUsd > 0 ? round2((catTotals.lst / totalUsd) * 100) : 0,
    weightedFdvMultiple,
    highDilutionHoldings,
    diversificationScore
  });

  return {
    wallet: {
      address: meta.address || '',
      label: meta.label || 'Custom Solana Wallet',
      persona: meta.persona || null,
      source: meta.source || 'sample',
      rpcNotice: meta.rpcNotice || null
    },
    summary: {
      totalUsd,
      totalSolEquivalent,
      solPriceUsd: solPrice,
      holdingCount: enriched.length,
      portfolioChange24h,
      portfolioChange7d,
      diversificationScore,
      effectiveAssets: round2(effectiveAssets),
      top1Symbol: pricedHoldings[0]?.symbol || null,
      top1Pct,
      stablePct,
      longTailPct,
      longTailVolatilityScore,
      volatilityTier,
      weightedFdvMultiple,
      dilutionTier,
      highDilutionHoldings,
      healthGrade,
      healthLabel
    },
    categoryBreakdown,
    holdings: enriched,
    recommendations
  };
}

function classifyHoldingRisk(h) {
  if (h.category === 'stable') return { label: 'Stable', tone: 'neutral' };
  if (h.fdvMultiple >= 3.5) return { label: `High Unlock (${h.fdvMultiple}x FDV)`, tone: 'danger' };
  if (h.category === 'long-tail') return { label: 'Long-Tail High Beta', tone: 'warn' };
  if (h.fdvMultiple >= 2.2) return { label: `Unlock Watch (${h.fdvMultiple}x FDV)`, tone: 'warn' };
  if (h.category === 'lst') return { label: 'Yield-Bearing LST', tone: 'good' };
  if (h.category === 'depin') return { label: 'DePIN Growth', tone: 'info' };
  return { label: 'Core Ecosystem', tone: 'good' };
}

function formatCategoryLabel(cat) {
  switch (cat) {
    case 'core':
      return 'Core SOL';
    case 'lst':
      return 'Liquid Staking';
    case 'defi':
      return 'Solana DeFi';
    case 'depin':
      return 'DePIN & Compute';
    case 'long-tail':
      return 'Long-Tail / Meme';
    case 'stable':
      return 'Stablecoins';
    default:
      return cat;
  }
}

function scoreToGrade(score, totalUsd) {
  if (totalUsd <= 0) return { grade: '—', label: 'Empty Wallet' };
  if (score >= 82) return { grade: 'A', label: 'Resilient & Balanced' };
  if (score >= 70) return { grade: 'B+', label: 'Healthy Growth Mix' };
  if (score >= 56) return { grade: 'B', label: 'Moderate Tilt' };
  if (score >= 42) return { grade: 'C', label: 'Concentrated Risk' };
  return { grade: 'D', label: 'High-Risk Imbalance' };
}

function buildConsumerRecommendations(ctx) {
  const recs = [];
  if (ctx.totalUsd <= 0) {
    recs.push({
      severity: 'info',
      title: 'Start with a diversified Solana starter basket',
      detail:
        'This wallet has no priced SPL balances yet. Explore Solana Core DeFi or Liquid Staking baskets to build a balanced base in one Blink.',
      suggestedBasket: 'solana-core-defi'
    });
    return recs;
  }

  if (ctx.top1Pct >= 50 && ctx.topHolding) {
    recs.push({
      severity: 'warn',
      title: `Trim ${ctx.topHolding.symbol} single-asset concentration (${ctx.top1Pct}%)`,
      detail: `Over half of your portfolio sits in ${ctx.topHolding.symbol}. Shifting 15–25% into liquid-staked SOL or revenue-generating DeFi reduces single-token drawdowns.`,
      suggestedBasket: ctx.topHolding.symbol === 'SOL' ? 'solana-liquid-staking' : 'solana-core-defi'
    });
  }

  if (ctx.longTailPct >= 35) {
    recs.push({
      severity: 'danger',
      title: `High long-tail volatility exposure (${ctx.longTailPct}% in meme/long-tail tokens)`,
      detail:
        'Long-tail Solana tokens can swing ±20% in a day. Consider rotating part of recent gains into Liquid Staking (JitoSOL/mSOL) to lock in baseline SOL yield.',
      suggestedBasket: 'solana-liquid-staking'
    });
  }

  if (ctx.weightedFdvMultiple >= 2.2 && ctx.highDilutionHoldings.length > 0) {
    const names = ctx.highDilutionHoldings
      .slice(0, 3)
      .map((h) => `${h.symbol} (${h.fdvMultiple}x)`)
      .join(', ');
    recs.push({
      severity: 'warn',
      title: `Watch FDV/MCap unlock overhang (${ctx.weightedFdvMultiple}x weighted)`,
      detail: `Positions like ${names} have large uncirculated supply relative to market cap. Pair them with lower-dilution tokens such as SOL, LSTs, or mature DePIN leaders.`,
      suggestedBasket: 'solana-depin-compute'
    });
  }

  if (ctx.stablePct < 8) {
    recs.push({
      severity: 'info',
      title: `Low dry-powder buffer (${ctx.stablePct}% stablecoins)`,
      detail:
        'Keeping 10–20% in USDC lets you buy dips without forced selling during sharp Solana market pullbacks.',
      suggestedBasket: 'solana-core-defi'
    });
  }

  if (ctx.depinPct === 0) {
    recs.push({
      severity: 'info',
      title: 'Add non-DeFi diversification via Solana DePIN & Compute',
      detail:
        'Your wallet currently has 0% exposure to real-world infrastructure tokens (RENDER, HNT, IO), which often move on different catalysts than DEX tokens.',
      suggestedBasket: 'solana-depin-compute'
    });
  }

  if (recs.length === 0) {
    recs.push({
      severity: 'good',
      title: 'Strong cross-sector balance across Solana',
      detail: `Your diversification score (${ctx.diversificationScore}/100) and ${ctx.stablePct}% stablecoin reserve position you well. Rebalance quarterly or allocate a small satellite sleeve to Long-Tail High-Velocity.`,
      suggestedBasket: 'long-tail-high-velocity'
    });
  }

  return recs.slice(0, 4);
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function round6(n) {
  return Math.round((Number(n) + Number.EPSILON) * 1_000_000) / 1_000_000;
}
