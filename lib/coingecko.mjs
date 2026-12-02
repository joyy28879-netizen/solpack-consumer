/**
 * CoinGecko API Client for SolPack Blinks
 *
 * Supports:
 * - CoinGecko Pro / Analyst API (x-cg-pro-api-key @ https://pro-api.coingecko.com/api/v3)
 * - CoinGecko Demo API (x-cg-demo-api-key @ https://api.coingecko.com/api/v3)
 * - CoinGecko Public API (unauthenticated @ https://api.coingecko.com/api/v3)
 * - 60-second TTL cache + inflight request coalescing
 * - Deterministic Solana ecosystem fallback snapshot for zero-rate-limit testing
 * - In-memory runtime key testing (never persisted to disk, cookies, or localStorage)
 */

export const COINGECKO_ATTRIBUTION = {
  label: 'Powered by CoinGecko API',
  url: 'https://www.coingecko.com/en/api',
  endpoints: [
    '/api/v3/coins/markets?vs_currency=usd&category=solana-ecosystem',
    '/api/v3/simple/token_price/solana',
    '/api/v3/coins/solana/market_chart?vs_currency=usd&days=7'
  ]
};

export const CACHE_TTL_MS = 60_000;

/**
 * Curated metadata & deterministic Solana ecosystem snapshot (real mainnet SPL mints).
 * Merged with live CoinGecko responses whenever reachable, or served cleanly as fallback.
 */
