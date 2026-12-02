/**
 * Spec-Compliant Solana Actions (Blinks) & Pure-JS Solana Transaction Serializer
 * Zero external npm dependencies.
 *
 * Implements:
 * - GET /actions.json
 * - GET /api/actions/basket/:slug
 * - POST /api/actions/basket/:slug (serialized Solana legacy tx + Solana Pay URI + allocation preview)
 * - GET /api/actions/icon/:slug.svg
 */

import { decodeBase58, isValidSolanaAddress, LAMPORTS_PER_SOL } from './solana.mjs';
import { simulateBasketAllocation } from './baskets.mjs';
import { COINGECKO_ATTRIBUTION } from './coingecko.mjs';

export const SYSTEM_PROGRAM_ID = '11111111111111111111111111111111';
export const MEMO_PROGRAM_ID = 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr';
export const DEFAULT_TREASURY_WALLET =
  process.env.SOLPACK_TREASURY_WALLET && isValidSolanaAddress(process.env.SOLPACK_TREASURY_WALLET)
    ? process.env.SOLPACK_TREASURY_WALLET
    : 'So11111111111111111111111111111111111111112';

// Valid 32-byte base58 deterministic fallback blockhash used only if RPC is unreachable
const FALLBACK_BLOCKHASH = '4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi';

export const ACTIONS_CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
  'Access-Control-Allow-Headers':
    'Content-Type, Authorization, Content-Encoding, Accept-Encoding, X-Accept-Action-Version, X-Accept-Blockchain-Ids',
  'Access-Control-Expose-Headers': 'X-Action-Version, X-Blockchain-Ids',
  'X-Action-Version': '2.1.3',
  'X-Blockchain-Ids': 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp'
};

export function getActionsJson() {
  return {
    rules: [
      {
        pathPattern: '/baskets/*',
        apiPath: '/api/actions/basket/*'
      },
      {
        pathPattern: '/api/actions/**',
        apiPath: '/api/actions/**'
      }
    ]
  };
}

export function getBasketActionMetadata(basket, origin = 'http://localhost:3000') {
  const cleanOrigin = String(origin || 'http://localhost:3000').replace(/\/+$/, '');
  const weightsSummary = basket.constituents
    .map((c) => `${c.symbol} ${c.weightPct}%`)
    .join(' · ');

  const sign24 = basket.weightedChange24h >= 0 ? '+' : '';
  const sign7 = basket.weightedChange7d >= 0 ? '+' : '';

  return {
    type: 'action',
    icon: `${cleanOrigin}/api/actions/icon/${basket.slug}.svg`,
    title: `SolPack: ${basket.name}`,
    description: `${basket.tagline} Weights: ${weightsSummary}. Live 24h: ${sign24}${basket.weightedChange24h}% | 7d: ${sign7}${basket.weightedChange7d}% | Weighted FDV/MCap: ${basket.weightedFdvMultiple}x. Powered by CoinGecko API.`,
    label: `Allocate to ${basket.name}`,
    links: {
      actions: [
        {
          type: 'transaction',
          label: 'Buy 0.25 SOL',
          href: `${cleanOrigin}/api/actions/basket/${basket.slug}?amount=0.25`
        },
        {
          type: 'transaction',
          label: 'Buy 1 SOL',
          href: `${cleanOrigin}/api/actions/basket/${basket.slug}?amount=1`
        },
        {
          type: 'transaction',
          label: 'Buy 2.5 SOL',
          href: `${cleanOrigin}/api/actions/basket/${basket.slug}?amount=2.5`
        },
        {
          type: 'transaction',
          label: 'Custom SOL',
          href: `${cleanOrigin}/api/actions/basket/${basket.slug}?amount={amount}`,
          parameters: [
            {
              name: 'amount',
              label: 'Enter SOL amount (0.05–50)',
              required: true
            }
          ]
        }
      ]
    }
  };
}

export function buildSolanaPayUri({ recipient, amountSol, label, message, memo }) {
  const params = new URLSearchParams();
  params.set('amount', String(amountSol));
  if (label) params.set('label', label);
  if (message) params.set('message', message);
  if (memo) params.set('memo', memo);
  return `solana:${recipient}?${params.toString()}`;
}

/**
 * Encodes a non-negative integer as Solana Compact-U16 (shortvec).
 */
function encodeCompactU16(value) {
  const out = [];
  let rem = value;
  while (true) {
    let elem = rem & 0x7f;
    rem >>= 7;
    if (rem === 0) {
      out.push(elem);
      break;
    } else {
      elem |= 0x80;
      out.push(elem);
    }
  }
  return Uint8Array.from(out);
}

