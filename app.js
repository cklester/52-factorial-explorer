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
const COOLDOWN_MS = 2000;
let cooldownInterval = null;
let cooldownUntil = 0;

function updateGlobalCounter(count) {
  const el = document.getElementById('globalCounter');
  if (!el || typeof count !== 'number') return;
  const pct = count > 0 ? sci((count * 100) / Number(FACTORIALS[52])) + '%' : '0%';
  el.textContent = 'Different decks seen on this site so far: ' + count.toLocaleString() + ' of 8.07 \u00d7 10\u2076\u2077 (' + pct + ')';
  updateRateLine(count);
}

// When the site went live (first commit), for the "at this rate" estimate.
const SITE_LAUNCH = Date.parse('2026-12-01T14:06:19-05:00');

function updateRateLine(count) {
  const el = document.getElementById('rateLine');
  const elapsedSec = (Date.now() - SITE_LAUNCH) / 1000;
  if (!el || count < 1 || elapsedSec <= 0) return;
  const perSecond = count / elapsedSec;
  const years = (Number(FACTORIALS[52]) - count) / perSecond / 31557600;
  const universes = years / 1.38e10;
  el.textContent = 'At the pace this site has kept since it launched, we\u2019ll have seen every deck in about ' +
    sci(years) + ' years. That\u2019s ' + sci(universes) + ' times the age of the universe, so keep shuffling.';
  el.hidden = false;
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

function isCoolingDown() {
  return Date.now() < cooldownUntil;
}

// Disables every button that would record a deck view, and shows a countdown
// on the primary button, until the cooldown ends.
function startCooldown(ms = COOLDOWN_MS) {
  clearInterval(cooldownInterval);
  cooldownUntil = Math.max(cooldownUntil, Date.now() + ms);
  const total = cooldownUntil - Date.now();

  const buttons = document.querySelectorAll('button.track-btn');
  const randomBtn = document.getElementById('randomBtn');
  if (!randomBtn.dataset.label) randomBtn.dataset.label = randomBtn.textContent;

  buttons.forEach((btn) => {
    btn.setAttribute('aria-disabled', 'true');
    btn.style.setProperty('--cooldown-ms', total + 'ms');
    btn.classList.remove('cooling');
    void btn.offsetWidth; // restart the drain animation
    btn.classList.add('cooling');
  });

  const tick = () => {
    const left = cooldownUntil - Date.now();
    if (left <= 0) {
      clearInterval(cooldownInterval);
      buttons.forEach((btn) => {
        btn.removeAttribute('aria-disabled');
        btn.classList.remove('cooling');
      });
      randomBtn.textContent = randomBtn.dataset.label;
      hideSlowDown();
      return;
    }
    randomBtn.textContent = 'Next deck in ' + (left / 1000).toFixed(1) + 's';
  };

  tick();
  cooldownInterval = setInterval(tick, 100);
}

// --- "Slow down!" joke for impatient clickers ---------------------------
const DECK_COUNT = Number(FACTORIALS[52]); // ~8.07e67
const AGE_OF_UNIVERSE_YEARS = 1.38e10;
const SECONDS_PER_YEAR = 31557600;
const CLICK_WINDOW_MS = COOLDOWN_MS;
let recentClicks = [];
let slowDownShown = false; // only one message at a time
let slowDownHideAt = 0;     // earliest time the current message may disappear
let slowDownTimer = null;
let decksSeenThisVisit = 0;

// Called when the cooldown ends. The message stays up until it has been
// visible long enough to read, even if the cooldown is already over.
function hideSlowDown() {
  if (!slowDownShown) return;
  clearTimeout(slowDownTimer);
  const wait = slowDownHideAt - Date.now();
  if (wait > 0) {
    slowDownTimer = setTimeout(hideSlowDown, wait);
    return;
  }
  slowDownShown = false;
  document.getElementById('slowDownMsg').classList.remove('show');
}

// Roughly 15 characters a second, with a 5-second floor.
function readingTimeMs(text) {
  return Math.max(5000, text.length * 65);
}

function noteClick() {
  const now = Date.now();
  recentClicks.push(now);
  recentClicks = recentClicks.filter((t) => now - t <= CLICK_WINDOW_MS);
}

function superscript(n) {
  const map = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  return String(n).split('').map((c) => map[c]).join('');
}

function sci(x) {
  const exp = Math.floor(Math.log10(x));
  const mantissa = x / 10 ** exp;
  return mantissa.toFixed(1) + ' × 10' + superscript(exp);
}

function tooFast() {
  if (slowDownShown || recentClicks.length < 2) return;
  slowDownShown = true;
  const span = (recentClicks[recentClicks.length - 1] - recentClicks[0]) / 1000;
  const rate = Math.max((recentClicks.length - 1) / Math.max(span, 0.1), 0.5);
  const years = DECK_COUNT / rate / SECONDS_PER_YEAR;
  const universes = years / AGE_OF_UNIVERSE_YEARS;
  const rateText = rate >= 10 ? Math.round(rate) : rate.toFixed(1);

  const lines = [
    'Slow down! At ' + rateText + ' clicks a second, you’d see every possible deck in just ' + sci(years) + ' years.',
    'Whoa there! At this pace, finishing all 52! decks takes ' + sci(universes) + ' times the age of the universe.',
    'Easy, speedy! ' + rateText + ' clicks/sec → done in only ' + sci(years) + ' years. Not decades. Not centuries. Not millennia.',
    'Patience! Even clicking this fast, the last stars will burn out (about 10¹⁴ years from now) ' + sci(years / 1e14) + ' times over before you see them all.',
    'Leave some for the rest of us! There are only ' + sci(DECK_COUNT) + ' decks to go around.',
    'Hey, deck hog! Other people want to discover unseen decks too.',
    'Save some shuffles for everyone else! You’ve already seen ' + sci(decksSeenThisVisit / DECK_COUNT * 100) + '% of them this visit.',
    'Easy there, hoarder! Even if all 8 billion people on Earth clicked this fast, it’d still take ' + sci(years / 8e9) + ' years.'
  ];

  const el = document.getElementById('slowDownMsg');
  // Start at a random line so returning visitors don't always see the same one first.
  const current = Number(el.dataset.line ?? Math.floor(Math.random() * lines.length) - 1);
  const next = (current + 1) % lines.length;
  el.dataset.line = next;
  el.textContent = lines[next];
  el.classList.add('show');
  slowDownHideAt = Date.now() + readingTimeMs(lines[next]);
  if (!isCoolingDown()) hideSlowDown();
}

function blockedByCooldown() {
  noteClick();
  if (!isCoolingDown()) return false;
  tooFast();
  return true;
}

async function recordView(seedStr, source = 'generator') {
  if (isCoolingDown()) return;
  startCooldown();
  decksSeenThisVisit += 1;

  const banner = document.getElementById('statusBanner');
  banner.className = 'status-banner';
  banner.textContent = 'Checking whether anyone has seen this deck…';

  const seenList = JSON.parse(localStorage.getItem('seen_decks') || '[]');
  const alreadyViewed = seenList.includes(seedStr);

  try {
    const res = await fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ seed: seedStr, alreadyViewed, source })
    });

    if (res.status === 429) {
      startCooldown(COOLDOWN_MS);
      banner.className = 'status-banner cooldown';
      banner.innerHTML = '<strong>Too many lookups at once, so this one wasn’t counted.</strong><span class="sub">Give it a moment, then press “Look up this number.”</span>';
      return;
    }

    const data = await res.json();
    if (!res.ok) {
      banner.textContent = data.error || 'Couldn’t check this deck right now.';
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
      sourceNote = ' <em>(dealt from a real deck, says whoever entered it)</em>';
    } else if (data.viaReverse) {
      sourceNote = ' <em>(arranged by hand on the Find-your-number page)</em>';
    }

    if (data.isFirstEver) {
      banner.className = 'status-banner first-ever';
      banner.innerHTML = '<strong>Nobody on this site has seen this deck before you.</strong>' + sourceNote + '<span class="sub">And with 52! possible orders, almost certainly nobody anywhere has held a deck in this order either.</span>';
    } else {
      const plural = data.views === 1 ? 'time' : 'times';
      banner.innerHTML = '<strong>Seen ' + data.views.toLocaleString() + ' ' + plural + ' on this site.</strong>' + sourceNote + '<span class="sub">Press Shuffle for a deck nobody has seen.</span>';
    }
  } catch (e) {
    banner.textContent = 'Couldn’t reach the counter, so this view wasn’t recorded.';
  }
}

