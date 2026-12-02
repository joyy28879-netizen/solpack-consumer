/**
 * SolPack Blinks Frontend — Vanilla ES2022, zero external dependencies.
 */

const state = {
  activeTab: 'xray',
  market: null,
  baskets: [],
  selectedBasketSlug: 'solana-core-defi',
  budgetAmount: 500,
  budgetCurrency: 'USDC',
  connectedWallet: null,
  activeWalletId: 'sample-balanced',
  xrayData: null,
  blinkSlug: 'solana-core-defi',
  blinkInspectorTab: 'action-get',
  blinkCache: {
    actionsJson: null,
    actionGet: null,
    actionPost: null
  }
};

const FALLBACK_DEMO_ACCOUNT = '9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin';

// Formatters
function fmtUsd(val) {
  const n = Number(val || 0);
  if (n >= 1000) return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (n >= 1) return `$${n.toFixed(2)}`;
  if (n >= 0.01) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(6)}`;
}

function fmtSignedPct(val) {
  const n = Number(val || 0);
  const sign = n > 0 ? '+' : '';
  return `${sign}${n.toFixed(2)}%`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function toneClass(tone) {
  switch (tone) {
    case 'good':
      return 'tone-good';
    case 'warn':
      return 'tone-warn';
    case 'danger':
      return 'tone-danger';
    case 'info':
      return 'tone-info';
    default:
      return 'tone-neutral';
  }
}

function riskTone(tier) {
  const t = String(tier || '').toLowerCase();
  if (t.includes('defensive') || t.includes('low') || t.includes('calm')) return 'tone-good';
  if (t.includes('moderate') || t.includes('growth')) return 'tone-info';
  if (t.includes('elevated')) return 'tone-warn';
  return 'tone-danger';
}

// SVG Renderers
function renderSparklineSvg(values, { width = 220, height = 46, color = '#14F195', fill = true } = {}) {
  const pts = Array.isArray(values) && values.length >= 2 ? values : [100, 100];
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = max - min || 1;
  const padY = 5;

  const coords = pts.map((v, i) => {
    const x = (i / (pts.length - 1)) * width;
    const y = height - padY - ((v - min) / span) * (height - padY * 2);
    return [x, y];
  });

  const linePoints = coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const areaPoints = `0,${height} ${linePoints} ${width},${height}`;
  const gradId = `sg_${Math.random().toString(36).slice(2, 8)}`;

  return `<svg width="100%" height="${height}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${color}" stop-opacity="0.28" />
        <stop offset="100%" stop-color="${color}" stop-opacity="0.0" />
      </linearGradient>
    </defs>
    ${fill ? `<polygon points="${areaPoints}" fill="url(#${gradId})" />` : ''}
    <polyline fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${linePoints}" />
  </svg>`;
}

function renderDonutSvg(holdings, totalUsd) {
  const size = 166;
  const cx = size / 2;
  const cy = size / 2;
  const r = 60;
  const stroke = 20;
  const circumference = 2 * Math.PI * r;

  const slices = (holdings || []).filter((h) => h.usdValue > 0).slice(0, 7);
  let offset = 0;

  const arcs = slices
    .map((h) => {
      const frac = totalUsd > 0 ? h.usdValue / totalUsd : 0;
      const len = Math.max(0, frac * circumference - 1.5);
      const dash = `${len.toFixed(2)} ${(circumference - len).toFixed(2)}`;
      const arc = `<circle
        cx="${cx}" cy="${cy}" r="${r}"
        fill="none" stroke="${h.color}" stroke-width="${stroke}"
        stroke-dasharray="${dash}" stroke-dashoffset="${(-offset).toFixed(2)}"
        transform="rotate(-90 ${cx} ${cy})"
      ><title>${escapeHtml(h.symbol)}: ${h.weightPct}% (${fmtUsd(h.usdValue)})</title></circle>`;
      offset += frac * circumference;
      return arc;
    })
    .join('');

  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Portfolio Allocation Donut">
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(148,163,184,0.14)" stroke-width="${stroke}" />
    ${arcs}
    <text x="${cx}" y="${cy - 4}" text-anchor="middle" fill="#94A3B8" font-size="10.5" font-weight="600">TOTAL USD</text>
    <text x="${cx}" y="${cy + 15}" text-anchor="middle" fill="#F8FAFC" font-size="14" font-weight="800">${escapeHtml(
      totalUsd >= 1000 ? `$${(totalUsd / 1000).toFixed(1)}k` : fmtUsd(totalUsd)
    )}</text>
  </svg>`;
}