/**
 * Builds a real unsigned Solana legacy wire-format Transaction (Base64):
 * - Instruction 0: SystemProgram.transfer (payer -> recipient, lamports)
 * - Instruction 1: SPL Memo v2 (encodes SolPack basket routing order)
 */
export function buildSolanaActionTransactionBase64({
  payerAddress,
  recipientAddress,
  lamports,
  memo,
  recentBlockhash
}) {
  if (!isValidSolanaAddress(payerAddress)) {
    throw new Error('Invalid payer Solana public key');
  }
  if (!isValidSolanaAddress(recipientAddress)) {
    throw new Error('Invalid recipient Solana public key');
  }
  const blockhashStr = isValidSolanaAddress(recentBlockhash)
    ? recentBlockhash
    : FALLBACK_BLOCKHASH;

  const sameAccount = payerAddress === recipientAddress;
  const accountAddresses = sameAccount
    ? [payerAddress, SYSTEM_PROGRAM_ID, MEMO_PROGRAM_ID]
    : [payerAddress, recipientAddress, SYSTEM_PROGRAM_ID, MEMO_PROGRAM_ID];

  const recipientIndex = sameAccount ? 0 : 1;
  const systemProgIndex = sameAccount ? 1 : 2;
  const memoProgIndex = sameAccount ? 2 : 3;

  const accountKeysBytes = accountAddresses.map((addr) => decodeBase58(addr));
  const blockhashBytes = decodeBase58(blockhashStr);

  // Instruction 0: SystemProgram.transfer (opcode = 2 u32 LE, lamports = u64 LE)
  const transferData = new Uint8Array(12);
  const transferView = new DataView(transferData.buffer);
  transferView.setUint32(0, 2, true);
  transferView.setBigUint64(4, BigInt(Math.max(1, Math.round(lamports))), true);

  const ix0 = concatBytes([
    Uint8Array.from([systemProgIndex]),
    encodeCompactU16(2),
    Uint8Array.from([0, recipientIndex]),
    encodeCompactU16(transferData.length),
    transferData
  ]);

  // Instruction 1: Memo v2 instruction signed by payer
  const memoBytes = new TextEncoder().encode(String(memo || 'solpack:v1'));
  const ix1 = concatBytes([
    Uint8Array.from([memoProgIndex]),
    encodeCompactU16(1),
    Uint8Array.from([0]),
    encodeCompactU16(memoBytes.length),
    memoBytes
  ]);

  // Message Header: [numRequiredSignatures, numReadonlySignedAccounts, numReadonlyUnsignedAccounts]
  const header = Uint8Array.from([1, 0, 2]);
  const message = concatBytes([
    header,
    encodeCompactU16(accountKeysBytes.length),
    ...accountKeysBytes,
    blockhashBytes,
    encodeCompactU16(2),
    ix0,
    ix1
  ]);

  // Wire Transaction: 1 empty 64-byte signature slot + serialized message
  const emptySignature = new Uint8Array(64);
  const txBytes = concatBytes([encodeCompactU16(1), emptySignature, message]);

  return Buffer.from(txBytes).toString('base64');
}

export async function buildBasketActionPostResponse({
  basket,
  account,
  amountSol = 1,
  marketTokens = [],
  rpcClient = null
}) {
  if (!isValidSolanaAddress(account)) {
    const err = new Error('Invalid Solana account address in request body');
    err.status = 400;
    throw err;
  }

  const parsedAmount = Number(amountSol);
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 500) {
    const err = new Error('Amount must be a positive SOL value between 0.01 and 500');
    err.status = 400;
    throw err;
  }

  let blockhashInfo = {
    blockhash: FALLBACK_BLOCKHASH,
    lastValidBlockHeight: null,
    live: false
  };

  if (rpcClient && typeof rpcClient.getLatestBlockhash === 'function') {
    try {
      blockhashInfo = await rpcClient.getLatestBlockhash();
    } catch {
      // Fall back cleanly if public RPC rate-limits or is offline
    }
  }

  const simulation = simulateBasketAllocation(basket.slug, parsedAmount, 'SOL', marketTokens);
  const recipient = DEFAULT_TREASURY_WALLET;
  const memo = `solpack:v1:${basket.slug}:${parsedAmount}SOL`;
  const lamports = Math.round(parsedAmount * LAMPORTS_PER_SOL);

  const transaction = buildSolanaActionTransactionBase64({
    payerAddress: account,
    recipientAddress: recipient,
    lamports,
    memo,
    recentBlockhash: blockhashInfo.blockhash
  });

  const solanaPayUri = buildSolanaPayUri({
    recipient,
    amountSol: parsedAmount,
    label: `SolPack: ${basket.name}`,
    message: `Allocate ${parsedAmount} SOL (~$${simulation.budgetUsd} USD) into ${basket.name}`,
    memo
  });

  return {
    type: 'transaction',
    transaction,
    message: `Ready to allocate ${parsedAmount} SOL (~$${simulation.budgetUsd.toLocaleString('en-US')} USD) into ${basket.name} (${basket.constituents.map((c) => `${c.symbol} ${c.weightPct}%`).join(', ')}). Powered by CoinGecko API.`,
    solanaPayUri,
    preview: {
      basketSlug: basket.slug,
      basketName: basket.name,
      payer: account,
      recipient,
      amountSol: parsedAmount,
      lamports,
      estimatedUsd: simulation.budgetUsd,
      solPriceUsd: simulation.solPriceUsd,
      memo,
      blockhash: blockhashInfo.blockhash,
      blockhashLive: blockhashInfo.live,
      allocationLegs: simulation.legs,
      attribution: COINGECKO_ATTRIBUTION
    }
  };
}

