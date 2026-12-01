// "How it works" page: walks through turning a number into a deck, first for
// a 4-card deck, then for the full 52 using the same numbering as the
// Shuffle page.
(function () {
  const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const SUITS = [
    { sym: '♠', color: 'black' },
    { sym: '♥', color: 'red' },
    { sym: '♣', color: 'black' },
    { sym: '♦', color: 'red' }
  ];

  // Same sorted order as app.js: spades A-K, then hearts, clubs, diamonds.
  const FULL_DECK = [];
  for (const s of SUITS) for (const r of RANKS) FULL_DECK.push({ label: r + s.sym, color: s.color });

  // The 4-card example: A♠ 2♥ 3♣ 4♦ (matches the small-deck explorer).
  const SMALL_DECK = [0, 1, 2, 3].map((i) => ({ label: RANKS[i] + SUITS[i].sym, color: SUITS[i].color }));

  const FACT = [1n];
  for (let i = 1n; i <= 52n; i++) FACT.push(FACT[FACT.length - 1] * i);
  const MAX_SEED = FACT[52] - 1n;

  const $ = (id) => document.getElementById(id);

  function withCommas(big) {
    return big.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function superscript(n) {
    const map = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
    return String(n).split('').map((c) => map[c]).join('');
  }

  // Exact with commas while short; otherwise scientific plus the digit count.
  function fmt(big) {
    const s = big.toString();
    if (s.length <= 15) return withCommas(big);
    const mantissa = s[0] + '.' + s.slice(1, 3);
    return mantissa + ' × 10' + superscript(s.length - 1) + ' <span class="hw-digits">(' + s.length + ' digits)</span>';
  }

  function chip(card, cls) {
    return '<span class="mini-card ' + card.color + (cls ? ' ' + cls : '') + '">' + card.label + '</span>';
  }

  // Runs the steps and reports each one.
  function steps(seed, deck) {
    const pool = deck.slice();
    const out = [];
    let rest = seed;
    for (let i = deck.length - 1; i >= 0; i--) {
      const q = rest / FACT[i];
      const r = rest % FACT[i];
      out.push({ number: rest, k: i, skip: Number(q), remainder: r, pool: pool.slice(), card: pool[Number(q)] });
      pool.splice(Number(q), 1);
      rest = r;
    }
    return out;
  }

  // --- 4-card walkthrough -------------------------------------------------
  const range = $('hwRange');

  function renderSmall() {
    const k = Number(range.value);
    $('hwNum').textContent = '#' + k;
    $('hwMinus').disabled = k <= 0;
    $('hwPlus').disabled = k >= 23;

    const all = steps(BigInt(k), SMALL_DECK);
    $('hwSteps').innerHTML = all.map((st) => {
      const left = st.pool.length;
      const pool = st.pool.map((c, idx) =>
        chip(c, idx < st.skip ? 'skipped' : idx === st.skip ? 'picked' : '')
      ).join(' ');
      const divisor = st.k + '! = ' + FACT[st.k];
      const what = left === 1
        ? 'Only one card left, so take it: '
        : 'Skip ' + st.skip + ', take the next: ';
      return '<li>' +
        '<div class="hw-pool"><span class="hw-label">' + left + (left === 1 ? ' card' : ' cards') + ' left</span>' + pool + '</div>' +
        '<div class="hw-math"><strong>' + st.number + '</strong> ÷ ' + divisor + ' = <strong>' + st.skip + '</strong>, remainder <strong>' + st.remainder + '</strong></div>' +
        '<div class="hw-take">' + what + chip(st.card) + '</div>' +
        '</li>';
    }).join('');

    $('hwResult').innerHTML = 'Order #' + k + ' is ' + all.map((st) => chip(st.card)).join(' ') +
      '. Its skip counts were ' + all.map((st) => st.skip).join(', ') + '.';
  }

  range.addEventListener('input', renderSmall);
  $('hwMinus').addEventListener('click', () => { range.value = Number(range.value) - 1; renderSmall(); });
  $('hwPlus').addEventListener('click', () => { range.value = Number(range.value) + 1; renderSmall(); });
  renderSmall();

  // --- Full 52-card walkthrough ---------------------------------------------
  function randomSeed() {
    const bytes = new Uint8Array(29);
    let candidate;
    do {
      crypto.getRandomValues(bytes);
      candidate = 0n;
      for (const b of bytes) candidate = (candidate << 8n) | BigInt(b);
    } while (candidate > MAX_SEED);
    return candidate;
  }

  function renderFull() {
    const cleaned = $('hwSeed').value.replace(/[\s,_]/g, '');
    const err = $('hwError');
    if (!/^\d+$/.test(cleaned)) {
      err.textContent = 'That doesn’t look like a whole number. Use digits only (spaces and commas are fine).';
      return;
    }
    const seed = BigInt(cleaned);
    if (seed > MAX_SEED) {
      err.textContent = 'That’s too big. The largest deck number is ' + MAX_SEED.toString() + '.';
      return;
    }
    err.textContent = '';

    const all = steps(seed, FULL_DECK);
    $('hwTable').innerHTML = all.map((st, idx) =>
      '<tr>' +
        '<td>' + (idx + 1) + '</td>' +
        '<td class="hw-n">' + fmt(st.number) + '</td>' +
        '<td class="hw-n">' + st.k + '!</td>' +
        '<td class="hw-n">' + st.skip + ' <span class="hw-digits">of ' + st.pool.length + '</span></td>' +
        '<td>' + chip(st.card) + '</td>' +
        '<td class="hw-n">' + fmt(st.remainder) + '</td>' +
      '</tr>'
    ).join('');

    $('hwDeck').innerHTML = all.map((st) => '<div class="card ' + st.card.color + '">' + st.card.label + '</div>').join('');
    $('hwOpen').href = 'index.html#seed=' + seed.toString();
    history.replaceState(null, '', window.location.pathname + '?seed=' + seed.toString());
  }

  $('hwShow').addEventListener('click', renderFull);
  $('hwSeed').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); renderFull(); }
  });
  $('hwRandom').addEventListener('click', () => { $('hwSeed').value = randomSeed().toString(); renderFull(); });

  const fromUrl = new URLSearchParams(window.location.search).get('seed');
  $('hwSeed').value = fromUrl && /^\d+$/.test(fromUrl) ? fromUrl : randomSeed().toString();
  renderFull();
})();