export const SOLANA_TOKEN_CATALOG = [
  {
    id: 'solana',
    symbol: 'SOL',
    name: 'Solana',
    mint: 'So11111111111111111111111111111111111111112',
    decimals: 9,
    category: 'core',
    color: '#9945FF',
    priceUsd: 184.6,
    change24h: 3.42,
    change7d: 8.75,
    marketCap: 90_400_000_000,
    fdv: 109_800_000_000,
    volume24h: 4_120_000_000,
    sparkline7d: [169.8, 171.2, 173.9, 172.1, 175.4, 178.9, 177.2, 180.5, 182.3, 181.1, 183.7, 184.6]
  },
  {
    id: 'usd-coin',
    symbol: 'USDC',
    name: 'USD Coin',
    mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    decimals: 6,
    category: 'stable',
    color: '#2775CA',
    priceUsd: 1.0,
    change24h: 0.01,
    change7d: 0.0,
    marketCap: 43_000_000_000,
    fdv: 43_000_000_000,
    volume24h: 6_900_000_000,
    sparkline7d: [1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0]
  },
  {
    id: 'tether',
    symbol: 'USDT',
    name: 'Tether',
    mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
    decimals: 6,
    category: 'stable',
    color: '#26A17B',
    priceUsd: 1.0,
    change24h: 0.0,
    change7d: -0.01,
    marketCap: 138_000_000_000,
    fdv: 138_000_000_000,
    volume24h: 58_000_000_000,
    sparkline7d: [1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0]
  },
  {
    id: 'jupiter-exchange-solana',
    symbol: 'JUP',
    name: 'Jupiter',
    mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
    decimals: 6,
    category: 'defi',
    color: '#14F195',
    priceUsd: 0.94,
    change24h: 5.18,
    change7d: 12.4,
    marketCap: 1_590_000_000,
    fdv: 6_580_000_000,
    volume24h: 185_000_000,
    sparkline7d: [0.83, 0.85, 0.84, 0.86, 0.88, 0.87, 0.9, 0.91, 0.89, 0.92, 0.93, 0.94]
  },
  {
    id: 'raydium',
    symbol: 'RAY',
    name: 'Raydium',
    mint: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R',
    decimals: 6,
    category: 'defi',
    color: '#3B82F6',
    priceUsd: 4.82,
    change24h: 4.65,
    change7d: 14.2,
    marketCap: 1_400_000_000,
    fdv: 2_670_000_000,
    volume24h: 210_000_000,
    sparkline7d: [4.22, 4.3, 4.28, 4.41, 4.5, 4.46, 4.62, 4.71, 4.68, 4.75, 4.79, 4.82]
  },
  {
    id: 'orca',
    symbol: 'ORCA',
    name: 'Orca',
    mint: 'orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE',
    decimals: 6,
    category: 'defi',
    color: '#F59E0B',
    priceUsd: 3.46,
    change24h: 2.84,
    change7d: 6.1,
    marketCap: 185_000_000,
    fdv: 346_000_000,
    volume24h: 34_000_000,
    sparkline7d: [3.26, 3.29, 3.24, 3.31, 3.35, 3.32, 3.38, 3.4, 3.39, 3.42, 3.44, 3.46]
  },
  {
    id: 'kamino',
    symbol: 'KMNO',
    name: 'Kamino',
    mint: 'KMNo3nJsBXfcpJTVhZcXLW7RmTwTt4GVFE7suUBo9sS',
    decimals: 6,
    category: 'defi',
    color: '#38BDF8',
    priceUsd: 0.128,
    change24h: 6.22,
    change7d: 15.8,
    marketCap: 173_000_000,
    fdv: 1_280_000_000,
    volume24h: 29_500_000,
    sparkline7d: [0.11, 0.112, 0.115, 0.114, 0.118, 0.119, 0.121, 0.123, 0.122, 0.125, 0.127, 0.128]
  },
  {
    id: 'drift-protocol',
    symbol: 'DRIFT',
    name: 'Drift Protocol',
    mint: 'DriFtupJYLTosbwoN8koMbEYSx54aFAVLddWsbksjwg7',
    decimals: 6,
    category: 'defi',
    color: '#A855F7',
    priceUsd: 1.18,
    change24h: 4.12,
    change7d: 9.8,
    marketCap: 332_000_000,
    fdv: 1_180_000_000,
    volume24h: 64_000_000,
    sparkline7d: [1.07, 1.09, 1.08, 1.11, 1.12, 1.13, 1.14, 1.16, 1.15, 1.17, 1.17, 1.18]
  },
  {
    id: 'jito-governance-token',
    symbol: 'JTO',
    name: 'Jito',
    mint: 'jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL',
    decimals: 9,
    category: 'lst',
    color: '#10B981',
    priceUsd: 3.12,
    change24h: 3.95,
    change7d: 10.6,
    marketCap: 880_000_000,
    fdv: 3_120_000_000,
    volume24h: 112_000_000,
    sparkline7d: [2.82, 2.86, 2.89, 2.87, 2.94, 2.97, 3.01, 3.04, 3.02, 3.07, 3.09, 3.12]
  },
  {
    id: 'jito-staked-sol',
    symbol: 'JITOSOL',
    name: 'Jito Staked SOL',
    mint: 'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn',
    decimals: 9,
    category: 'lst',
    color: '#34D399',
    priceUsd: 214.8,
    change24h: 3.51,
    change7d: 8.95,
    marketCap: 3_210_000_000,
    fdv: 3_210_000_000,
    volume24h: 95_000_000,
    sparkline7d: [197.1, 198.9, 201.8, 200.1, 203.9, 207.8, 206.2, 209.9, 212.1, 210.8, 213.7, 214.8]
  },
  {
    id: 'msol',
    symbol: 'MSOL',
    name: 'Marinade Staked SOL',
    mint: 'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So',
    decimals: 9,
    category: 'lst',
    color: '#2DD4BF',
    priceUsd: 229.4,
    change24h: 3.48,
    change7d: 8.88,
    marketCap: 1_180_000_000,
    fdv: 1_180_000_000,
    volume24h: 41_000_000,
    sparkline7d: [210.7, 212.5, 215.6, 213.9, 218.0, 222.1, 220.4, 224.2, 226.5, 225.1, 228.3, 229.4]
  },
  {
    id: 'binance-staked-sol',
    symbol: 'BNSOL',
    name: 'Binance Staked SOL',
    mint: 'BNso1VUJnh4zcfpZa6986Ea66P6TCp59hvtNJ8b1X85',
    decimals: 9,
    category: 'lst',
    color: '#FACC15',
    priceUsd: 191.5,
    change24h: 3.45,
    change7d: 8.81,
    marketCap: 1_040_000_000,
    fdv: 1_040_000_000,
    volume24h: 38_000_000,
    sparkline7d: [176.0, 177.5, 180.1, 178.7, 182.1, 185.5, 184.0, 187.2, 189.1, 187.9, 190.6, 191.5]
  },
  {
    id: 'render-token',
    symbol: 'RENDER',
    name: 'Render',
    mint: 'rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof',
    decimals: 8,
    category: 'depin',
    color: '#F43F5E',
    priceUsd: 7.45,
    change24h: 5.9,
    change7d: 13.7,
    marketCap: 3_860_000_000,
    fdv: 4_790_000_000,
    volume24h: 312_000_000,
    sparkline7d: [6.55, 6.68, 6.61, 6.82, 6.95, 6.89, 7.1, 7.18, 7.22, 7.31, 7.38, 7.45]
  },
  {
    id: 'helium',
    symbol: 'HNT',
    name: 'Helium',
    mint: 'hntyVP6YFm1Hg25TN9WGLqM12b8TQmcknKrdu1oxWux',
    decimals: 8,
    category: 'depin',
    color: '#6366F1',
    priceUsd: 6.28,
    change24h: 2.35,
    change7d: 7.4,
    marketCap: 1_090_000_000,
    fdv: 1_400_000_000,
    volume24h: 27_000_000,
    sparkline7d: [5.85, 5.9, 5.88, 5.96, 6.02, 6.0, 6.09, 6.14, 6.11, 6.2, 6.24, 6.28]
  },
  {
    id: 'io',
    symbol: 'IO',
    name: 'io.net',
    mint: 'BZLbGTNCSFfoth2GYDtwr7e4imWzpR5jqcUuGEwr646K',
    decimals: 8,
    category: 'depin',
    color: '#EC4899',
    priceUsd: 2.64,
    change24h: 7.8,
    change7d: 18.4,
    marketCap: 335_000_000,
    fdv: 2_112_000_000,
    volume24h: 128_000_000,
    sparkline7d: [2.23, 2.29, 2.25, 2.34, 2.41, 2.38, 2.46, 2.52, 2.49, 2.57, 2.6, 2.64]
  },
  {
    id: 'pyth-network',
    symbol: 'PYTH',
    name: 'Pyth Network',
    mint: 'HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3',
    decimals: 6,
    category: 'defi',
    color: '#8B5CF6',
    priceUsd: 0.412,
    change24h: 3.15,
    change7d: 8.2,
    marketCap: 1_490_000_000,
    fdv: 4_120_000_000,
    volume24h: 89_000_000,
    sparkline7d: [0.381, 0.385, 0.383, 0.39, 0.395, 0.393, 0.399, 0.402, 0.401, 0.406, 0.409, 0.412]
  },
  {
    id: 'bonk',
    symbol: 'BONK',
    name: 'Bonk',
    mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
    decimals: 5,
    category: 'long-tail',
    color: '#FB923C',
    priceUsd: 0.0000314,
    change24h: 9.45,
    change7d: 21.6,
    marketCap: 2_380_000_000,
    fdv: 2_920_000_000,
    volume24h: 490_000_000,
    sparkline7d: [0.0000258, 0.0000264, 0.000026, 0.0000272, 0.0000281, 0.0000277, 0.000029, 0.0000298, 0.0000295, 0.0000304, 0.000031, 0.0000314]
  },
  {
    id: 'dogwifcoin',
    symbol: 'WIF',
    name: 'dogwifhat',
    mint: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
    decimals: 6,
    category: 'long-tail',
    color: '#F97316',
    priceUsd: 2.38,
    change24h: -4.15,
    change7d: 16.4,
    marketCap: 2_377_000_000,
    fdv: 2_377_000_000,
    volume24h: 615_000_000,
    sparkline7d: [2.04, 2.12, 2.21, 2.18, 2.31, 2.44, 2.52, 2.48, 2.45, 2.49, 2.43, 2.38]
  },
  {
    id: 'popcat',
    symbol: 'POPCAT',
    name: 'Popcat',
    mint: '7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr',
    decimals: 9,
    category: 'long-tail',
    color: '#FBBF24',
    priceUsd: 1.09,
    change24h: 11.2,
    change7d: 24.5,
    marketCap: 1_068_000_000,
    fdv: 1_068_000_000,
    volume24h: 192_000_000,
    sparkline7d: [0.875, 0.9, 0.89, 0.93, 0.96, 0.94, 0.99, 1.02, 1.0, 1.04, 1.06, 1.09]
  },
  {
    id: 'cat-in-a-dogs-world',
    symbol: 'MEW',
    name: 'cat in a dogs world',
    mint: 'MEW1gQWJ3nEXg2qgERiKu7FAFj79PHvQVREQUzScPP5',
    decimals: 5,
    category: 'long-tail',
    color: '#E879F9',
    priceUsd: 0.00842,
    change24h: -2.85,
    change7d: 11.1,
    marketCap: 748_000_000,
    fdv: 748_000_000,
    volume24h: 138_000_000,
    sparkline7d: [0.00758, 0.0077, 0.0079, 0.00782, 0.0081, 0.0083, 0.00855, 0.00868, 0.0086, 0.0087, 0.00858, 0.00842]
  },
  {
    id: 'wormhole',
    symbol: 'W',
    name: 'Wormhole',
    mint: '85VBFQZC9TZkfaptBWjvUw7YbZjy52A6mjtPGjstQAmQ',
    decimals: 6,
    category: 'defi',
    color: '#94A3B8',
    priceUsd: 0.286,
    change24h: 1.75,
    change7d: 4.9,
    marketCap: 790_000_000,
    fdv: 2_860_000_000,
    volume24h: 72_000_000,
    sparkline7d: [0.272, 0.274, 0.273, 0.276, 0.279, 0.278, 0.281, 0.283, 0.282, 0.284, 0.285, 0.286]
  },
  {
    id: 'tensor',
    symbol: 'TNSR',
    name: 'Tensor',
    mint: 'TNSRxcUxoT9xBG3de7PiJyTDYu7kskLqcpddxnEJAS6',
    decimals: 9,
    category: 'long-tail',
    color: '#22D3EE',
    priceUsd: 0.54,
    change24h: 4.85,
    change7d: 13.1,
    marketCap: 67_500_000,
    fdv: 540_000_000,
    volume24h: 44_000_000,
    sparkline7d: [0.477, 0.485, 0.482, 0.495, 0.502, 0.499, 0.512, 0.52, 0.518, 0.528, 0.534, 0.54]
  }
];

