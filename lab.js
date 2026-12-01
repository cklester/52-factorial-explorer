// Shuffle lab: riffle shuffles with adjustable sloppiness.
//
// Sloppiness s runs from 0 (perfect) to 1 (ordinary):
// - The cut is 26 plus s times the deviation of a 52-coin-flip count from 26,
//   so s = 0 always cuts 26/26 and s = 1 matches the Gilbert–Shannon–Reeds
//   (GSR) model's binomial cut.
// - Each card drop is, with probability s, a GSR drop (from a half with odds
//   proportional to its remaining size); otherwise it alternates halves.
// At s = 0 that is an exact out-faro (top card stays on top).
(function () {
  const N = 52;
  const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const SUITS = [
    { sym: '♠', color: 'black' },
    { sym: '♥', color: 'red' },
    { sym: '♣', color: 'black' },
    { sym: '♦', color: 'red' }
  ];
  // Same sorted order as the Shuffle page (deck number 0).
  const CARDS = [];
  for (const s of SUITS) for (const r of RANKS) CARDS.push({ label: r + s.sym, color: s.color });

  const FACT = [1n];
  for (let i = 1n; i <= 52n; i++) FACT.push(FACT[FACT.length - 1] * i);

  // Bayer & Diaconis (1992): total variation distance from uniform after k
  // GSR riffles of a 52-card deck, k = 1..10.
  const TV = [1.000, 1.000, 1.000, 1.000, 0.924, 0.614, 0.334, 0.167, 0.085, 0.043];
  const MAX_ROWS = 60;

  const $ = (id) => document.getElementById(id);
  const sorted = () => Array.from({ length: N }, (_, i) => i);

  let deck = sorted();
  let shuffles = 0;
  let history = [];
  let busy = false;

  const slop = () => Number($('labSlop').value) / 100;

  function coinFlips() {
    let heads = 0;
    for (let i = 0; i < N; i++) if (Math.random() < 0.5) heads++;
    return heads;
  }

  function riffle(cards, s) {
    const cut = Math.max(0, Math.min(N, Math.round(26 + s * (coinFlips() - 26))));
    const left = cards.slice(0, cut);
    const right = cards.slice(cut);
    const out = [];
    let i = 0;
    let j = 0;
    let last = 'right'; // so a perfect shuffle starts from the top half
    while (out.length < N) {
      const remL = left.length - i;
      const remR = right.length - j;
      let fromLeft;
      if (remL === 0) fromLeft = false;
      else if (remR === 0) fromLeft = true;
      else if (Math.random() < s) fromLeft = Math.random() < remL / (remL + remR);
      else fromLeft = last === 'right';
      if (fromLeft) { out.push(left[i++]); last = 'left'; } else { out.push(right[j++]); last = 'right'; }
    }
    return { cards: out, cut };
  }

  function risingSequences(cards) {
    const pos = new Array(N);
    cards.forEach((c, idx) => { pos[c] = idx; });
    let count = 1;
    for (let v = 0; v < N - 1; v++) if (pos[v + 1] < pos[v]) count++;
    return count;
  }

  function neighbors(cards) {
    let count = 0;
    for (let i = 0; i < N - 1; i++) if (cards[i + 1] === cards[i] + 1) count++;
    return count;
  }

  function isSorted(cards) {
    return cards.every((c, i) => c === i);
  }

  function deckNumber(cards) {
    const pool = sorted();
    let n = 0n;
    cards.forEach((c, i) => {
      const idx = pool.indexOf(c);
      n += BigInt(idx) * FACT[N - 1 - i];
      pool.splice(idx, 1);
    });
    return n;
  }

  function hue(card) {
    return Math.round((card / N) * 300);
  }

  function stripeRow(cards, label, highlight) {
    const stripes = cards.map((c) =>
      '<span style="background:hsl(' + hue(c) + ' 70% 55%)"></span>'
    ).join('');
    return '<div class="lab-row' + (highlight ? ' home' : '') + '"><span class="lab-row-label">' + label + '</span><div class="lab-stripes">' + stripes + '</div></div>';
  }

  function describeSlop() {
    const v = Number($('labSlop').value);
    let text;
    if (v === 0) text = 'Perfect: the deck is cut exactly 26 and 26, and the cards fall one at a time, perfectly alternating. This is a faro shuffle.';
    else if (v <= 15) text = 'A magician on a good day: nearly even cuts, and only the odd slip where two cards fall together.';
    else if (v <= 60) text = 'Skilled hands: fairly even cuts, with cards falling in small clumps some of the time.';
    else if (v < 100) text = 'Everyday hands: uneven cuts, and cards often fall in clumps.';
    else text = 'Ordinary: the cut is wherever it lands, and cards fall in clumps. This is the standard mathematical model of a casual riffle shuffle.';
    $('labSlopText').textContent = text;
  }

  function render() {
    const rise = risingSequences(deck);
    const pairs = neighbors(deck);
    $('labRise').textContent = rise;
    $('labRiseBar').style.width = Math.min(100, ((rise - 1) / 25.5) * 100) + '%';
    $('labPairs').textContent = pairs;
    $('labPairBar').style.width = (pairs / 51) * 100 + '%';

    $('labCards').innerHTML = deck.map((c) =>
      '<span class="mini-card ' + CARDS[c].color + '" style="border-bottom: 3px solid hsl(' + hue(c) + ' 70% 55%)">' + CARDS[c].label + '</span>'
    ).join('');

    const num = deckNumber(deck).toString();
    $('labNumber').innerHTML = num.replace(/\B(?=(\d{3})+(?!\d))/g, ',<wbr>');
    $('labOpen').href = 'index.html#seed=' + num;

    $('labHistory').innerHTML = history.join('');
    $('labHistory').scrollTop = $('labHistory').scrollHeight;

    let status;
    if (shuffles === 0) {
      status = 'A fresh deck in its starting order. Pick how sloppy the hands are and riffle away.';
    } else if (isSorted(deck)) {
      status = 'After ' + shuffles + (shuffles === 1 ? ' shuffle' : ' shuffles') + ', the deck is back in its starting order!';
    } else {
      status = shuffles + (shuffles === 1 ? ' shuffle' : ' shuffles') + ' so far.';
    }
    $('labStatus').textContent = status;
    $('labStatus').classList.toggle('home', shuffles > 0 && isSorted(deck));

    document.querySelectorAll('#labChart .lab-bar').forEach((bar, idx) => {
      bar.classList.toggle('current', idx + 1 === shuffles);
    });
  }

  function shuffleOnce() {
    const result = riffle(deck, slop());
    deck = result.cards;
    shuffles++;
    history.push(stripeRow(deck, '#' + shuffles, isSorted(deck)));
    if (history.length > MAX_ROWS) history.shift();
    $('labCut').textContent = 'Last cut: ' + result.cut + ' and ' + (N - result.cut) + ' cards.';
    render();
  }

  function shuffleMany(times) {
    if (busy) return;
    busy = true;
    let done = 0;
    const step = () => {
      shuffleOnce();
      done++;
      if (done < times) setTimeout(step, 180);
      else busy = false;
    };
    step();
  }

  function reset() {
    deck = sorted();
    shuffles = 0;
    history = [stripeRow(deck, 'start', false)];
    $('labCut').textContent = '';
    render();
  }

  function buildChart() {
    $('labChart').innerHTML = TV.map((v, idx) =>
      '<div class="lab-bar" title="After ' + (idx + 1) + (idx === 0 ? ' shuffle' : ' shuffles') + ': ' + Math.round(v * 100) + '% from perfectly mixed">' +
        '<span class="lab-bar-value">' + Math.round(v * 100) + '%</span>' +
        '<span class="lab-bar-track"><span class="lab-bar-fill" style="height:' + (v * 100) + '%"></span></span>' +
        '<span class="lab-bar-label">' + (idx + 1) + '</span>' +
      '</div>'
    ).join('');
  }

  $('labSlop').addEventListener('input', describeSlop);
  $('labOnce').addEventListener('click', () => { if (!busy) shuffleOnce(); });
  $('labSeven').addEventListener('click', () => shuffleMany(7));
  $('labEight').addEventListener('click', () => shuffleMany(8));
  $('labReset').addEventListener('click', () => { if (!busy) reset(); });

  buildChart();
  describeSlop();
  reset();
})();
