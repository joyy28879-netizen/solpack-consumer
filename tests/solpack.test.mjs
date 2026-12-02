import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CoinGeckoClient,
  SOLANA_TOKEN_CATALOG,
  maskApiKey
} from '../lib/coingecko.mjs';
import {
  decodeBase58,
  encodeBase58,
  isValidSolanaAddress,
  SAMPLE_WALLETS,
  computeFdvMultiple,
  analyzePortfolio
} from '../lib/solana.mjs';
import {
  BASKET_DEFINITIONS,
  getAllEnrichedBaskets,
  simulateBasketAllocation
} from '../lib/baskets.mjs';
import {
  ACTIONS_CORS_HEADERS,
  buildSolanaActionTransactionBase64,
  buildSolanaPayUri
} from '../lib/blinks.mjs';
import { createAppServer } from '../server.mjs';

test('1. Base58 codec & Solana address validation', () => {
  const validAddresses = [
    'So11111111111111111111111111111111111111112',
    'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
    '9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin',
    'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr'
  ];

  for (const addr of validAddresses) {
    assert.equal(isValidSolanaAddress(addr), true, `Expected valid Solana address: ${addr}`);
    const decoded = decodeBase58(addr);
    assert.equal(decoded.length, 32);
    assert.equal(encodeBase58(decoded), addr);
  }

  assert.equal(isValidSolanaAddress('not-a-solana-address'), false);
  assert.equal(isValidSolanaAddress('0x1234567890abcdef'), false);
  assert.equal(isValidSolanaAddress(''), false);
});

test('2. Wallet X-Ray scoring differentiates balanced, long-tail, and concentrated portfolios', () => {
  const balanced = analyzePortfolio(
    SAMPLE_WALLETS['sample-balanced'].holdings,
    SOLANA_TOKEN_CATALOG,
    { address: SAMPLE_WALLETS['sample-balanced'].address, label: 'Balanced' }
  );
  const longtail = analyzePortfolio(
    SAMPLE_WALLETS['sample-longtail'].holdings,
    SOLANA_TOKEN_CATALOG,
    { address: SAMPLE_WALLETS['sample-longtail'].address, label: 'LongTail' }
  );
  const maxi = analyzePortfolio(
    SAMPLE_WALLETS['sample-maxi'].holdings,
    SOLANA_TOKEN_CATALOG,
    { address: SAMPLE_WALLETS['sample-maxi'].address, label: 'Maxi' }
  );

  assert.ok(balanced.summary.totalUsd > 1000);
  assert.ok(
    balanced.summary.diversificationScore > maxi.summary.diversificationScore,
    `Balanced (${balanced.summary.diversificationScore}) should outscore SOL maxi (${maxi.summary.diversificationScore})`
  );
  assert.ok(
    longtail.summary.longTailVolatilityScore > balanced.summary.longTailVolatilityScore,
    `Long-tail (${longtail.summary.longTailVolatilityScore}) should have higher volatility than balanced (${balanced.summary.longTailVolatilityScore})`
  );
  assert.ok(longtail.summary.longTailPct > 40);
  assert.ok(balanced.recommendations.length >= 1);
  assert.ok(longtail.recommendations.some((r) => r.severity === 'danger' || r.severity === 'warn'));
});

test('3. FDV/MCap dilution calculation & unlock overhang flagging', () => {
  assert.equal(computeFdvMultiple(1_000_000, 4_000_000), 4.0);
  assert.equal(computeFdvMultiple(5_000_000, 5_000_000), 1.0);
  assert.equal(computeFdvMultiple(0, 100), 1.0);

  const highDilutionWallet = analyzePortfolio(
    [
      { symbol: 'KMNO', amount: 50000 }, // ~7.4x FDV/MCap
      { symbol: 'IO', amount: 1500 },    // ~6.3x FDV/MCap
      { symbol: 'TNSR', amount: 4000 }   // ~8.0x FDV/MCap
    ],
    SOLANA_TOKEN_CATALOG
  );

  assert.ok(highDilutionWallet.summary.weightedFdvMultiple > 4.0);
  assert.equal(highDilutionWallet.summary.dilutionTier, 'High');
  assert.ok(highDilutionWallet.summary.highDilutionHoldings.length >= 2);
});

