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

const BASE_DECK = [];
for (const s of SUITS) {
  for (const r of RANKS) {
    BASE_DECK.push({ id: r + s.sym, label: r + s.sym, color: s.color });
  }
}

let dealtCards = [];
let dragSrcIndex = null;

function deckToSeed(orderedCards) {
  const pool = BASE_DECK.map((c) => c.id);
  let seed = 0n;

  for (let i = 0; i < 52; i++) {
    const cardId = orderedCards[i].id;
    const index = pool.indexOf(cardId);
    seed += BigInt(index) * FACTORIALS[51 - i];
    pool.splice(index, 1);
  }
  return seed;
}

function toggleCard(cardId) {
  const existingIdx = dealtCards.findIndex((c) => c.id === cardId);
  if (existingIdx !== -1) {
    dealtCards.splice(existingIdx, 1);
    render();
    return;
  }

  if (dealtCards.length >= 52) return;
  const card = BASE_DECK.find((c) => c.id === cardId);
  if (card) {
    dealtCards.push(card);
    render();
  }
}

function handleDragStart(e, idx) {
  dragSrcIndex = idx;
  e.dataTransfer.effectAllowed = 'move';
  e.currentTarget.style.opacity = '0.45';
}

function handleDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  e.currentTarget.style.outline = '2px solid #38bdf8';
}

function handleDragLeave(e) {
  e.currentTarget.style.outline = 'none';
}

function handleDrop(e, targetIdx) {
  e.preventDefault();
  e.currentTarget.style.outline = 'none';
  if (dragSrcIndex === null || dragSrcIndex === targetIdx) return;

  const [moved] = dealtCards.splice(dragSrcIndex, 1);
  dealtCards.splice(targetIdx, 0, moved);
  dragSrcIndex = null;
  render();
}

function handleDragEnd(e) {
  e.currentTarget.style.opacity = '1';
  dragSrcIndex = null;
}

function undoLastCard() {
  if (dealtCards.length === 0) return;
  dealtCards.pop();
  render();
}

function resetPicker() {
  dealtCards = [];
  const cb = document.getElementById('physicalCheck');
  if (cb) cb.checked = false;
  render();
}

function copyReverseSeed() {
  const val = document.getElementById('computedSeed').value;
  navigator.clipboard.writeText(val);
  alert('68-digit seed copied!');
}

function updateExplorerLink() {
  const seedStr = document.getElementById('computedSeed').value;
  const isPhysical = document.getElementById('physicalCheck').checked;
  const src = isPhysical ? 'physical' : 'reverse';
  document.getElementById('openInExplorer').href = 'index.html?src=' + src + '#seed=' + seedStr;
}

function render() {
  const pickedSet = new Set(dealtCards.map((c) => c.id));
  document.getElementById('progressLabel').textContent = 'Cards dealt: ' + dealtCards.length + ' / 52';
  document.getElementById('dealtCount').textContent = String(dealtCards.length);

  const pickerGrid = document.getElementById('pickerGrid');
  pickerGrid.innerHTML = BASE_DECK.map((card) => {
    const used = pickedSet.has(card.id);
    const style = used ? 'opacity: 0.35; cursor: pointer; outline: 2px dashed #64748b;' : 'cursor: pointer;';
    const title = used ? 'Click to remove ' + card.label : 'Click to deal ' + card.label;
    return '<div class="card ' + card.color + '" style="' + style + '" title="' + title + '" onclick="toggleCard(\'' + card.id + '\')">' + card.label + '<span>' + (used ? 'Remove' : 'Pick') + '</span></div>';
  }).join('');

  const dealtGrid = document.getElementById('dealtGrid');
  dealtGrid.innerHTML = dealtCards.map((card, idx) =>
    '<div class="card ' + card.color + '" draggable="true" style="cursor: grab;" ' +
    'title="Drag to reorder or click to remove ' + card.label + '" ' +
    'onclick="toggleCard(\'' + card.id + '\')" ' +
    'ondragstart="handleDragStart(event, ' + idx + ')" ' +
    'ondragover="handleDragOver(event)" ' +
    'ondragleave="handleDragLeave(event)" ' +
    'ondrop="handleDrop(event, ' + idx + ')" ' +
    'ondragend="handleDragEnd(event)">' +
    card.label + '<span>#' + (idx + 1) + '</span></div>'
  ).join('');

  const resultBox = document.getElementById('resultBox');
  if (dealtCards.length === 52) {
    const seedStr = deckToSeed(dealtCards).toString();
    document.getElementById('computedSeed').value = seedStr;
    updateExplorerLink();
    resultBox.className = 'status-banner first-ever';
    resultBox.style.display = 'block';
  } else {
    resultBox.style.display = 'none';
  }
}

render();