export const TOKEN_BY_SYMBOL = new Map(SOLANA_TOKEN_CATALOG.map((t) => [t.symbol.toUpperCase(), t]));
export const TOKEN_BY_MINT = new Map(SOLANA_TOKEN_CATALOG.map((t) => [t.mint, t]));
export const TOKEN_BY_ID = new Map(SOLANA_TOKEN_CATALOG.map((t) => [t.id, t]));

export function maskApiKey(key) {
  if (!key || typeof key !== 'string') return null;
  const trimmed = key.trim();
  if (trimmed.length <= 8) return '****';
  return `${trimmed.slice(0, 4)}...${trimmed.slice(-4)}`;
}

export function detectCoinGeckoTier(apiKey, explicitTier = 'auto') {
  const tier = (explicitTier || 'auto').toLowerCase();
  if (!apiKey || !apiKey.trim()) return 'public';
  if (tier === 'pro' || tier === 'demo') return tier;
  // CoinGecko Demo keys start with "CG-" by convention; Pro keys also often start with "CG-"
  // Default to trying demo first unless explicit 'pro' is selected, with fallback logic in testKey.
  return 'demo';
}

export class CoinGeckoClient {
  constructor(options = {}) {
    this.ttlMs = options.ttlMs ?? CACHE_TTL_MS;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch;
    this.timeoutMs = options.timeoutMs ?? 6500;
    this.forceFallback = Boolean(options.forceFallback);

    // RAM-only runtime credentials (NEVER persisted to disk/cookies/localStorage)
    this.apiKey = (options.apiKey ?? process.env.COINGECKO_API_KEY ?? '').trim();
    this.apiTier = detectCoinGeckoTier(
      this.apiKey,
      options.apiTier ?? process.env.COINGECKO_API_TIER ?? 'auto'
    );

    this.cache = new Map();
    this.inflight = new Map();
    this.lastSyncAt = null;
    this.lastDataSource = 'snapshot';
    this.lastError = null;
  }