test('4. Curated Theme Baskets weighting, sparklines & USDC/SOL budget splitter', () => {
  const baskets = getAllEnrichedBaskets(SOLANA_TOKEN_CATALOG);
  assert.equal(baskets.length, 4);
  assert.equal(BASKET_DEFINITIONS.length, 4);

  for (const b of baskets) {
    assert.equal(b.totalWeightPct, 100, `Basket ${b.slug} weights must sum to 100%`);
    assert.ok(b.compositeSparkline.length >= 8, `Basket ${b.slug} should include sparkline series`);
    assert.ok(b.weightedFdvMultiple >= 1.0);
  }

  const simUsd = simulateBasketAllocation('solana-core-defi', 1000, 'USDC', SOLANA_TOKEN_CATALOG);
  assert.equal(simUsd.budgetUsd, 1000);
  const sumUsd = simUsd.legs.reduce((s, l) => s + l.allocationUsd, 0);
  assert.ok(Math.abs(sumUsd - 1000) < 0.05);

  const simSol = simulateBasketAllocation('solana-depin-compute', 2.5, 'SOL', SOLANA_TOKEN_CATALOG);
  assert.equal(simSol.currency, 'SOL');
  assert.equal(simSol.budgetSol, 2.5);
  assert.ok(simSol.budgetUsd > 100);
});

test('5. CoinGecko client 60s TTL cache, inflight coalescing & deterministic fallback', async () => {
  let fetchCalls = 0;
  const mockFetch = async () => {
    fetchCalls++;
    await new Promise((r) => setTimeout(r, 25));
    return {
      ok: true,
      status: 200,
      json: async () => [
        {
          id: 'solana',
          symbol: 'sol',
          current_price: 201.5,
          price_change_percentage_24h: 4.5,
          price_change_percentage_7d_in_currency: 11.2,
          market_cap: 96_000_000_000,
          fully_diluted_valuation: 116_000_000_000,
          total_volume: 4_500_000_000,
          sparkline_in_7d: { price: [180, 185, 190, 192, 196, 198, 200, 201.5] }
        }
      ]
    };
  };

  const client = new CoinGeckoClient({ fetchImpl: mockFetch, ttlMs: 60_000 });

  // Concurrent calls should coalesce into a single upstream request
  const [r1, r2] = await Promise.all([
    client.getSolanaEcosystemMarkets(),
    client.getSolanaEcosystemMarkets()
  ]);
  assert.equal(fetchCalls, 1, 'Inflight coalescing should deduplicate concurrent requests');
  assert.equal(r1.source, 'coingecko-public');
  assert.equal(r1.tokens.find((t) => t.symbol === 'SOL').priceUsd, 201.5);
  assert.equal(r2.tokens.find((t) => t.symbol === 'SOL').priceUsd, 201.5);

  // Subsequent call within TTL hits cache without calling fetch again
  const r3 = await client.getSolanaEcosystemMarkets();
  assert.equal(fetchCalls, 1, 'TTL cache should serve cached response');
  assert.equal(r3.cached, true);

  // Failing upstream falls back cleanly to deterministic snapshot
  const failingClient = new CoinGeckoClient({
    fetchImpl: async () => {
      throw new Error('429 Too Many Requests');
    }
  });
  const fallback = await failingClient.getSolanaEcosystemMarkets();
  assert.equal(fallback.source, 'snapshot');
  assert.ok(fallback.tokens.length >= 15);
});

