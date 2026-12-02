# SolPack Blinks

> **Consumer Solana portfolio health X-ray, curated long-tail theme baskets, and spec-compliant Solana Actions (Blinks) powered by CoinGecko API + Solana RPC.**

Built for the **Superteam Long Tail Hackathon — Consumer Apps Track** with **zero external npm dependencies** (pure Node.js 22 + Vanilla ES2022 + native `node:test`).

[![Powered by CoinGecko API](https://img.shields.io/badge/Data-Powered%20by%20CoinGecko%20API-8DC647?style=flat-square)](https://www.coingecko.com/en/api)
[![Solana Actions v2.1.3](https://img.shields.io/badge/Solana%20Actions-Blinks%20v2.1.3-14F195?style=flat-square)](https://solana.com/developers/guides/advanced/actions)
[![Node.js 22](https://img.shields.io/badge/Node.js-22%2B%20Zero%20Deps-9945FF?style=flat-square)](https://nodejs.org)

---

## Screenshots

### 1. Solana Portfolio Health X-Ray
Live Solana RPC balances combined with CoinGecko pricing to compute a **Diversification Score (0–100)**, **Long-Tail Volatility Exposure**, **FDV/MCap Dilution Risk**, interactive SVG donut & health gauge, and plain-English consumer recommendations.

![SolPack Wallet X-Ray](docs/screenshot-xray.png)

### 2. Curated Solana Theme Baskets & Budget Splitter
Four live thematic baskets (*Solana Core DeFi*, *Solana DePIN & Compute*, *Solana Liquid Staking*, *Long-Tail High-Velocity*) with CoinGecko-weighted 24h/7d returns, normalized 7-day SVG sparklines, and an interactive `$50–$5,000` USDC/SOL allocation splitter.

![SolPack Curated Theme Baskets](docs/screenshot-baskets.png)

### 3. Live Solana Blink Studio & Actions Spec Inspector
Interactive Solana Blink Card Preview wired directly to spec-compliant `/actions.json` and `/api/actions/basket/:slug` endpoints, emitting unsigned Base64 Solana legacy transactions (`SystemProgram.transfer` + `SPL Memo v2`) and Solana Pay URIs.

![SolPack Solana Blink Studio](docs/screenshot-blinks.png)

---

## Quick Start

### Prerequisites
- **Node.js 22+** (no `npm install` needed — zero external dependencies)
- Optional: Docker

### 1. Clone & Configure Environment
```bash
git clone git@github.com:joyy28879-netizen/solpack-consumer.git
cd solpack-consumer
cp .env.example .env
```

`.env.example` (never commit secrets):
```dotenv
PORT=3000
HOST=127.0.0.1
COINGECKO_API_KEY=
COINGECKO_API_TIER=auto
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
SOLPACK_TREASURY_WALLET=So11111111111111111111111111111111111111112
```

### 2. Run Locally
```bash
npm start
# Open http://127.0.0.1:3000
```

### 3. Run Automated Tests
```bash
npm test
# Runs 10 unit + HTTP integration tests via native node:test
```

### 4. Run with Docker
```bash
docker build -t solpack-blinks .
docker run -p 3000:3000 --env-file .env solpack-blinks
```

---

## How CoinGecko API is Used

SolPack Blinks relies on [CoinGecko API](https://www.coingecko.com/en/api) (`lib/coingecko.mjs`) as its single source of truth for Solana ecosystem pricing, 24h/7d momentum, 7-day sparklines, market caps, and fully diluted valuations (FDV):

1. **Multi-Tier Authentication Support**:
   - **Pro / Analyst API**: Sends `x-cg-pro-api-key` to `https://pro-api.coingecko.com/api/v3`
   - **Demo API**: Sends `x-cg-demo-api-key` to `https://api.coingecko.com/api/v3`
   - **Public Unauthenticated API**: Works out of the box with zero configuration against `https://api.coingecko.com/api/v3`
2. **Endpoints Consumed**:
   - `GET /api/v3/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=50&page=1&sparkline=true&price_change_percentage=24h,7d` — powers Wallet X-Ray pricing, FDV/MCap dilution analysis (`fully_diluted_valuation / market_cap`), and Basket 24h/7d weighted returns & composite SVG sparklines.
   - `GET /api/v3/simple/token_price/solana?contract_addresses=...&vs_currencies=usd&include_24hr_change=true&include_market_cap=true` — dynamically prices long-tail SPL mints discovered on live Solana wallets that are outside the core catalog.
   - `GET /api/v3/coins/solana/market_chart?vs_currency=usd&days=7` — powers the SOL 7-day trend chart inside the Wallet X-Ray dashboard.
3. **Resilience & Rate-Limit Protection**:
   - **60-second TTL in-memory cache** + **inflight request coalescing** (concurrent requests share a single upstream HTTP call).
   - **Deterministic Solana ecosystem fallback snapshot** activates automatically if upstream rate-limits occur, so judges can test immediately without friction.
4. **RAM-Only API Key Tester (`POST /api/test-coingecko-key`)**:
   - Judges can open the **API Key** drawer in the top navigation bar to verify their own CoinGecko Pro or Demo key live against `/ping`. Keys stay strictly in Node.js process RAM and are **never written to disk, cookies, or `localStorage`**.
5. **Attribution**:
   - Clear **`Powered by CoinGecko API`** attribution linking to `https://www.coingecko.com/en/api` is displayed in the header, Wallet X-Ray, Theme Baskets, Blink metadata descriptions, Blink SVG covers, and footer.

---

## How Solana is Used

SolPack Blinks integrates Solana natively on both the read path (portfolio analytics) and write path (Solana Actions / Blinks) in `lib/solana.mjs` and `lib/blinks.mjs`:

1. **Live Solana JSON-RPC Wallet Scanning (`lib/solana.mjs`)**:
   - Validates Base58 32-byte Solana public keys using a pure-JS Base58 codec.
   - Connects directly to browser wallets (**Phantom / Solflare** via `window.solana`) or scans any pasted mainnet wallet address using:
     - `getBalance` (native SOL lamports)
     - `getTokenAccountsByOwner` filtered by the SPL Token Program (`TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA`) with `encoding: "jsonParsed"`
   - Includes 3 one-click sample Solana wallets (*Balanced DeFi Power User*, *Long-Tail Meme & DePIN Explorer*, *Concentrated SOL Staker*) for instant risk comparison.
2. **Consumer Portfolio Health Analytics**:
   - **Diversification Score (0–100)**: Derived from Herfindahl-Hirschman Index (HHI), effective asset count, cross-sector spread (Core SOL, LST, DeFi, DePIN, Long-Tail, Stablecoins), stablecoin cushion, and top-1 concentration penalty.
   - **Long-Tail Volatility Exposure (0–100)**: Combines long-tail allocation share with weighted 24h and 7d price dispersion.
   - **FDV / MCap Dilution Risk**: Computes weighted `FDV / Market Cap` across non-stable holdings and flags unlock-overhang tokens (`>= 2.5x`).
3. **Pure-JS Solana Legacy Transaction Serialization (`lib/blinks.mjs`)**:
   - Queries live `getLatestBlockhash` from Solana RPC.
   - Constructs a valid unsigned Solana legacy wire-format transaction (Base64) containing:
     - Instruction 0: `SystemProgram.transfer` (`11111111111111111111111111111111`)
     - Instruction 1: `SPL Memo v2` (`MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr`) recording the deterministic basket routing memo (`solpack:v1:<slug>:<amount>SOL`).

---

## Solana Actions (Blinks) Spec Walkthrough

SolPack Blinks implements the [Solana Actions v2.1.3](https://solana.com/developers/guides/advanced/actions) specification with full CORS support (`Access-Control-Allow-Origin: *`, `OPTIONS` preflight, `X-Action-Version: 2.1.3`, `X-Blockchain-Ids: solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp`):

| Endpoint | Method | Description |
| --- | --- | --- |
| `/actions.json` | `GET` / `OPTIONS` | Discovery rules mapping `/baskets/*` → `/api/actions/basket/*` |
| `/api/actions/basket/:slug` | `GET` | Standard Solana Action metadata (`type`, `icon`, `title`, `description`, `label`, `links.actions` with `0.25 SOL`, `1 SOL`, `2.5 SOL`, and custom SOL `{amount}` parameter) |
| `/api/actions/basket/:slug?amount=1` | `POST` | Accepts `{ "account": "<solana-pubkey>" }` and returns `{ type: "transaction", transaction: "<base64>", message, solanaPayUri, preview }` |
| `/api/actions/icon/:slug.svg` | `GET` | Dynamically rendered 600×400 SVG Blink card cover with live CoinGecko 7d sparkline and basket weights |

### Verify via `curl`
```bash
# 1. Inspect Solana Actions discovery rules + CORS headers
curl -i http://127.0.0.1:3000/actions.json

# 2. Inspect Blink Action metadata for Solana Core DeFi
curl -s http://127.0.0.1:3000/api/actions/basket/solana-core-defi | jq .

# 3. Simulate a 1 SOL Blink transaction & Solana Pay URI
curl -s -X POST "http://127.0.0.1:3000/api/actions/basket/solana-core-defi?amount=1" \
  -H "Content-Type: application/json" \
  -d '{"account":"9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin"}' | jq .
```

---

## Project Structure

```text
.
├── server.mjs               # Zero-dependency Node.js 22 HTTP + Actions server
├── lib/
│   ├── coingecko.mjs        # CoinGecko Pro/Demo/Public client, 60s TTL cache, coalescing & fallback
│   ├── solana.mjs           # Base58 codec, Solana RPC client, sample wallets & X-Ray scoring engine
│   ├── baskets.mjs          # 4 curated Solana Theme Baskets & USDC/SOL budget splitter
│   └── blinks.mjs           # Solana Actions v2.1.3 metadata, pure-JS tx serializer & SVG card generator
├── public/
│   ├── index.html           # Consumer SPA shell (Wallet X-Ray, Theme Baskets, Blink Studio, API Drawer)
│   ├── styles.css           # Crisp dark Solana fintech theme
│   └── app.js               # Vanilla ES2022 interactive SVG donut, health gauge, sparklines & wallet connect
├── tests/
│   └── solpack.test.mjs     # 10 unit & HTTP integration tests (node:test)
├── docs/
│   ├── screenshot-xray.png
│   ├── screenshot-baskets.png
│   └── screenshot-blinks.png
├── demo.mp4                 # 1280x720 H.264 walkthrough video
├── Dockerfile
├── .env.example
└── SUPERTEAM_SUBMISSION.md
```

## License

MIT