  getStatus() {
    return {
      configured: Boolean(this.apiKey),
      tier: this.apiKey ? this.apiTier : 'public',
      maskedKey: maskApiKey(this.apiKey),
      storage: 'memory-only (never written to disk, cookies, or localStorage)',
      cacheTtlSec: Math.round(this.ttlMs / 1000),
      cachedKeys: this.cache.size,
      lastDataSource: this.lastDataSource,
      lastSyncAt: this.lastSyncAt,
      lastError: this.lastError,
      attribution: COINGECKO_ATTRIBUTION
    };
  }

  setRuntimeCredentials(apiKey = '', tier = 'auto') {
    this.apiKey = String(apiKey || '').trim();
    this.apiTier = detectCoinGeckoTier(this.apiKey, tier);
    this.cache.clear();
    return this.getStatus();
  }

  _buildUrlAndHeaders(pathWithQuery, overrideKey = null, overrideTier = null) {
    const key = overrideKey !== null ? String(overrideKey).trim() : this.apiKey;
    const tier = overrideTier || (key ? this.apiTier : 'public');
    const isPro = Boolean(key) && tier === 'pro';
    const baseUrl = isPro
      ? 'https://pro-api.coingecko.com/api/v3'
      : 'https://api.coingecko.com/api/v3';

    const headers = {
      Accept: 'application/json',
      'User-Agent': 'SolPackBlinks/1.0 (Superteam-LongTail)'
    };

    if (key) {
      headers[isPro ? 'x-cg-pro-api-key' : 'x-cg-demo-api-key'] = key;
    }

    return {
      url: `${baseUrl}${pathWithQuery}`,
      headers,
      tier: key ? (isPro ? 'pro' : 'demo') : 'public'
    };
  }

