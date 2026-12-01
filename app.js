const SUITS = [
  { sym: '\u2660', color: 'black' },
  { sym: '\u2665', color: 'red' },
  { sym: '\u2663', color: 'black' },
  { sym: '\u2666', color: 'red' }
];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

const FACTORIALS = [1n];
for (let i = 1n; i <= 52n; i++) {
  FACTORIALS.push(FACTORIALS[FACTORIALS.length - 1] * i);
}
const MAX_SEED = FACTORIALS[52] - 1n;

let currentCanonicalSeed = '0';
let cooldownInterval = null;
let lastLookupTime = 0;

function updateGlobalCounter(count) {
  const el = document.getElementById('globalCounter');
  if (!el || typeof count !== 'number') return;
  el.textContent = 'Unique decks discovered on SoManyDecks.com: ' + count.toLocaleString() + ' out of 8.07 \u00d7 10\u2076\u2077 (0.0000000000000000000000000000000000000000000000000000000000000001%)';
}

function buildBaseDeck() {
  const deck = [];
  for (const s of SUITS) {
    for (const r of RANKS) {
      deck.push({ label: r + s.sym, color: s.color });
    }
  }
  return deck;
}

function seedToDeck(seed) {
  const pool = buildBaseDeck();
  const result = [];
  let remainder = seed;
  for (let i = 51; i >= 0; i--) {
    const fact = FACTORIALS[i];
    const index = Number(remainder / fact);
    remainder = remainder % fact;
    result.push(pool.splice(index, 1)[0]);
  }
  return result;
}

function startCooldownBanner(remainingSec = 10) {
  clearInterval(cooldownInterval);
  let secondsLeft = Math.max(1, Math.ceil(remainingSec));
  const banner = document.getElementById('statusBanner');
  banner.className = 'status-banner cooldown';

  const updateText = () => {
    if (secondsLeft <= 0) {
      clearInterval(cooldownInterval);
      banner.className = 'status-banner';
      banner.innerHTML = '<strong>Ready to record again.</strong><span class="sub">Click "Check &amp; Record Deck" to log the deck currently displayed below.</span>';
      return;
    }
    banner.innerHTML = '<strong>Slow down &mdash; cooldown active (' + secondsLeft + 's remaining, max 1 lookup every 10 seconds).</strong><span class="sub">Your cards below updated instantly, but global view tracking is paused briefly to prevent spam.</span>';
    secondsLeft -= 1;
  };

  updateText();
  cooldownInterval = setInterval(updateText, 1000);
}

async function recordView(seedStr, source = 'generator') {
  const now = Date.now();
  const elapsed = now - lastLookupTime;

  if (lastLookupTime > 0 && elapsed < 10000) {
    startCooldownBanner((10000 - elapsed) / 1000);
    return;
  }

  lastLookupTime = now;
  clearInterval(cooldownInterval);

  const banner = document.getElementById('statusBanner');
  banner.className = 'status-banner';
  banner.textContent = 'Checking global view history...';

  const seenList = JSON.parse(localStorage.getItem('seen_decks') || '[]');
  const alreadyViewed = seenList.includes(seedStr);

  try {
    const res = await fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ seed: seedStr, alreadyViewed, source })
    });

    if (res.status === 429) {
      startCooldownBanner(10);
      return;
    }

    const data = await res.json();
    if (!res.ok) {
      banner.textContent = data.error || 'Unable to verify deck history.';
      return;
    }

    if (typeof data.totalUnique === 'number') {
      updateGlobalCounter(data.totalUnique);
    }

    if (!alreadyViewed) {
      seenList.push(seedStr);
      if (seenList.length > 500) seenList.shift();
      localStorage.setItem('seen_decks', JSON.stringify(seenList));
    }

    let sourceNote = '';
    if (data.isPhysical) {
      sourceNote = ' <em>(Self-reported real physical shuffle via Reverse Lookup)</em>';
    } else if (data.viaReverse) {
      sourceNote = ' <em>(Sequence arranged via Reverse Lookup)</em>';
    }

    if (data.isFirstEver) {
      banner.className = 'status-banner first-ever';
      banner.innerHTML = '<strong>You are the only person on this site to have ever seen this deck configuration!</strong>' + sourceNote + '<span class="sub">Given 52! possibilities, it is also virtually certain no human has ever shuffled this exact order in physical reality.</span>';
    } else {
      const plural = data.views === 1 ? 'time' : 'times';
      banner.innerHTML = '<strong>Viewed ' + data.views.toLocaleString() + ' ' + plural + ' on this site.</strong>' + sourceNote + '<span class="sub">Try generating a random 226-bit seed to discover a configuration no one has ever seen.</span>';
    }
  } catch (e) {
    banner.textContent = 'Offline mode: view counter unavailable.';
  }
}