function renderHealthGaugeSvg(score, grade, label) {
  const size = 166;
  const cx = size / 2;
  const cy = size / 2;
  const r = 60;
  const circumference = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, Number(score || 0)));
  const progress = (clamped / 100) * circumference;

  const color = clamped >= 75 ? '#14F195' : clamped >= 50 ? '#38BDF8' : clamped >= 35 ? '#FBBF24' : '#F87171';

  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Diversification Health Gauge">
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(148,163,184,0.14)" stroke-width="14" />
    <circle
      cx="${cx}" cy="${cy}" r="${r}" fill="none"
      stroke="${color}" stroke-width="14" stroke-linecap="round"
      stroke-dasharray="${progress.toFixed(2)} ${(circumference - progress).toFixed(2)}"
      transform="rotate(-90 ${cx} ${cy})"
    />
    <text x="${cx}" y="${cy - 10}" text-anchor="middle" fill="${color}" font-size="25" font-weight="800">${clamped}</text>
    <text x="${cx}" y="${cy + 9}" text-anchor="middle" fill="#F8FAFC" font-size="12" font-weight="700">Grade ${escapeHtml(grade)}</text>
    <text x="${cx}" y="${cy + 25}" text-anchor="middle" fill="#94A3B8" font-size="9.5">${escapeHtml(label)}</text>
  </svg>`;
}

// API Calls
async function apiFetch(url, options = {}) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

// Navigation
function setActiveTab(tab) {
  const valid = ['xray', 'baskets', 'blinks'].includes(tab) ? tab : 'xray';
  state.activeTab = valid;

  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === valid);
  });
  document.querySelectorAll('.view-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `view-${valid}`);
  });

  const url = new URL(window.location.href);
  url.searchParams.set('tab', valid);
  window.history.replaceState({}, '', url);

  if (valid === 'blinks') {
    loadBlinkStudio(state.blinkSlug);
  }
}

// Market & Status
async function loadMarketAndBaskets() {
  const [marketData, basketsData] = await Promise.all([
    apiFetch('/api/market'),
    apiFetch('/api/baskets')
  ]);

  state.market = marketData;
  state.baskets = basketsData.baskets || [];

  const sol = (marketData.tokens || []).find((t) => t.symbol === 'SOL');
  if (sol) {
    document.getElementById('solTickerPrice').textContent = fmtUsd(sol.priceUsd);
    const deltaEl = document.getElementById('solTickerDelta');
    deltaEl.textContent = fmtSignedPct(sol.change24h);
    deltaEl.className = `ticker-delta ${sol.change24h >= 0 ? 'pos' : 'neg'}`;

    document.getElementById('sol7dDelta').textContent = `${fmtSignedPct(sol.change7d)} (7d)`;
    const chartPts = (marketData.solChart7d || []).map((p) => p.price);
    document.getElementById('solMiniSparkline').innerHTML = renderSparklineSvg(chartPts, {
      width: 360,
      height: 44,
      color: sol.change7d >= 0 ? '#14F195' : '#F87171'
    });
  }

  updateKeyDrawerStatus(marketData.coingeckoStatus);
  renderBasketsGrid();
  renderBlinkBasketPills();
  await updateBudgetSimulation();
}

// View 1: Wallet X-Ray
async function loadWalletXray(walletIdOrAddress) {
  state.activeWalletId = walletIdOrAddress;
  document.querySelectorAll('.sample-row .chip').forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.sample === walletIdOrAddress);
  });

  const scanBtn = document.getElementById('scanWalletBtn');
  scanBtn.textContent = 'Scanning…';
  scanBtn.disabled = true;

  try {
    const data = await apiFetch(`/api/xray?wallet=${encodeURIComponent(walletIdOrAddress)}`);
    state.xrayData = data;
    renderWalletXray(data);
  } catch (err) {
    document.getElementById('xraySourceBadge').textContent = `Error: ${err.message}`;
  } finally {
    scanBtn.textContent = 'Scan Wallet';
    scanBtn.disabled = false;
  }
}

function renderWalletXray(data) {
  const { wallet, summary, holdings, recommendations, marketSource } = data;

  document.getElementById('xraySourceBadge').textContent =
    wallet.source === 'solana-rpc-live'
      ? `Source: Live Solana RPC + ${marketSource}`
      : `Source: ${wallet.label} + ${marketSource}`;

  document.getElementById('walletMetaLine').textContent =
    wallet.rpcNotice || wallet.persona || `Address: ${wallet.address}`;

  // KPIs
  document.getElementById('kpiTotalUsd').textContent = fmtUsd(summary.totalUsd);
  document.getElementById('kpiTotalSol').textContent = `${summary.totalSolEquivalent} SOL equiv · 24h ${fmtSignedPct(
    summary.portfolioChange24h
  )}`;

  document.getElementById('kpiDivScore').textContent = summary.diversificationScore;
  const gradeEl = document.getElementById('kpiHealthGrade');
  gradeEl.textContent = summary.healthGrade;
  gradeEl.className = `grade-pill ${
    summary.diversificationScore >= 72
      ? 'tone-good'
      : summary.diversificationScore >= 50
        ? 'tone-info'
        : 'tone-warn'
  }`;
  document.getElementById('kpiDivSub').textContent = `Effective assets: ${summary.effectiveAssets} · Top 1: ${
    summary.top1Symbol || '—'
  } (${summary.top1Pct}%)`;

  document.getElementById('kpiVolScore').textContent = summary.longTailVolatilityScore;
  const volTierEl = document.getElementById('kpiVolTier');
  volTierEl.textContent = summary.volatilityTier;
  volTierEl.className = `tier-pill ${riskTone(summary.volatilityTier)}`;
  document.getElementById('kpiVolSub').textContent = `Long-tail share: ${summary.longTailPct}% · Stables: ${summary.stablePct}%`;

  document.getElementById('kpiFdvMultiple').textContent = `${summary.weightedFdvMultiple.toFixed(2)}x`;
  const fdvTierEl = document.getElementById('kpiFdvTier');
  fdvTierEl.textContent = summary.dilutionTier;
  fdvTierEl.className = `tier-pill ${riskTone(summary.dilutionTier)}`;
  document.getElementById('kpiFdvSub').textContent =
    summary.highDilutionHoldings.length > 0
      ? `Flagged: ${summary.highDilutionHoldings.map((h) => h.symbol).join(', ')}`
      : 'Low uncirculated supply overhang';

  // Charts
  document.getElementById('donutChartContainer').innerHTML = renderDonutSvg(holdings, summary.totalUsd);
  document.getElementById('healthGaugeContainer').innerHTML = renderHealthGaugeSvg(
    summary.diversificationScore,
    summary.healthGrade,
    summary.healthLabel
  );

  document.getElementById('allocationLegend').innerHTML = (holdings || [])
    .slice(0, 6)
    .map(
      (h) => `<div class="legend-item">
        <span class="legend-left">
          <span class="legend-swatch" style="background:${escapeHtml(h.color)}"></span>
          <strong>${escapeHtml(h.symbol)}</strong>
        </span>
        <span>${h.weightPct}%</span>
      </div>`
    )
    .join('');

  // Consumer Recommendations
  document.getElementById('recommendationsList').innerHTML = (recommendations || [])
    .map(
      (rec) => `<div class="rec-item">
        <h4>${escapeHtml(rec.title)}</h4>
        <p>${escapeHtml(rec.detail)}</p>
        ${
          rec.suggestedBasket
            ? `<button class="rec-link" data-jump-basket="${escapeHtml(rec.suggestedBasket)}" type="button">Explore matching SolPack Basket →</button>`
            : ''
        }
      </div>`
    )
    .join('');

  document.querySelectorAll('[data-jump-basket]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedBasketSlug = btn.dataset.jumpBasket;
      state.blinkSlug = btn.dataset.jumpBasket;
      renderBasketsGrid();
      updateBudgetSimulation();
      setActiveTab('baskets');
    });
  });

  // Holdings table
  document.getElementById('holdingsCountLabel').textContent = `${holdings.length} SPL / SOL assets`;
  document.getElementById('holdingsTableBody').innerHTML =
    holdings.length === 0
      ? `<tr><td colspan="6" class="muted">No priced SPL balances found for this wallet.</td></tr>`
      : holdings
          .slice(0, 8)
          .map(
            (h) => `<tr>
              <td>
                <div class="asset-cell">
                  <span class="asset-dot" style="background:${escapeHtml(h.color)}"></span>
                  <div>
                    <div class="asset-sym">${escapeHtml(h.symbol)}</div>
                    <div class="asset-sub">${h.weightPct}% · ${h.amount.toLocaleString('en-US', {
                      maximumFractionDigits: 3
                    })}</div>
                  </div>
                </div>
              </td>
              <td class="num">${fmtUsd(h.priceUsd)}</td>
              <td class="num ${h.change24h >= 0 ? 'pos' : 'neg'}">${fmtSignedPct(h.change24h)}</td>
              <td class="num"><strong>${fmtUsd(h.usdValue)}</strong></td>
              <td class="num">${h.fdvMultiple.toFixed(2)}x</td>
              <td><span class="signal-pill ${toneClass(h.riskTag?.tone)}">${escapeHtml(
                h.riskTag?.label || 'Core'
              )}</span></td>
            </tr>`
          )
          .join('');
}

// View 2: Curated Theme Baskets
function renderBasketsGrid() {
  const grid = document.getElementById('basketsCardsGrid');
  grid.innerHTML = state.baskets
    .map((b) => {
      const isSelected = b.slug === state.selectedBasketSlug;
      return `<button class="basket-card ${isSelected ? 'active' : ''}" data-basket="${escapeHtml(
        b.slug
      )}" type="button">
        <div class="basket-card-top">
          <span class="basket-name">${escapeHtml(b.name)}</span>
          <span class="tier-pill ${riskTone(b.riskTier)}">${escapeHtml(b.riskTier)}</span>
        </div>
        <div class="basket-tagline">${escapeHtml(b.tagline)}</div>
        <div class="basket-metrics">
          <span class="basket-ret7 ${b.weightedChange7d >= 0 ? 'pos' : 'neg'}">${fmtSignedPct(
            b.weightedChange7d
          )} <small class="muted">7d</small></span>
          <span class="basket-ret24">24h ${fmtSignedPct(b.weightedChange24h)} · ${b.weightedFdvMultiple}x FDV</span>
        </div>
        <div>${renderSparklineSvg(b.compositeSparkline, {
          width: 240,
          height: 44,
          color: b.accent
        })}</div>
        <div class="basket-weights-strip">
          ${b.constituents
            .map((c) => `<span class="weight-tag">${escapeHtml(c.symbol)} ${c.weightPct}%</span>`)
            .join('')}
        </div>
      </button>`;
    })
    .join('');

  grid.querySelectorAll('.basket-card').forEach((card) => {
    card.addEventListener('click', () => {
      state.selectedBasketSlug = card.dataset.basket;
      state.blinkSlug = card.dataset.basket;
      renderBasketsGrid();
      renderBlinkBasketPills();
      updateBudgetSimulation();
    });
  });
}

async function updateBudgetSimulation() {
  const basket = state.baskets.find((b) => b.slug === state.selectedBasketSlug) || state.baskets[0];
  if (!basket) return;

  const amountForQuery =
    state.budgetCurrency === 'SOL'
      ? Number(((state.budgetAmount / (state.market?.tokens?.find((t) => t.symbol === 'SOL')?.priceUsd || 184.6))).toFixed(3))
      : state.budgetAmount;

  const sim = await apiFetch(
    `/api/baskets/${encodeURIComponent(basket.slug)}/simulate?amount=${encodeURIComponent(
      amountForQuery
    )}&currency=${encodeURIComponent(state.budgetCurrency)}`
  );

  document.getElementById('simBasketTitle').textContent = `${basket.name} — Budget Splitter`;
  const riskEl = document.getElementById('simRiskBadge');
  riskEl.textContent = basket.riskTier;
  riskEl.className = `tier-pill ${riskTone(basket.riskTier)}`;
  document.getElementById('simBasketDesc').textContent = basket.description;
  document.getElementById('simRebalanceLabel').textContent = `Rebalance: ${basket.rebalanceCadence}`;

  if (state.budgetCurrency === 'USDC') {
    document.getElementById('simBudgetPrimary').textContent = `$${sim.budgetUsd.toLocaleString('en-US', {
      maximumFractionDigits: 0
    })}`;
    document.getElementById('simBudgetEquiv').textContent = `≈ ${sim.budgetSol} SOL @ ${fmtUsd(sim.solPriceUsd)}`;
  } else {
    document.getElementById('simBudgetPrimary').textContent = `${sim.budgetSol} SOL`;
    document.getElementById('simBudgetEquiv').textContent = `≈ ${fmtUsd(sim.budgetUsd)} USDC`;
  }

  const w7 = document.getElementById('simWeighted7d');
  w7.textContent = fmtSignedPct(sim.weightedChange7d);
  w7.className = sim.weightedChange7d >= 0 ? 'pos' : 'neg';

  const d7 = document.getElementById('simProjectedDelta');
  const sign = sim.projected7dDeltaUsd >= 0 ? '+' : '-';
  d7.textContent = `${sign}${fmtUsd(Math.abs(sim.projected7dDeltaUsd))}`;
  d7.className = sim.projected7dDeltaUsd >= 0 ? 'pos' : 'neg';

  document.getElementById('simFdvMultiple').textContent = `${sim.weightedFdvMultiple}x`;

  document.getElementById('simStackedBar').innerHTML = sim.legs
    .map(
      (leg) =>
        `<div style="width:${leg.weightPct}%;background:${escapeHtml(leg.color)}" title="${escapeHtml(
          leg.symbol
        )} ${leg.weightPct}%"></div>`
    )
    .join('');

  document.getElementById('simLegsBody').innerHTML = sim.legs
    .map(
      (leg) => `<tr>
        <td>
          <div class="asset-cell">
            <span class="asset-dot" style="background:${escapeHtml(leg.color)}"></span>
            <div>
              <div class="asset-sym">${escapeHtml(leg.symbol)}</div>
              <div class="asset-sub">${escapeHtml(leg.name)}</div>
            </div>
          </div>
        </td>
        <td class="num"><strong>${leg.weightPct}%</strong></td>
        <td class="num">${fmtUsd(leg.allocationUsd)}</td>
        <td class="num">${leg.estimatedTokens.toLocaleString('en-US')} ${escapeHtml(leg.symbol)}</td>
        <td class="num">${fmtUsd(leg.priceUsd)}</td>
        <td class="num">${leg.fdvMultiple.toFixed(2)}x</td>
      </tr>`
    )
    .join('');
}

