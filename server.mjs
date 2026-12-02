/**
 * SolPack Blinks HTTP Server
 * Zero external dependencies — Node.js 22 native http, fs, path, url.
 */

import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { CoinGeckoClient, COINGECKO_ATTRIBUTION } from './lib/coingecko.mjs';
import {
  SolanaRpcClient,
  SAMPLE_WALLETS,
  isValidSolanaAddress,
  analyzePortfolio
} from './lib/solana.mjs';
import {
  BASKET_BY_SLUG,
  getAllEnrichedBaskets,
  buildEnrichedBasket,
  simulateBasketAllocation
} from './lib/baskets.mjs';
import {
  ACTIONS_CORS_HEADERS,
  getActionsJson,
  getBasketActionMetadata,
  buildBasketActionPostResponse,
  renderBasketIconSvg
} from './lib/blinks.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function getRequestOrigin(req) {
  const proto = req.headers['x-forwarded-proto'] || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000';
  return `${proto}://${host}`;
}

async function readJsonBody(req, maxBytes = 64 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      const err = new Error('Request body too large');
      err.status = 413;
      throw err;
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error('Invalid JSON request body');
    err.status = 400;
    throw err;
  }
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(body);
}

function sendSvg(res, statusCode, svgText, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'image/svg+xml; charset=utf-8',
    'Cache-Control': 'public, max-age=60',
    ...extraHeaders
  });
  res.end(svgText);
}