function renderDeck(seedStr, shouldTrack = false, source = 'generator') {
  const errorEl = document.getElementById('errorMsg');
  const cleaned = seedStr.replace(/[\s,_]/g, '');

  if (!/^\d+$/.test(cleaned)) {
    errorEl.textContent = 'Please enter a valid positive whole number.';
    return false;
  }

  const seed = BigInt(cleaned);
  if (seed < 0n || seed > MAX_SEED) {
    errorEl.textContent = 'Number must be between 0 and ' + MAX_SEED.toString() + '.';
    return false;
  }

  currentCanonicalSeed = seed.toString();
  errorEl.textContent = '';
  history.replaceState(null, '', window.location.pathname + '#seed=' + currentCanonicalSeed);

  const deck = seedToDeck(seed);
  const grid = document.getElementById('deckGrid');
  grid.innerHTML = deck.map((card, idx) =>
    '<div class="card ' + card.color + '">' + card.label + '<span>#' + (idx + 1) + '</span></div>'
  ).join('');

  if (shouldTrack) {
    recordView(currentCanonicalSeed, source);
  } else {
    clearInterval(cooldownInterval);
    const banner = document.getElementById('statusBanner');
    banner.className = 'status-banner';
    banner.innerHTML = '<strong>Previewing deck locally.</strong><span class="sub">Click <strong>"Check &amp; Record Deck"</strong> when you are finished typing to check if anyone has ever seen it.</span>';
  }
  return true;
}

function checkCurrentSeed() {
  const input = document.getElementById('seedInput');
  renderDeck(input.value, true, 'manual');
}

function setPreset(type) {
  const input = document.getElementById('seedInput');
  if (type === '0') input.value = '0';
  if (type === 'max') input.value = MAX_SEED.toString();
  if (type === 'seconds') input.value = '435494880000000000';
  if (type === 'atoms') input.value = (10n ** 80n % FACTORIALS[52]).toString();
  renderDeck(input.value, true, 'preset');
}

function randomSeed() {
  const bytes = new Uint8Array(29);
  let candidate;
  do {
    crypto.getRandomValues(bytes);
    candidate = 0n;
    for (const b of bytes) {
      candidate = (candidate << 8n) | BigInt(b);
    }
  } while (candidate > MAX_SEED);

  const input = document.getElementById('seedInput');
  input.value = candidate.toString();
  renderDeck(input.value, true, 'random');
}

function copyLink() {
  navigator.clipboard.writeText(window.location.href);
  alert('Direct link to this exact deck copied!');
}

document.getElementById('seedInput').addEventListener('input', (e) => {
  renderDeck(e.target.value, false);
});

document.getElementById('seedInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    checkCurrentSeed();
  }
});

fetch('/api/stats')
  .then((r) => r.json())
  .then((d) => updateGlobalCounter(d.totalUnique))
  .catch(() => {});

const urlParams = new URLSearchParams(window.location.search);
const srcParam = urlParams.get('src');
const initialSource = (srcParam === 'physical' || srcParam === 'reverse') ? srcParam : 'link';
const hashMatch = window.location.hash.match(/seed=(\d+)/);

if (hashMatch) {
  document.getElementById('seedInput').value = hashMatch[1];
  renderDeck(hashMatch[1], true, initialSource);
} else {
  randomSeed();
}