// View 3: Solana Blink Studio
function renderBlinkBasketPills() {
  const container = document.getElementById('blinkBasketPills');
  container.innerHTML = state.baskets
    .map(
      (b) => `<button class="chip ${b.slug === state.blinkSlug ? 'active' : ''}" data-blink-slug="${escapeHtml(
        b.slug
      )}" type="button">${escapeHtml(b.name)}</button>`
    )
    .join('');

  container.querySelectorAll('[data-blink-slug]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.blinkSlug = btn.dataset.blinkSlug;
      renderBlinkBasketPills();
      loadBlinkStudio(state.blinkSlug);
    });
  });
}

async function loadBlinkStudio(slug) {
  state.blinkSlug = slug;
  const [actionsJson, actionGet] = await Promise.all([
    apiFetch('/actions.json'),
    apiFetch(`/api/actions/basket/${encodeURIComponent(slug)}`)
  ]);

  state.blinkCache.actionsJson = actionsJson;
  state.blinkCache.actionGet = actionGet;

  // Populate live Blink Preview Card
  document.getElementById('blinkCardIcon').src = actionGet.icon;
  document.getElementById('blinkCardTitle').textContent = actionGet.title;
  document.getElementById('blinkCardDesc').textContent = actionGet.description;

  const presetActions = (actionGet.links?.actions || []).filter((a) => !a.parameters);
  const presetWrap = document.getElementById('blinkPresetButtons');
  presetWrap.innerHTML = presetActions
    .map((a) => {
      const m = a.href.match(/amount=([0-9.]+)/);
      const solVal = m ? m[1] : '1';
      return `<button class="blink-preset-btn" data-preset-sol="${escapeHtml(solVal)}" type="button">${escapeHtml(
        a.label
      )}</button>`;
    })
    .join('');

  presetWrap.querySelectorAll('.blink-preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('blinkCustomSolInput').value = btn.dataset.presetSol;
      executeBlinkSimulation(Number(btn.dataset.presetSol));
    });
  });

  // Auto-run a clean 1 SOL preview on load so POST inspector & Solana Pay URI are immediately testable
  await executeBlinkSimulation(Number(document.getElementById('blinkCustomSolInput').value || 1), false);
  renderBlinkInspector();
}