export function createAppServer(options = {}) {
  const coingecko = options.coingecko || new CoinGeckoClient(options.coingeckoOptions || {});
  const solanaRpc = options.solanaRpc || new SolanaRpcClient(options.solanaRpcOptions || {});

  async function handleRequest(req, res) {
    const url = new URL(req.url || '/', getRequestOrigin(req));
    const pathname = url.pathname;
    const method = (req.method || 'GET').toUpperCase();

    // Handle CORS preflight for Solana Actions & API endpoints
    if (method === 'OPTIONS') {
      res.writeHead(204, ACTIONS_CORS_HEADERS);
      res.end();
      return;
    }

    try {
      // 1. Health check
      if (method === 'GET' && pathname === '/health') {
        sendJson(res, 200, {
          ok: true,
          service: 'solpack-blinks',
          timestamp: new Date().toISOString(),
          coingecko: coingecko.getStatus()
        });
        return;
      }

      // 2. Solana Actions Discovery: GET /actions.json
      if (method === 'GET' && pathname === '/actions.json') {
        sendJson(res, 200, getActionsJson(), ACTIONS_CORS_HEADERS);
        return;
      }

      // 3. Solana Action Blink Icon: GET /api/actions/icon/:slug.svg
      const iconMatch = pathname.match(/^\/api\/actions\/icon\/([a-z0-9-]+)\.svg$/);
      if (method === 'GET' && iconMatch) {
        const slug = iconMatch[1];
        const def = BASKET_BY_SLUG.get(slug);
        if (!def) {
          sendJson(res, 404, { error: `Unknown basket icon: ${slug}` }, ACTIONS_CORS_HEADERS);
          return;
        }
        const market = await coingecko.getSolanaEcosystemMarkets();
        const basket = buildEnrichedBasket(def, market.tokens);
        sendSvg(res, 200, renderBasketIconSvg(basket), ACTIONS_CORS_HEADERS);
        return;
      }

      // 4. Solana Action GET/POST: /api/actions/basket/:slug
      const actionMatch = pathname.match(/^\/api\/actions\/basket\/([a-z0-9-]+)$/);
      if (actionMatch) {
        const slug = actionMatch[1];
        const def = BASKET_BY_SLUG.get(slug);
        if (!def) {
          sendJson(res, 404, { error: `Unknown SolPack basket: ${slug}` }, ACTIONS_CORS_HEADERS);
          return;
        }
        const market = await coingecko.getSolanaEcosystemMarkets();
        const basket = buildEnrichedBasket(def, market.tokens);

        if (method === 'GET') {
          const metadata = getBasketActionMetadata(basket, getRequestOrigin(req));
          sendJson(res, 200, metadata, ACTIONS_CORS_HEADERS);
          return;
        }

        if (method === 'POST') {
          const body = await readJsonBody(req);
          const amountParam = url.searchParams.get('amount') ?? body.amount ?? 1;
          const account = body.account || body.wallet;
          const payload = await buildBasketActionPostResponse({
            basket,
            account,
            amountSol: amountParam,
            marketTokens: market.tokens,
            rpcClient: solanaRpc
          });
          sendJson(res, 200, payload, ACTIONS_CORS_HEADERS);
          return;
        }
      }

      // 5. CoinGecko Live Market + 7d SOL Chart: GET /api/market
      if (method === 'GET' && pathname === '/api/market') {
        const [markets, solChart] = await Promise.all([
          coingecko.getSolanaEcosystemMarkets(),
          coingecko.getSolMarketChart7d()
        ]);
        sendJson(res, 200, {
          ...markets,
          solChart7d: solChart.points,
          solChartSource: solChart.source,
          coingeckoStatus: coingecko.getStatus()
        });
        return;
      }

      // 6. CoinGecko Status & In-Memory Key Verification
      if (method === 'GET' && pathname === '/api/coingecko-status') {
        sendJson(res, 200, coingecko.getStatus());
        return;
      }

      if (method === 'POST' && pathname === '/api/test-coingecko-key') {
        const body = await readJsonBody(req);
        const result = await coingecko.testAndApplyKey(body.apiKey || '', body.tier || 'auto');
        sendJson(res, result.ok ? 200 : 400, result);
        return;
      }

      // 7. Curated Theme Baskets: GET /api/baskets & GET /api/baskets/:slug/simulate
      if (method === 'GET' && pathname === '/api/baskets') {
        const market = await coingecko.getSolanaEcosystemMarkets();
        const baskets = getAllEnrichedBaskets(market.tokens);
        const sol = market.tokens.find((t) => t.symbol === 'SOL');
        sendJson(res, 200, {
          source: market.source,
          updatedAt: market.updatedAt,
          solPriceUsd: sol?.priceUsd ?? 184.6,
          baskets,
          attribution: COINGECKO_ATTRIBUTION
        });
        return;
      }

      const simMatch = pathname.match(/^\/api\/baskets\/([a-z0-9-]+)\/simulate$/);
      if (method === 'GET' && simMatch) {
        const slug = simMatch[1];
        if (!BASKET_BY_SLUG.has(slug)) {
          sendJson(res, 404, { error: `Unknown basket: ${slug}` });
          return;
        }
        const amount = Number(url.searchParams.get('amount') ?? 500);
        const currency = url.searchParams.get('currency') || 'USDC';
        const market = await coingecko.getSolanaEcosystemMarkets();
        const sim = simulateBasketAllocation(slug, amount, currency, market.tokens);
        sendJson(res, 200, {
          ...sim,
          source: market.source,
          attribution: COINGECKO_ATTRIBUTION
        });
        return;
      }

      // 8. Sample wallets list: GET /api/samples
      if (method === 'GET' && pathname === '/api/samples') {
        const samples = Object.values(SAMPLE_WALLETS).map(({ holdings, ...rest }) => ({
          ...rest,
          holdingCount: holdings.length
        }));
        sendJson(res, 200, { samples });
        return;
      }

      // 9. Wallet X-Ray: GET /api/xray?wallet=... or POST /api/xray
      if ((method === 'GET' || method === 'POST') && pathname === '/api/xray') {
        const body = method === 'POST' ? await readJsonBody(req) : {};
        const walletParam = String(
          url.searchParams.get('wallet') || body.wallet || 'sample-balanced'
        ).trim();

        const market = await coingecko.getSolanaEcosystemMarkets();
        const sample = SAMPLE_WALLETS[walletParam];

        if (sample) {
          const analysis = analyzePortfolio(sample.holdings, market.tokens, {
            address: sample.address,
            label: sample.label,
            persona: sample.persona,
            source: 'sample-wallet'
          });
          sendJson(res, 200, {
            ...analysis,
            marketSource: market.source,
            updatedAt: market.updatedAt,
            attribution: COINGECKO_ATTRIBUTION
          });
          return;
        }

        if (!isValidSolanaAddress(walletParam)) {
          sendJson(res, 400, {
            error:
              'Please enter a valid Base58 Solana wallet address (32–44 chars) or select a sample wallet.'
          });
          return;
        }

        // Live Solana RPC lookup + CoinGecko /simple/token_price/solana enrichment for unknown SPL mints
        let holdings = [];
        let source = 'solana-rpc-live';
        let rpcNotice = null;
        try {
          holdings = await solanaRpc.fetchWalletHoldings(walletParam);
          const uncataloguedMints = holdings
            .map((h) => h.mint)
            .filter((m) => m && !market.tokens.some((t) => t.mint === m));
          if (uncataloguedMints.length > 0) {
            const extraPrices = await coingecko.getTokenPricesByMints(uncataloguedMints.slice(0, 25));
            for (const h of holdings) {
              const p = extraPrices.prices?.[h.mint];
              if (p && p.usd > 0) {
                h.priceUsd = p.usd;
                h.change24h = p.usd_24h_change;
              }
            }
          }
        } catch (err) {
          source = 'solana-rpc-unavailable';
          rpcNotice = `Live Solana RPC could not be reached (${err.message}). Showing empty on-chain state — configure SOLANA_RPC_URL or test with a sample wallet.`;
        }

        const analysis = analyzePortfolio(holdings, market.tokens, {
          address: walletParam,
          label: `${walletParam.slice(0, 4)}…${walletParam.slice(-4)}`,
          source,
          rpcNotice
        });

        sendJson(res, 200, {
          ...analysis,
          marketSource: market.source,
          updatedAt: market.updatedAt,
          attribution: COINGECKO_ATTRIBUTION
        });
        return;
      }

      // 10. Static file serving (SPA fallback for /baskets/* and /)
      if (method === 'GET' || method === 'HEAD') {
        let relPath = pathname === '/' || pathname.startsWith('/baskets/') ? '/index.html' : pathname;
        const safePath = path.normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, '');
        const fullPath = path.join(PUBLIC_DIR, safePath);

        if (!fullPath.startsWith(PUBLIC_DIR)) {
          sendJson(res, 403, { error: 'Forbidden' });
          return;
        }

        try {
          const stat = await fs.stat(fullPath);
          if (stat.isFile()) {
            const ext = path.extname(fullPath).toLowerCase();
            const contentType = MIME_TYPES[ext] || 'application/octet-stream';
            const content = await fs.readFile(fullPath);
            res.writeHead(200, {
              'Content-Type': contentType,
              'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=300'
            });
            res.end(method === 'HEAD' ? undefined : content);
            return;
          }
        } catch {
          // Fall through to 404
        }
      }

      sendJson(res, 404, { error: `Route not found: ${method} ${pathname}` });
    } catch (err) {
      const status = err?.status || 500;
      sendJson(res, status, {
        error: err?.message || 'Internal Server Error'
      });
    }
  }

  const server = http.createServer(handleRequest);
  return { server, coingecko, solanaRpc };
}

// Start directly when executed as main entry point
const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '127.0.0.1';
  const { server } = createAppServer();
  server.listen(port, host, () => {
    console.log(`SolPack Blinks running at http://${host}:${port}`);
    console.log(`Solana Actions discovery: http://${host}:${port}/actions.json`);
  });
}