test('6. CoinGecko runtime key testing uses Pro/Demo headers & masks keys cleanly', async () => {
  assert.equal(maskApiKey('CG-1234567890ABCDEF'), 'CG-1...CDEF');

  const seenRequests = [];
  const client = new CoinGeckoClient({
    fetchImpl: async (url, init) => {
      seenRequests.push({ url, headers: init.headers });
      return {
        ok: true,
        status: 200,
        json: async () => ({ gecko_says: '(V3) To the Moon!' })
      };
    }
  });

  const proRes = await client.testAndApplyKey('CG-PRO-TEST-KEY-9999', 'pro');
  assert.equal(proRes.ok, true);
  assert.equal(proRes.tier, 'pro');
  assert.ok(seenRequests[0].url.startsWith('https://pro-api.coingecko.com/api/v3/ping'));
  assert.equal(seenRequests[0].headers['x-cg-pro-api-key'], 'CG-PRO-TEST-KEY-9999');

  const demoRes = await client.testAndApplyKey('CG-DEMO-TEST-KEY-8888', 'demo');
  assert.equal(demoRes.ok, true);
  assert.equal(demoRes.tier, 'demo');
  assert.ok(seenRequests[1].url.startsWith('https://api.coingecko.com/api/v3/ping'));
  assert.equal(seenRequests[1].headers['x-cg-demo-api-key'], 'CG-DEMO-TEST-KEY-8888');

  const cleared = await client.testAndApplyKey('', 'public');
  assert.equal(cleared.ok, true);
  assert.equal(cleared.status.configured, false);
});

test('7. Pure-JS Solana legacy wire transaction & Solana Pay URI generation', () => {
  const txBase64 = buildSolanaActionTransactionBase64({
    payerAddress: '9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin',
    recipientAddress: 'So11111111111111111111111111111111111111112',
    lamports: 1_000_000_000,
    memo: 'solpack:v1:solana-core-defi:1SOL',
    recentBlockhash: '4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi'
  });

  const raw = Buffer.from(txBase64, 'base64');
  assert.ok(raw.length > 200, 'Serialized Solana transaction should contain header, keys, blockhash & 2 instructions');
  assert.equal(raw[0], 1, 'Should start with 1 signature slot');
  assert.equal(raw[65], 1, 'numRequiredSignatures should be 1');
  assert.equal(raw[67], 2, 'numReadonlyUnsignedAccounts should be 2 (System + Memo)');

  const payUri = buildSolanaPayUri({
    recipient: 'So11111111111111111111111111111111111111112',
    amountSol: 1.5,
    label: 'SolPack: Solana Core DeFi',
    memo: 'solpack:v1:solana-core-defi:1.5SOL'
  });
  assert.ok(payUri.startsWith('solana:So11111111111111111111111111111111111111112?'));
  assert.ok(payUri.includes('amount=1.5'));
  assert.ok(payUri.includes('memo=solpack'));
});

test('8. HTTP Integration: /actions.json, CORS preflight, and Blink Action GET/POST/Icon', async (t) => {
  const { server } = createAppServer({
    coingeckoOptions: { forceFallback: true },
    solanaRpcOptions: {
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          result: { value: { blockhash: '4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi', lastValidBlockHeight: 999999 } }
        })
      })
    }
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  // OPTIONS CORS preflight
  const optRes = await fetch(`${base}/actions.json`, { method: 'OPTIONS' });
  assert.equal(optRes.status, 204);
  assert.equal(optRes.headers.get('access-control-allow-origin'), '*');
  assert.equal(optRes.headers.get('x-action-version'), ACTIONS_CORS_HEADERS['X-Action-Version']);

  // GET /actions.json
  const actionsRes = await fetch(`${base}/actions.json`);
  assert.equal(actionsRes.status, 200);
  assert.equal(actionsRes.headers.get('access-control-allow-origin'), '*');
  const actionsJson = await actionsRes.json();
  assert.ok(Array.isArray(actionsJson.rules));
  assert.ok(actionsJson.rules.some((r) => r.apiPath === '/api/actions/basket/*'));

  // GET /api/actions/basket/solana-core-defi
  const metaRes = await fetch(`${base}/api/actions/basket/solana-core-defi`);
  assert.equal(metaRes.status, 200);
  assert.equal(metaRes.headers.get('access-control-allow-origin'), '*');
  const meta = await metaRes.json();
  assert.equal(meta.type, 'action');
  assert.ok(meta.icon.endsWith('/api/actions/icon/solana-core-defi.svg'));
  assert.ok(meta.title.includes('Solana Core DeFi'));
  assert.ok(meta.description.includes('Powered by CoinGecko API'));
  assert.ok(meta.links.actions.length >= 4);

  // GET Blink SVG icon
  const iconRes = await fetch(meta.icon);
  assert.equal(iconRes.status, 200);
  assert.ok(iconRes.headers.get('content-type').includes('image/svg+xml'));
  const svgText = await iconRes.text();
  assert.ok(svgText.includes('<svg') && svgText.includes('SOLPACK BLINK'));

  // POST /api/actions/basket/solana-core-defi?amount=1.5
  const postRes = await fetch(`${base}/api/actions/basket/solana-core-defi?amount=1.5`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ account: '9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin' })
  });
  assert.equal(postRes.status, 200);
  const postData = await postRes.json();
  assert.equal(postData.type, 'transaction');
  assert.ok(typeof postData.transaction === 'string' && postData.transaction.length > 100);
  assert.ok(postData.solanaPayUri.startsWith('solana:'));
  assert.equal(postData.preview.amountSol, 1.5);
  assert.equal(postData.preview.blockhashLive, true);

  // POST rejects invalid account with 400
  const badRes = await fetch(`${base}/api/actions/basket/solana-core-defi?amount=1`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ account: 'invalid-address' })
  });
  assert.equal(badRes.status, 400);
});

