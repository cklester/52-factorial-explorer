// Small-deck explorer: pick how many cards are in the deck (1–52) and see
// how many orders there are, why, and (for small decks) every one of them.
(function () {
  const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const SUITS = [
    { sym: '♠', color: 'black' },
    { sym: '♥', color: 'red' },
    { sym: '♣', color: 'black' },
    { sym: '♦', color: 'red' }
  ];
  // Card i gets rank i mod 13 and suit i mod 4, so the first few cards mix
  // colors, and all 52 are still different cards.
  const CARDS = Array.from({ length: 52 }, (_, i) => ({
    label: RANKS[i % 13] + SUITS[i % 4].sym,
    color: SUITS[i % 4].color
  }));

  const FACT = [1n];
  for (let i = 1n; i <= 52n; i++) FACT.push(FACT[FACT.length - 1] * i);

  const SHOW_ALL_UP_TO = 720;  // list every order when there are this many or fewer
  const SAMPLE_SIZE = 24;      // otherwise list the first few
  const SECONDS_PER_YEAR = 31557600;
  const UNIVERSE_YEARS = 1.38e10;

  // Each entry: once n! passes `value`, the deck has more orders than `what`.
  // Entries with `who` are groups of people, and say how many different
  // orders each person could be handed instead.
  const MILESTONES = [
    { value: 8e9, who: 'every person alive today (about 8 billion)' },
    { value: 1e11, who: 'everyone who has ever lived (roughly 100 billion people)' },
    { value: 4.35e17, what: 'seconds since the Big Bang (about 4.35 × 10¹⁷)' },
    { value: 7.5e18, what: 'grains of sand on all of Earth’s beaches (a common estimate is 7.5 × 10¹⁸)' },
    { value: 1.3e50, what: 'atoms in the whole Earth (about 1.3 × 10⁵⁰)' }
  ];

  const $ = (id) => document.getElementById(id);
  const range = $('sdRange');
  if (!range) return;

  function withCommas(big) {
    return big.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function superscript(n) {
    const map = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
    return String(n).split('').map((c) => map[c]).join('');
  }

  function sci(x) {
    const exp = Math.floor(Math.log10(x));
    const mantissa = x / 10 ** exp;
    return mantissa.toFixed(2) + ' × 10' + superscript(exp);
  }

  function plural(n, word) {
    return n + ' ' + word + (n === 1 ? '' : 's');
  }

  function duration(seconds) {
    if (seconds < 60) return plural(seconds, 'second');
    if (seconds < 3600) return plural(Math.round(seconds / 60), 'minute');
    if (seconds < 86400) return plural(Math.round(seconds / 3600), 'hour');
    if (seconds < SECONDS_PER_YEAR) return plural(Math.round(seconds / 86400), 'day');
    const years = seconds / SECONDS_PER_YEAR;
    if (years < 1e6) return Math.round(years).toLocaleString() + ' years';
    return sci(years) + ' years';
  }

  // A number written out in full while it's readable, in scientific form after that.
  function readable(big) {
    return big < 10n ** 12n ? withCommas(big) : 'about ' + sci(Number(big));
  }

  // The k-th order (counting from 0) of the first n cards, in number order.
  function orderNumber(k, n) {
    const pool = CARDS.slice(0, n);
    const out = [];
    let rest = BigInt(k);
    for (let i = n - 1; i >= 0; i--) {
      const idx = Number(rest / FACT[i]);
      rest %= FACT[i];
      out.push(pool.splice(idx, 1)[0]);
    }
    return out;
  }

  function miniCards(cards) {
    return cards.map((c) => '<span class="mini-card ' + c.color + '">' + c.label + '</span>').join('');
  }

  function render() {
    const n = Number(range.value);
    const total = FACT[n];
    const totalNum = Number(total);

    $('sdN').textContent = plural(n, 'card');
    $('sdMinus').disabled = n <= 1;
    $('sdPlus').disabled = n >= 52;

    $('sdCards').innerHTML = miniCards(CARDS.slice(0, n));

    $('sdCount').innerHTML = withCommas(total).replace(/,/g, ',<wbr>');
    $('sdCountWord').textContent = total === 1n ? 'order' : 'different orders';
    $('sdApprox').textContent = totalNum >= 1e7 ? '(about ' + sci(totalNum) + ')' : '';

    let factors;
    if (n === 1) factors = '1';
    else if (n <= 10) factors = Array.from({ length: n }, (_, i) => n - i).join(' × ');
    else factors = n + ' × ' + (n - 1) + ' × ' + (n - 2) + ' × … × 2 × 1';
    $('sdMath').textContent = n + '! = ' + factors + (n <= 10 ? ' = ' + withCommas(total) : '');

    if (n === 1) {
      $('sdWhy').textContent = 'With one card there’s only one way to stack it. Add a card to see what happens.';
    } else {
      const before = FACT[n - 1];
      const spots = n === 2
        ? 'on top or on the bottom'
        : 'on top, on the bottom, or between any two cards';
      const turns = before === 1n
        ? 'So the 1 old order turns into 2 new ones.'
        : 'So every one of the old orders (' + readable(before) + ' of them) turns into ' + n + ' new ones' +
          (total < 10n ** 12n ? ': ' + withCommas(before) + ' × ' + n + ' = ' + withCommas(total) + '.' : '.');
      $('sdWhy').textContent =
        'Why multiply? Take any order of the first ' + plural(n - 1, 'card') + '. The new card can go in any of ' + n +
        ' spots: ' + spots + '. ' + turns;
    }

    let time;
    if (n === 1) {
      time = 'Dealing one order a second, you’re done in a second.';
    } else {
      time = 'Dealing out one order a second, you’d need ' + duration(totalNum) + ' to see them all.';
      const universes = totalNum / SECONDS_PER_YEAR / UNIVERSE_YEARS;
      if (universes > 1) {
        time += ' That’s about ' + (universes < 1e6 ? Math.round(universes).toLocaleString() : sci(universes)) +
          ' times the age of the universe.';
      }
    }
    $('sdTime').textContent = time;

    const passed = MILESTONES.filter((m) => totalNum > m.value);
    const latest = passed[passed.length - 1];
    let milestone = '';
    if (n === 52) {
      milestone = 'That’s a full deck, like the one at the top of this page. It has about 600 quadrillion times as many orders as there are atoms in the whole Earth.';
    } else if (latest) {
      const intro = 'With just ' + plural(n, 'card') + ', ';
      if (latest.who) {
        const each = totalNum / latest.value;
        const eachText = each < 1e9 ? Math.round(each).toLocaleString() : sci(each);
        milestone = intro + 'you could give ' + latest.who + ' about ' + eachText +
          ' different orders each, and no two people would ever share one.';
      } else {
        milestone = intro + 'there are already more orders than ' + latest.what + '.';
      }
    }
    $('sdMilestone').textContent = milestone;
    $('sdMilestone').hidden = !milestone;

    const showAll = total <= BigInt(SHOW_ALL_UP_TO);
    const shown = showAll ? totalNum : SAMPLE_SIZE;
    let html = '';
    for (let k = 0; k < shown; k++) {
      html += '<div class="sd-order"><span class="sd-num">#' + k + '</span>' + miniCards(orderNumber(k, n)) + '</div>';
    }
    $('sdList').innerHTML = html;
    $('sdList').classList.toggle('wide', n > 8);
    $('sdList').style.setProperty('--n', n);

    if (showAll) {
      $('sdListNote').textContent = n === 1
        ? 'Here it is:'
        : 'Here are all ' + withCommas(total) + ', numbered in order. The numbers work just like the deck numbers above.';
    } else {
      $('sdListNote').textContent =
        'Too many to list, so here are the first ' + SAMPLE_SIZE + ', numbered in order. Notice that only the last few cards move. ' +
        'The top card doesn’t change until you’ve gone through ' + readable(FACT[n - 1]) + ' orders.';
    }
  }

  range.addEventListener('input', render);
  $('sdMinus').addEventListener('click', () => { range.value = Number(range.value) - 1; render(); });
  $('sdPlus').addEventListener('click', () => { range.value = Number(range.value) + 1; render(); });
  render();
})();
