// ─── Site Detection ───────────────────────────────────────────────
const IS_NOBROKER    = location.hostname.includes('nobroker.in');
const IS_MAGICBRICKS = location.hostname.includes('magicbricks.com');

// ─── State ────────────────────────────────────────────────────────
let API_KEY = '';
let OFFICES = [];
const coordCache = {};
const processed  = new WeakSet();

// ─── Init ─────────────────────────────────────────────────────────
chrome.storage.local.get(['apiKey', 'offices'], (data) => {
  if (!data.apiKey || !data.offices?.length) {
    console.log('[CommuteFit] ❌ No API key or offices saved. Open the extension popup and save.');
    return;
  }
  API_KEY = data.apiKey;
  OFFICES = data.offices;
  console.log('[CommuteFit] ✅ Loaded', OFFICES.length, 'offices:');
  OFFICES.forEach((o, i) => console.log(`  ${i+1}. ${o.name} → "${o.address}"`));
  verifyOffices();
  observeAndInject();
});

// ─── Verify office geocoding ──────────────────────────────────────
async function verifyOffices() {
  console.log('[CommuteFit] 🔍 Verifying office geocoding...');
  for (const office of OFFICES) {
    try {
      const coords = await geocode(office.address);
      console.log(`[CommuteFit] ✅ "${office.name}" → lat:${coords.lat.toFixed(4)}, lng:${coords.lng.toFixed(4)}`);
    } catch(e) {
      console.error(`[CommuteFit] ❌ "${office.name}" FAILED: ${e.message}`);
    }
  }
}

// ─── Observe DOM — aggressive multi-strategy ─────────────────────
function observeAndInject() {
  injectAll();

  // 1. MutationObserver with debounce
  let timer;
  const observer = new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(injectAll, 400);
  });
  observer.observe(document.body, { childList: true, subtree: true });

  // 2. Polling fallback — catches cards missed by observer (infinite scroll)
  setInterval(injectAll, 2000);
}

function injectAll() {
  const selector = IS_NOBROKER ? 'article[aria-label="article"]' : '.mb-srp__card';
  document.querySelectorAll(selector).forEach(card => {
    if (processed.has(card)) return;
    processed.add(card);
    processCard(card);
  });
}

// ─── Extract address ──────────────────────────────────────────────
function extractAddress(card) {
  if (IS_NOBROKER) {
    // Full address line below title e.g. "Adarsh Palm Retreat  Near Intel Campus, Sarjapur..."
    const addrEl = card.querySelector(
      '[class*="text-gray-light"][class*="overflow-hidden"], ' +
      '[class*="overflow-ellipsis"][class*="whitespace-nowrap"], ' +
      '[class*="mt-0.5p"][class*="overflow-hidden"]'
    );
    if (addrEl) {
      const txt = addrEl.innerText.trim().replace(/\s+/g, ' ');
      if (txt.length > 5) {
        // Append Bangalore if missing
        return txt.toLowerCase().includes('bangalore') ? txt : txt + ', Bangalore';
      }
    }
    // Fallback: title "X BHK ... In Locality, City"
    const titleEl = card.querySelector('span[title], [itemprop="description"]');
    if (titleEl) {
      const title = (titleEl.getAttribute('title') || titleEl.innerText).trim();
      const match = title.match(/\bIn\s+(.+)$/i);
      if (match) return match[1].trim() + ', Bangalore';
    }
    return null;
  }

  if (IS_MAGICBRICKS) {
    const societyEl = card.querySelector('.mb-srp__card__society');
    const titleEl   = card.querySelector('h2.mb-srp__card--title');
    if (societyEl) {
      const txt = societyEl.innerText.trim().split('\n')[0].trim();
      return txt.toLowerCase().includes('bangalore') ? txt : txt + ', Bangalore';
    }
    if (titleEl) {
      const match = titleEl.innerText.trim().match(/\bin\s+(.+)$/i);
      if (match) return match[1].trim();
    }
    return null;
  }
}