test('9. HTTP Integration: /health, /api/market, /api/baskets, /api/xray, and UI static serving', async (t) => {
  const { server } = createAppServer({ coingeckoOptions: { forceFallback: true } });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  const health = await (await fetch(`${base}/health`)).json();
  assert.equal(health.ok, true);

  const market = await (await fetch(`${base}/api/market`)).json();
  assert.ok(Array.isArray(market.tokens) && market.tokens.length >= 15);
  assert.ok(Array.isArray(market.solChart7d) && market.solChart7d.length >= 8);

  const baskets = await (await fetch(`${base}/api/baskets`)).json();
  assert.equal(baskets.baskets.length, 4);

  const sim = await (await fetch(`${base}/api/baskets/solana-liquid-staking/simulate?amount=1000&currency=USDC`)).json();
  assert.equal(sim.budgetUsd, 1000);
  assert.equal(sim.legs.length, 4);

  const xray = await (await fetch(`${base}/api/xray?wallet=sample-longtail`)).json();
  assert.equal(xray.wallet.source, 'sample-wallet');
  assert.ok(xray.summary.totalUsd > 0);
  assert.ok(xray.holdings.length >= 6);

  const badXray = await fetch(`${base}/api/xray?wallet=not_valid_base58`);
  assert.equal(badXray.status, 400);

  const htmlRes = await fetch(`${base}/`);
  assert.equal(htmlRes.status, 200);
  const html = await htmlRes.text();
  assert.ok(html.includes('SolPack') && html.includes('Powered by CoinGecko API'));
});

test('10. Live Solana RPC wallet X-Ray path parses getBalance & getTokenAccountsByOwner', async (t) => {
  const mockRpcFetch = async (_url, init) => {
    const req = JSON.parse(init.body);
    if (req.method === 'getBalance') {
      return { ok: true, status: 200, json: async () => ({ result: { value: 5_500_000_000 } }) };
    }
    if (req.method === 'getTokenAccountsByOwner') {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          result: {
            value: [
              {
                account: {
                  data: {
                    parsed: {
                      info: {
                        mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
                        tokenAmount: { uiAmount: 750 }
                      }
                    }
                  }
                }
              },
              {
                account: {
                  data: {
                    parsed: {
                      info: {
                        mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
                        tokenAmount: { uiAmount: 1200 }
                      }
                    }
                  }
                }
              }
            ]
          }
        })
      };
    }
    throw new Error(`Unexpected RPC method: ${req.method}`);
  };

  const { server } = createAppServer({
    coingeckoOptions: { forceFallback: true },
    solanaRpcOptions: { fetchImpl: mockRpcFetch }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const { port } = server.address();

  const res = await fetch(
    `http://127.0.0.1:${port}/api/xray?wallet=9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin`
  );
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.wallet.source, 'solana-rpc-live');
  assert.equal(data.holdings.length, 3);
  assert.ok(data.holdings.some((h) => h.symbol === 'SOL' && h.amount === 5.5));
  assert.ok(data.holdings.some((h) => h.symbol === 'USDC' && h.amount === 750));
  assert.ok(data.holdings.some((h) => h.symbol === 'JUP' && h.amount === 1200));
});