async function executeBlinkSimulation(amountSol, switchToPostTab = true) {
  const account = state.connectedWallet || FALLBACK_DEMO_ACCOUNT;
  const banner = document.getElementById('blinkExecutionBanner');
  banner.textContent = `Posting ${amountSol} SOL Blink order to /api/actions/basket/${state.blinkSlug}…`;

  try {
    const postPayload = await apiFetch(
      `/api/actions/basket/${encodeURIComponent(state.blinkSlug)}?amount=${encodeURIComponent(amountSol)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ account })
      }
    );
    state.blinkCache.actionPost = postPayload;
    banner.innerHTML = `<strong>Blink Tx Ready:</strong> ${escapeHtml(postPayload.message)} (Tx: <code>${escapeHtml(
      postPayload.transaction.slice(0, 22)
    )}…</code>)`;
    if (switchToPostTab) {
      state.blinkInspectorTab = 'action-post';
    }
    renderBlinkInspector();
  } catch (err) {
    banner.textContent = `Blink simulation error: ${err.message}`;
  }
}

function renderBlinkInspector() {
  document.querySelectorAll('.insp-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.insp === state.blinkInspectorTab);
  });

  const methodEl = document.getElementById('inspectorMethodBadge');
  const urlEl = document.getElementById('inspectorUrlText');
  const jsonEl = document.getElementById('inspectorJsonViewer');
  const payBox = document.getElementById('solanaPayPreviewBox');
  const payText = document.getElementById('solanaPayUriText');

  if (state.blinkInspectorTab === 'actions-json') {
    methodEl.textContent = 'GET';
    methodEl.className = 'method-pill';
    urlEl.textContent = `${window.location.origin}/actions.json`;
    payBox.hidden = true;
    jsonEl.textContent = JSON.stringify(state.blinkCache.actionsJson, null, 2);
  } else if (state.blinkInspectorTab === 'action-post') {
    methodEl.textContent = 'POST';
    methodEl.className = 'method-pill post';
    const amt = document.getElementById('blinkCustomSolInput').value || '1';
    urlEl.textContent = `${window.location.origin}/api/actions/basket/${state.blinkSlug}?amount=${amt}`;
    if (state.blinkCache.actionPost?.solanaPayUri) {
      payBox.hidden = false;
      payText.textContent = state.blinkCache.actionPost.solanaPayUri;
    } else {
      payBox.hidden = true;
    }
    jsonEl.textContent = JSON.stringify(state.blinkCache.actionPost, null, 2);
  } else {
    methodEl.textContent = 'GET';
    methodEl.className = 'method-pill';
    urlEl.textContent = `${window.location.origin}/api/actions/basket/${state.blinkSlug}`;
    payBox.hidden = !state.blinkCache.actionPost?.solanaPayUri;
    if (state.blinkCache.actionPost?.solanaPayUri) {
      payText.textContent = state.blinkCache.actionPost.solanaPayUri;
    }
    jsonEl.textContent = JSON.stringify(state.blinkCache.actionGet, null, 2);
  }
}

// Phantom / Solflare Wallet Connect
async function handleWalletConnect() {
  const btn = document.getElementById('connectWalletBtn');
  const provider = window.solana || window.solflare;

  if (!provider || typeof provider.connect !== 'function') {
    btn.textContent = 'No Wallet Ext (Sample)';
    setTimeout(() => {
      btn.textContent = 'Connect Wallet';
    }, 2400);
    return;
  }

  try {
    const resp = await provider.connect();
    const pubkey = resp?.publicKey?.toString?.() || provider.publicKey?.toString?.();
    if (pubkey) {
      state.connectedWallet = pubkey;
      btn.textContent = `${pubkey.slice(0, 4)}…${pubkey.slice(-4)}`;
      document.getElementById('walletInput').value = pubkey;
      await loadWalletXray(pubkey);
    }
  } catch {
    btn.textContent = 'Connect Cancelled';
    setTimeout(() => {
      btn.textContent = 'Connect Wallet';
    }, 2000);
  }
}

// CoinGecko API Key Drawer
function toggleKeyDrawer(open) {
  document.getElementById('keyDrawerBackdrop').hidden = !open;
  document.getElementById('keyDrawer').hidden = !open;
}

function updateKeyDrawerStatus(status) {
  if (!status) return;
  document.getElementById('drawerTierText').textContent = status.configured
    ? `${status.tier.toUpperCase()} (${status.maskedKey})`
    : 'Public (no API key required)';
  document.getElementById('drawerSourceText').textContent = status.lastDataSource || 'snapshot';
  document.getElementById('drawerTtlText').textContent = `${status.cacheTtlSec || 60}s TTL · inflight coalescing`;
  document.getElementById('keyStatusDot').classList.toggle('active', Boolean(status.configured));
}

// Event Bindings
function bindEvents() {
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => setActiveTab(btn.dataset.tab));
  });

  document.querySelector('.brand').addEventListener('click', (e) => {
    e.preventDefault();
    setActiveTab('xray');
  });

  document.getElementById('walletForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = document.getElementById('walletInput').value.trim();
    if (val) loadWalletXray(val);
  });

  document.querySelectorAll('.sample-row .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.getElementById('walletInput').value = '';
      loadWalletXray(chip.dataset.sample);
    });
  });

  document.getElementById('budgetSlider').addEventListener('input', (e) => {
    state.budgetAmount = Number(e.target.value);
    document.querySelectorAll('.quick-amounts .chip').forEach((c) => {
      c.classList.toggle('active', Number(c.dataset.budget) === state.budgetAmount);
    });
    updateBudgetSimulation();
  });

  document.querySelectorAll('.quick-amounts .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      state.budgetAmount = Number(chip.dataset.budget);
      document.getElementById('budgetSlider').value = String(state.budgetAmount);
      document.querySelectorAll('.quick-amounts .chip').forEach((c) => {
        c.classList.toggle('active', c === chip);
      });
      updateBudgetSimulation();
    });
  });

  document.querySelectorAll('.curr-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.budgetCurrency = btn.dataset.currency;
      document.querySelectorAll('.curr-btn').forEach((b) => b.classList.toggle('active', b === btn));
      updateBudgetSimulation();
    });
  });

  document.getElementById('openSelectedInBlinkBtn').addEventListener('click', () => {
    state.blinkSlug = state.selectedBasketSlug;
    renderBlinkBasketPills();
    setActiveTab('blinks');
  });

  document.getElementById('blinkExecuteCustomBtn').addEventListener('click', () => {
    const val = Number(document.getElementById('blinkCustomSolInput').value || 1);
    executeBlinkSimulation(val, true);
  });

  document.querySelectorAll('.insp-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.blinkInspectorTab = btn.dataset.insp;
      renderBlinkInspector();
    });
  });

  document.getElementById('copyActionUrlBtn').addEventListener('click', async () => {
    const actionUrl = `${window.location.origin}/api/actions/basket/${state.blinkSlug}`;
    try {
      await navigator.clipboard.writeText(actionUrl);
      document.getElementById('copyActionUrlBtn').textContent = 'Copied!';
      setTimeout(() => {
        document.getElementById('copyActionUrlBtn').textContent = 'Copy Action URL';
      }, 1500);
    } catch {
      // ignore clipboard restrictions
    }
  });

  document.getElementById('copySolanaPayBtn').addEventListener('click', async () => {
    const uri = state.blinkCache.actionPost?.solanaPayUri || '';
    if (!uri) return;
    try {
      await navigator.clipboard.writeText(uri);
      document.getElementById('copySolanaPayBtn').textContent = 'Copied URI!';
      setTimeout(() => {
        document.getElementById('copySolanaPayBtn').textContent = 'Copy Solana Pay URI';
      }, 1500);
    } catch {
      // ignore
    }
  });

  document.getElementById('connectWalletBtn').addEventListener('click', handleWalletConnect);
  document.getElementById('openKeyDrawerBtn').addEventListener('click', () => toggleKeyDrawer(true));
  document.getElementById('closeKeyDrawerBtn').addEventListener('click', () => toggleKeyDrawer(false));
  document.getElementById('keyDrawerBackdrop').addEventListener('click', () => toggleKeyDrawer(false));

  document.getElementById('coingeckoKeyForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const apiKey = document.getElementById('cgKeyInput').value.trim();
    const tier = document.getElementById('cgTierSelect').value;
    const resultEl = document.getElementById('cgKeyResult');
    resultEl.hidden = false;
    resultEl.className = 'drawer-result tone-info';
    resultEl.textContent = 'Testing CoinGecko API key in memory…';

    try {
      const data = await apiFetch('/api/test-coingecko-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey, tier })
      });
      resultEl.className = 'drawer-result tone-good';
      resultEl.textContent = data.message;
      updateKeyDrawerStatus(data.status);
      document.getElementById('cgKeyInput').value = '';
      await loadMarketAndBaskets();
    } catch (err) {
      resultEl.className = 'drawer-result tone-danger';
      resultEl.textContent = err.message;
    }
  });

  document.getElementById('clearCgKeyBtn').addEventListener('click', async () => {
    const resultEl = document.getElementById('cgKeyResult');
    const data = await apiFetch('/api/test-coingecko-key', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey: '', tier: 'public' })
    });
    resultEl.hidden = false;
    resultEl.className = 'drawer-result tone-neutral';
    resultEl.textContent = data.message;
    updateKeyDrawerStatus(data.status);
  });
}

// Bootstrap
async function init() {
  bindEvents();
  const params = new URLSearchParams(window.location.search);
  const initialTab = params.get('tab') || 'xray';
  const initialSample = params.get('sample') || 'sample-balanced';
  const initialBasket = params.get('basket') || 'solana-core-defi';
  const initialInsp = params.get('insp');

  state.selectedBasketSlug = initialBasket;
  state.blinkSlug = initialBasket;
  if (initialInsp && ['action-get', 'actions-json', 'action-post'].includes(initialInsp)) {
    state.blinkInspectorTab = initialInsp;
  }

  await loadMarketAndBaskets();
  await loadWalletXray(initialSample);
  setActiveTab(initialTab);
}

init().catch((err) => {
  console.error('SolPack initialization error:', err);
});
