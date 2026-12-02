# Superteam Long Tail Hackathon Submission — Consumer Apps Track

Copy-paste responses for **`long-tail-consumer-apps-with-coingecko-data`**.

---

## Project Name
**SolPack Blinks**

## One-Line Pitch / Tagline
Consumer Solana portfolio health X-ray, curated long-tail theme baskets, and spec-compliant Solana Actions (Blinks) powered by CoinGecko API + Solana RPC.

## Track
**Consumer Apps** (`long-tail-consumer-apps-with-coingecko-data`)

## GitHub Repository URL
`https://github.com/joyy28879-netizen/solpack-consumer`

## Demo Video
`demo.mp4` (included in repository root — `1280x720`, H.264 `avc1`, ~42 seconds, 2.71 MB)

---

## Project Description (Full Submission Text)

Everyday Solana users face three persistent consumer pain points when exploring long-tail tokens:
1. **Hidden portfolio concentration & unlock risk**: Wallets show raw token balances, not whether 70% of your net worth sits in high-beta memes or tokens with 6x+ FDV/MCap unlock overhang.
2. **Decision fatigue across Solana narratives**: Buying into Solana DeFi, DePIN & Compute, Liquid Staking, or Long-Tail High-Velocity requires manually researching dozens of SPL mints and splitting budgets.
3. **Friction between discovery and action**: Sharing a portfolio idea on X/Telegram rarely connects directly to an executable Solana wallet flow.

**SolPack Blinks** solves all three in a fast, consumer-grade web app built with **zero external npm dependencies** (pure Node.js 22 + Vanilla ES2022 + interactive SVG visualizations):

- **Solana Portfolio Health X-Ray**: Paste any Solana address, connect Phantom/Solflare (`window.solana`), or pick one of 3 sample personas (*Balanced DeFi*, *Long-Tail Degen*, *Concentrated SOL*). SolPack queries live Solana RPC (`getBalance`, `getTokenAccountsByOwner` on Token Program `TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA`) and prices every token via CoinGecko API to compute a **Diversification Score (0–100)**, **Long-Tail Volatility Exposure**, **FDV/MCap Dilution Risk**, interactive SVG donut & gauge charts, and plain-English recommendations.
- **Curated Solana Theme Baskets**: Explore 4 live baskets (*Solana Core DeFi*, *Solana DePIN & Compute*, *Solana Liquid Staking*, *Long-Tail High-Velocity*) with CoinGecko-weighted 24h/7d returns, composite 7-day SVG sparklines, and an interactive `$50–$5,000` USDC/SOL budget splitter.
- **Spec-Compliant Solana Actions (Blinks) Studio**: Serves `GET /actions.json`, `GET /api/actions/basket/:slug`, `POST /api/actions/basket/:slug`, and dynamic SVG Blink covers (`/api/actions/icon/:slug.svg`) with full Solana Actions v2.1.3 CORS headers. Executing a Blink returns both a real Base64 unsigned Solana legacy wire transaction (`SystemProgram.transfer` + `SPL Memo v2` using live `getLatestBlockhash`) and a ready-to-scan **Solana Pay URI**.

---

## How CoinGecko API is Used

- **Multi-tier support** (`lib/coingecko.mjs`): Supports CoinGecko Pro/Analyst (`x-cg-pro-api-key`), Demo (`x-cg-demo-api-key`), and unauthenticated public API endpoints out of the box.
- **Three CoinGecko v3 endpoints**:
  - `/api/v3/coins/markets?vs_currency=usd&category=solana-ecosystem` (prices, 24h/7d returns, market cap, FDV, and 7d sparklines for baskets and dilution risk)
  - `/api/v3/simple/token_price/solana` (dynamic USD pricing for long-tail SPL mints discovered on live Solana wallets)
  - `/api/v3/coins/solana/market_chart?vs_currency=usd&days=7` (7-day SOL benchmark trend chart)
- **Production resilience**: 60-second TTL cache, inflight request coalescing, and deterministic Solana ecosystem snapshot fallback so judges never hit rate-limit blockers.
- **Privacy-first API key testing**: In-app **API Key** drawer (`POST /api/test-coingecko-key`) verifies Pro/Demo keys live in RAM only — keys are never stored on disk, cookies, or `localStorage`.
- **Attribution**: Explicit `Powered by CoinGecko API` links (`https://www.coingecko.com/en/api`) everywhere prices, charts, or Blink cards appear.

---

## How Solana is Used

- **Live Mainnet RPC Reads**: Queries `getBalance`, `getTokenAccountsByOwner` (`TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA`, `jsonParsed`), and `getLatestBlockhash`.
- **Wallet Connect**: Native `window.solana` (Phantom / Solflare) connect button alongside instant 1-click sample wallets.
- **Solana Actions (Blinks) v2.1.3 & Solana Pay**: Full `/actions.json` discovery, Action GET metadata with preset SOL buttons (`0.25 SOL`, `1 SOL`, `2.5 SOL`) + custom `{amount}` parameter, pure-JS unsigned Solana legacy wire transaction serializer (`SystemProgram.transfer` + `MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr`), and Solana Pay URI output.

---

## How to Run & Verify Locally

```bash
git clone git@github.com:joyy28879-netizen/solpack-consumer.git
cd solpack-consumer
npm test      # 10/10 automated node:test unit & HTTP integration tests PASS
npm start     # Launch on http://127.0.0.1:3000 (zero npm install required!)
```

### Verification Checklist
- [x] Zero external dependencies (`package.json` has no third-party packages; zero secrets committed)
- [x] `npm test` — 10/10 tests passing (Wallet X-Ray scoring, FDV dilution, Basket weighting/simulation, CoinGecko TTL cache + inflight coalescing + key headers, pure-JS Solana tx serialization, `/actions.json` & `/api/actions/basket/:slug` CORS/schema, live RPC parsing)
- [x] Real 1280×720 screenshots (`docs/screenshot-xray.png`, `docs/screenshot-baskets.png`, `docs/screenshot-blinks.png`)
- [x] Verified `demo.mp4` (`1280x720`, H.264 `avc1`, `42.08s`, `2.71 MB`)
- [x] `Powered by CoinGecko API` attribution visible across UI, Blink metadata, and README