/**
 * Generates a crisp SVG card image for Solana Blink clients at /api/actions/icon/:slug.svg
 */
export function renderBasketIconSvg(basket) {
  const [bgA, accent] = basket.gradient || ['#101828', '#14F195'];
  const sign7 = basket.weightedChange7d >= 0 ? '+' : '';
  const sign24 = basket.weightedChange24h >= 0 ? '+' : '';

  // Build SVG polyline from compositeSparkline
  const pts = basket.compositeSparkline || [100, 102, 105];
  const minV = Math.min(...pts);
  const maxV = Math.max(...pts);
  const span = maxV - minV || 1;
  const polyPoints = pts
    .map((v, i) => {
      const x = 44 + (i / (pts.length - 1)) * 512;
      const y = 278 - ((v - minV) / span) * 86;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const pills = basket.constituents
    .slice(0, 5)
    .map((c, idx) => {
      const x = 44 + idx * 106;
      return `<g transform="translate(${x}, 312)">
        <rect width="96" height="36" rx="10" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.16)" />
        <circle cx="16" cy="18" r="5" fill="${c.color}" />
        <text x="28" y="22" fill="#F8FAFC" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="700">${escapeXml(c.symbol)} ${c.weightPct}%</text>
      </g>`;
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0B1020"/>
      <stop offset="60%" stop-color="${bgA}"/>
      <stop offset="100%" stop-color="#090D16"/>
    </linearGradient>
    <linearGradient id="lineGlow" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#9945FF"/>
      <stop offset="100%" stop-color="${accent}"/>
    </linearGradient>
  </defs>
  <rect width="600" height="400" rx="24" fill="url(#bg)"/>
  <rect x="1" y="1" width="598" height="398" rx="23" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="2"/>
  <circle cx="515" cy="70" r="110" fill="${accent}" opacity="0.12"/>
  <rect x="44" y="34" width="138" height="28" rx="14" fill="rgba(20,241,149,0.14)" stroke="${accent}" stroke-opacity="0.5"/>
  <text x="60" y="52" fill="${accent}" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="700">SOLPACK BLINK</text>
  <text x="440" y="52" fill="#94A3B8" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="600">${escapeXml(basket.riskTier.toUpperCase())} RISK</text>
  <text x="44" y="106" fill="#FFFFFF" font-family="Inter, system-ui, sans-serif" font-size="30" font-weight="800">${escapeXml(basket.name)}</text>
  <text x="44" y="134" fill="#CBD5E1" font-family="Inter, system-ui, sans-serif" font-size="14">${escapeXml(basket.tagline)}</text>
  <text x="44" y="172" fill="${accent}" font-family="Inter, system-ui, sans-serif" font-size="22" font-weight="800">7d ${sign7}${basket.weightedChange7d}%</text>
  <text x="195" y="172" fill="#E2E8F0" font-family="Inter, system-ui, sans-serif" font-size="16" font-weight="600">24h ${sign24}${basket.weightedChange24h}%</text>
  <text x="345" y="172" fill="#94A3B8" font-family="Inter, system-ui, sans-serif" font-size="14" font-weight="600">FDV/MCap ${basket.weightedFdvMultiple}x</text>
  <polyline fill="none" stroke="url(#lineGlow)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" points="${polyPoints}"/>
  ${pills}
  <text x="44" y="376" fill="#64748B" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="600">Solana Actions v2.1.3 · Powered by CoinGecko API</text>
</svg>`;
}

function concatBytes(chunks) {
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function escapeXml(str) {
  return String(str || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}