// ─── Process one card ─────────────────────────────────────────────
async function processCard(card) {
  const rawAddr = extractAddress(card);
  if (!rawAddr || rawAddr.length < 5) {
    console.log('[CommuteFit] ⚠️ Could not extract address from card');
    return;
  }
  console.log('[CommuteFit] 📍 Property:', rawAddr);

  const badge = createBadge();
  const insertTarget = IS_NOBROKER ? (card.querySelector('section') || card) : card;
  insertTarget.appendChild(badge);

  try {
    const propCoords = await geocode(rawAddr);
    console.log(`[CommuteFit] 📌 Coords → lat:${propCoords.lat.toFixed(4)}, lng:${propCoords.lng.toFixed(4)}`);

    const results = await Promise.all(
      OFFICES.map(async (office) => {
        const offCoords = await geocode(office.address);
        const route     = await getRoute(offCoords, propCoords);
        // Sanity check — reject routes over 3 hours (likely bad geocode)
        if (route.duration > 10800) throw new Error(`Unrealistic route for ${office.name} (${route.durationText}) — address may be ambiguous`);
        console.log(`[CommuteFit] 🚗 ${office.name} → ${route.durationText} · ${route.distanceText}`);
        return { office, route };
      })
    );
    renderBadge(badge, results);
  } catch(e) {
    console.error('[CommuteFit] ❌', e.message);
    badge.innerHTML = `<div class="cf-error">⚠️ ${e.message}</div>`;
  }
}

// ─── Badge UI ─────────────────────────────────────────────────────
function createBadge() {
  const el = document.createElement('div');
  el.className = 'cf-badge cf-loading';
  el.innerHTML = `<div class="cf-spinner"></div><span>Loading commutes…</span>`;
  return el;
}

function renderBadge(badge, results) {
  const score      = groupScore(results.map(r => r.route.duration));
  const scoreClass = score >= 70 ? 'cf-great' : score >= 45 ? 'cf-ok' : 'cf-bad';
  const scoreLabel = score >= 70 ? '✅ Great' : score >= 45 ? '🟡 Decent' : '❌ Tough';

  badge.className = 'cf-badge';
  badge.innerHTML = `
    <div class="cf-header">
      <span class="cf-title">🏠 CommuteFit</span>
      <span class="cf-score ${scoreClass}">${score}/100 · ${scoreLabel}</span>
    </div>
    <div class="cf-rows">
      ${results.map(({ office, route }) => `
        <div class="cf-row">
          <span class="cf-dot" style="background:${office.color}"></span>
          <span class="cf-name">${office.name}</span>
          <span class="cf-time">${route.durationText}</span>
          <span class="cf-dist">${route.distanceText}</span>
        </div>
      `).join('')}
    </div>`;
}

// ─── Scoring ──────────────────────────────────────────────────────
function groupScore(durations) {
  const mins = durations.map(d => d / 60);
  const avg  = mins.reduce((a, b) => a + b, 0) / mins.length;
  const max  = Math.max(...mins);
  return Math.min(100, Math.max(0, Math.round(100 - avg * 1.5 - max * 0.5)));
}

// ─── API via background (avoids CORS) ────────────────────────────
function geocode(address) {
  if (coordCache[address]) {
    console.log(`[CommuteFit] 💾 Cache: "${address}"`);
    return Promise.resolve(coordCache[address]);
  }
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ type: 'GEOCODE', address, apiKey: API_KEY }, res => {
      if (chrome.runtime.lastError) return reject(new Error(chrome.runtime.lastError.message));
      if (!res?.ok) return reject(new Error(res?.error || 'Geocode failed'));
      coordCache[address] = res.data;
      resolve(res.data);
    });
  });
}

function getRoute(origin, dest) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ type: 'ROUTE', origin, dest, apiKey: API_KEY }, res => {
      if (chrome.runtime.lastError) return reject(new Error(chrome.runtime.lastError.message));
      if (!res?.ok) return reject(new Error(res?.error || 'Route failed'));
      resolve(res.data);
    });
  });
}