function renderDeck(seedStr, shouldTrack = false, source = 'generator') {
  const errorEl = document.getElementById('errorMsg');
  const cleaned = seedStr.replace(/[\s,_]/g, '');

  if (!/^\d+$/.test(cleaned)) {
    errorEl.textContent = 'That doesn’t look like a whole number. Use digits only (spaces and commas are fine).';
    return false;
  }

  const seed = BigInt(cleaned);
  if (seed < 0n || seed > MAX_SEED) {
    errorEl.textContent = 'That’s too big. The largest deck number is ' + MAX_SEED.toString() + '.';
    return false;
  }

  currentCanonicalSeed = seed.toString();
  errorEl.textContent = '';
  history.replaceState(null, '', window.location.pathname + '#seed=' + currentCanonicalSeed);
  const howLink = document.getElementById('deckHowLink');
  if (howLink) howLink.href = 'how.html?seed=' + currentCanonicalSeed;

  const deck = seedToDeck(seed);
  const grid = document.getElementById('deckGrid');
  grid.innerHTML = deck.map((card) =>
    '<div class="card ' + card.color + '">' + card.label + '</div>'
  ).join('');

  if (shouldTrack) {
    recordView(currentCanonicalSeed, source);
  } else {
    const banner = document.getElementById('statusBanner');
    banner.className = 'status-banner';
    banner.innerHTML = '<strong>Preview only.</strong><span class="sub">When you’re done typing, press <strong>Look up this number</strong> (or Enter) to see whether anyone has seen this deck.</span>';
  }
  return true;
}

function checkCurrentSeed() {
  if (blockedByCooldown()) return;
  const input = document.getElementById('seedInput');
  renderDeck(input.value, true, 'manual');
}

function setPreset(type) {
  if (blockedByCooldown()) return;
  const input = document.getElementById('seedInput');
  if (type === '0') input.value = '0';
  if (type === 'max') input.value = MAX_SEED.toString();
  if (type === 'seconds') input.value = '435494880000000000';
  if (type === 'earth') input.value = (133n * 10n ** 48n).toString(); // ~1.33 × 10^50 atoms
  renderDeck(input.value, true, 'preset');
}

function randomSeed() {
  if (blockedByCooldown()) return;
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
  alert('Link copied. It opens this exact deck.');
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