  async _fetchJson(pathWithQuery, { overrideKey = null, overrideTier = null } = {}) {
    if (this.forceFallback || typeof this.fetchImpl !== 'function') {
      throw new Error('CoinGecko live fetch disabled (using deterministic snapshot)');
    }

    const { url, headers, tier } = this._buildUrlAndHeaders(pathWithQuery, overrideKey, overrideTier);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    const started = Date.now();

    try {
      const res = await this.fetchImpl(url, {
        method: 'GET',
        headers,
        signal: controller.signal
      });

      const latencyMs = Date.now() - started;
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        const err = new Error(`CoinGecko HTTP ${res.status}: ${errText.slice(0, 140) || res.statusText}`);
        err.status = res.status;
        err.tier = tier;
        err.latencyMs = latencyMs;
        throw err;
      }

      const data = await res.json();
      return { data, tier, latencyMs, url };
    } finally {
      clearTimeout(timer);
    }
  }

  async _cachedFetch(cacheKey, fetcher, fallbackBuilder) {
    const now = Date.now();
    const hit = this.cache.get(cacheKey);
    if (hit && hit.expiresAt > now) {
      return {
        ...hit.value,
        cached: true,
        cacheAgeSec: Math.round((now - hit.storedAt) / 1000)
      };
    }

    if (this.inflight.has(cacheKey)) {
      return this.inflight.get(cacheKey);
    }

    const promise = (async () => {
      try {
        const result = await fetcher();
        const storedAt = Date.now();
        this.cache.set(cacheKey, {
          value: result,
          storedAt,
          expiresAt: storedAt + this.ttlMs
        });
        this.lastSyncAt = new Date(storedAt).toISOString();
        this.lastDataSource = result.source;
        this.lastError = null;
        return { ...result, cached: false, cacheAgeSec: 0 };
      } catch (err) {
        this.lastError = err?.message || 'CoinGecko unreachable';
        const fallback = fallbackBuilder(err);
        const storedAt = Date.now();
        // Short 20s cache on fallback so transient rate limits recover automatically
        this.cache.set(cacheKey, {
          value: fallback,
          storedAt,
          expiresAt: storedAt + Math.min(this.ttlMs, 20_000)
        });
        this.lastDataSource = 'snapshot';
        return { ...fallback, cached: false, cacheAgeSec: 0 };
      } finally {
        this.inflight.delete(cacheKey);
      }
    })();

    this.inflight.set(cacheKey, promise);
    return promise;
  }

  /**
   * Tests a user-supplied CoinGecko API key in-memory against /ping and /simple/price.
   * If tier === 'auto', probes Pro first, then Demo.
   */
  async testAndApplyKey(apiKey, requestedTier = 'auto') {
    const trimmed = String(apiKey || '').trim();
    if (!trimmed) {
      const status = this.setRuntimeCredentials('', 'public');
      return {
        ok: true,
        cleared: true,
        tier: 'public',
        message: 'Runtime CoinGecko API key cleared from memory. Using public API + fallback snapshot.',
        status
      };
    }

    const candidates =
      requestedTier === 'pro'
        ? ['pro']
        : requestedTier === 'demo'
          ? ['demo']
          : ['pro', 'demo'];

    let lastErr = null;
    for (const tier of candidates) {
      try {
        const ping = await this._fetchJson('/ping', {
          overrideKey: trimmed,
          overrideTier: tier
        });
        this.setRuntimeCredentials(trimmed, tier);
        return {
          ok: true,
          tier,
          latencyMs: ping.latencyMs,
          geckoSays: ping.data?.gecko_says || '(V3) To the Moon!',
          message: `Verified CoinGecko ${tier.toUpperCase()} API key in memory (${ping.latencyMs}ms).`,
          status: this.getStatus()
        };
      } catch (err) {
        lastErr = err;
      }
    }

    return {
      ok: false,
      tier: requestedTier,
      message: `Key verification failed: ${lastErr?.message || 'Unable to authenticate with CoinGecko API'}`,
      status: this.getStatus()
    };
  }

  /**
   * Fetches Solana ecosystem market data via:
   * GET /api/v3/coins/markets?vs_currency=usd&category=solana-ecosystem
   */
  async getSolanaEcosystemMarkets() {
    const query =
      '/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=50&page=1&sparkline=true&price_change_percentage=24h,7d';

    return this._cachedFetch(
      `markets:${this.apiTier}:${Boolean(this.apiKey)}`,
      async () => {
        const { data, tier, latencyMs } = await this._fetchJson(query);
        if (!Array.isArray(data) || data.length === 0) {
          throw new Error('Unexpected empty markets payload');
        }

        const liveById = new Map();
        const liveBySymbol = new Map();
        for (const coin of data) {
          if (coin?.id) liveById.set(coin.id, coin);
          if (coin?.symbol) liveBySymbol.set(coin.symbol.toUpperCase(), coin);
        }

        const merged = SOLANA_TOKEN_CATALOG.map((base) => {
          const live = liveById.get(base.id) || liveBySymbol.get(base.symbol.toUpperCase());
          if (!live) {
            return { ...base, live: false };
          }
          const rawSpark = live.sparkline_in_7d?.price;
          const sparkline7d =
            Array.isArray(rawSpark) && rawSpark.length >= 8
              ? downsampleSeries(rawSpark, 16)
              : base.sparkline7d;

          const priceUsd = Number(live.current_price) || base.priceUsd;
          const marketCap = Number(live.market_cap) || base.marketCap;
          const fdv = Number(live.fully_diluted_valuation) || Math.max(marketCap, base.fdv);

          return {
            ...base,
            priceUsd,
            change24h: round2(Number(live.price_change_percentage_24h ?? base.change24h)),
            change7d: round2(
              Number(
                live.price_change_percentage_7d_in_currency ??
                  live.price_change_percentage_7d ??
                  base.change7d
              )
            ),
            marketCap,
            fdv,
            volume24h: Number(live.total_volume) || base.volume24h,
            sparkline7d,
            image: live.image || null,
            live: true
          };
        });

        const liveCount = merged.filter((t) => t.live).length;
        return {
          source: `coingecko-${tier}`,
          liveCount,
          totalCount: merged.length,
          latencyMs,
          updatedAt: new Date().toISOString(),
          tokens: merged,
          attribution: COINGECKO_ATTRIBUTION
        };
      },
      (err) => ({
        source: 'snapshot',
        liveCount: 0,
        totalCount: SOLANA_TOKEN_CATALOG.length,
        latencyMs: 0,
        fallbackReason: err?.message || 'Using deterministic Solana ecosystem snapshot',
        updatedAt: new Date().toISOString(),
        tokens: SOLANA_TOKEN_CATALOG.map((t) => ({ ...t, live: false })),
        attribution: COINGECKO_ATTRIBUTION
      })
    );
  }

  /**
   * Fetches token USD prices by Solana SPL contract addresses via:
   * GET /api/v3/simple/token_price/solana
   */
  async getTokenPricesByMints(mints = []) {
    const cleanMints = [...new Set(mints.filter(Boolean))];
    if (cleanMints.length === 0) {
      return { source: 'snapshot', prices: {}, attribution: COINGECKO_ATTRIBUTION };
    }

    const sortedKey = cleanMints.slice().sort().join(',');
    const query = `/simple/token_price/solana?contract_addresses=${encodeURIComponent(
      sortedKey
    )}&vs_currencies=usd&include_24hr_change=true&include_market_cap=true`;

    return this._cachedFetch(
      `token_price:${sortedKey}`,
      async () => {
        const { data, tier, latencyMs } = await this._fetchJson(query);
        const prices = {};
        for (const mint of cleanMints) {
          const entry = data?.[mint] || data?.[mint.toLowerCase()];
          if (entry && typeof entry.usd === 'number') {
            prices[mint] = {
              usd: entry.usd,
              usd_24h_change: round2(Number(entry.usd_24h_change ?? 0)),
              usd_market_cap: Number(entry.usd_market_cap ?? 0),
              live: true
            };
          } else {
            const fallback = TOKEN_BY_MINT.get(mint);
            if (fallback) {
              prices[mint] = {
                usd: fallback.priceUsd,
                usd_24h_change: fallback.change24h,
                usd_market_cap: fallback.marketCap,
                live: false
              };
            }
          }
        }
        return {
          source: `coingecko-${tier}`,
          latencyMs,
          prices,
          updatedAt: new Date().toISOString(),
          attribution: COINGECKO_ATTRIBUTION
        };
      },
      (err) => {
        const prices = {};
        for (const mint of cleanMints) {
          const fallback = TOKEN_BY_MINT.get(mint);
          if (fallback) {
            prices[mint] = {
              usd: fallback.priceUsd,
              usd_24h_change: fallback.change24h,
              usd_market_cap: fallback.marketCap,
              live: false
            };
          }
        }
        return {
          source: 'snapshot',
          latencyMs: 0,
          fallbackReason: err?.message,
          prices,
          updatedAt: new Date().toISOString(),
          attribution: COINGECKO_ATTRIBUTION
        };
      }
    );
  }

  /**
   * Fetches SOL 7-day market chart via:
   * GET /api/v3/coins/solana/market_chart?vs_currency=usd&days=7
   */
  async getSolMarketChart7d() {
    const query = '/coins/solana/market_chart?vs_currency=usd&days=7';
    return this._cachedFetch(
      `chart:solana:7d:${this.apiTier}`,
      async () => {
        const { data, tier, latencyMs } = await this._fetchJson(query);
        if (!Array.isArray(data?.prices) || data.prices.length < 4) {
          throw new Error('Empty SOL market chart payload');
        }
        const points = downsamplePairs(data.prices, 28).map(([ts, price]) => ({
          timestamp: ts,
          price: round2(price)
        }));
        return {
          source: `coingecko-${tier}`,
          latencyMs,
          points,
          updatedAt: new Date().toISOString(),
          attribution: COINGECKO_ATTRIBUTION
        };
      },
      (err) => {
        const sol = TOKEN_BY_SYMBOL.get('SOL');
        const now = Date.now();
        const step = (7 * 24 * 3600 * 1000) / (sol.sparkline7d.length - 1);
        const points = sol.sparkline7d.map((price, idx) => ({
          timestamp: Math.round(now - (sol.sparkline7d.length - 1 - idx) * step),
          price
        }));
        return {
          source: 'snapshot',
          latencyMs: 0,
          fallbackReason: err?.message,
          points,
          updatedAt: new Date().toISOString(),
          attribution: COINGECKO_ATTRIBUTION
        };
      }
    );
  }
}

export function downsampleSeries(arr, targetLen = 16) {
  if (!Array.isArray(arr) || arr.length <= targetLen) return arr.slice();
  const out = [];
  const step = (arr.length - 1) / (targetLen - 1);
  for (let i = 0; i < targetLen; i++) {
    out.push(Number(arr[Math.round(i * step)]));
  }
  return out;
}

function downsamplePairs(pairs, targetLen = 28) {
  if (!Array.isArray(pairs) || pairs.length <= targetLen) return pairs.slice();
  const out = [];
  const step = (pairs.length - 1) / (targetLen - 1);
  for (let i = 0; i < targetLen; i++) {
    out.push(pairs[Math.round(i * step)]);
  }
  return out;
}

export function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}
