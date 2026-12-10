Pieces.install();
document.getElementById('logo').innerHTML = Pieces.svg('N', 'w');
const icon = (t, c, cls = '') => Pieces.svg(t, c).replace('class="pc', `class="${cls} pc`);
const VALUE = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
const START_COUNT = { P: 8, N: 2, B: 2, R: 2, Q: 1 };
const $ = id => document.getElementById(id);

const boardEl = $('board'), statusEl = $('status'), movesEl = $('moves');
const modalEl = $('modal'), cardEl = $('modal-card');

const settings = { mode: 'ai', level: 3, view: localStorage.getItem('chess-view') || '3d' };
let state, stack, keys, sans, selected, lastMove, over, thinking, gameId = 0;
let flipped = false, sqEls = [], drag = null;

/* ---------- Spielablauf ---------- */

function reset() {
  gameId++;
  state = Chess.initial();
  stack = []; keys = [Chess.positionKey(state)]; sans = [];
  selected = null; lastMove = null; over = null; thinking = false;
  closeModal();
  render();
}

const humanTurn = () => settings.mode === 'pvp' || state.turn === 'w';
const movesFrom = sq => Chess.legalMoves(state).filter(m => m.from === sq);

function tryMove(from, to, animate) {
  const cands = Chess.legalMoves(state).filter(m => m.from === from && m.to === to);
  if (!cands.length) return false;
  if (cands.length > 1) askPromotion(cands, animate);
  else play(cands[0], animate);
  return true;
}

function play(m, animate = true) {
  stack.push({ state, lastMove, sans: sans.slice(), keys: keys.slice() });
  sans.push(Chess.san(state, m));
  state = Chess.apply(state, m);
  keys.push(Chess.positionKey(state));
  lastMove = m; selected = null;
  const res = Chess.result(state, keys);
  over = res.over ? res : null;
  render(animate ? m : null);
  if (over) setTimeout(showGameOver, 450);
  else if (!humanTurn()) computerMove();
}

function computerMove() {
  thinking = true; render();
  const id = gameId;
  setTimeout(() => {
    if (id !== gameId) return;
    const mv = Chess.bestMove(state, settings.level);
    thinking = false;
    if (mv) play(mv, true);
  }, 250);
}

function undo() {
  if (thinking || !stack.length) return;
  let steps = settings.mode === 'ai' && state.turn === 'w' && stack.length >= 2 ? 2 : 1;
  let snap;
  while (steps-- && stack.length) snap = stack.pop();
  ({ state, lastMove } = snap); sans = snap.sans; keys = snap.keys;
  over = null; selected = null;
  render();
}

/* ---------- Darstellung ---------- */

function buildBoard() {
  boardEl.innerHTML = '';
  sqEls = [];
  for (let k = 0; k < 64; k++) {
    const i = flipped ? 63 - k : k;
    const r = Math.floor(i / 8), c = i % 8;
    const sq = document.createElement('div');
    sq.className = 'sq ' + ((r + c) % 2 ? 'dark' : 'light');
    sq.dataset.i = i;
    if (r === (flipped ? 0 : 7)) sq.insertAdjacentHTML('beforeend', `<span class="coord f">${'abcdefgh'[c]}</span>`);
    if (c === (flipped ? 7 : 0)) sq.insertAdjacentHTML('beforeend', `<span class="coord r">${8 - r}</span>`);
    boardEl.appendChild(sq);
    sqEls[i] = sq;
  }
}

function render(animMove = null) {
  const hints = selected != null ? movesFrom(selected) : [];
  const checkSq = Chess.inCheck(state) ? Chess.kingSq(state.board, state.turn) : -1;

  for (let i = 0; i < 64; i++) {
    const sq = sqEls[i];
    sq.classList.toggle('sel', i === selected);
    sq.classList.toggle('last', !!lastMove && (i === lastMove.from || i === lastMove.to));
    sq.classList.toggle('check', i === checkSq);
    const hint = hints.some(m => m.to === i);
    sq.classList.toggle('hint', hint);
    sq.classList.toggle('cap', hint && !!state.board[i]);

    const p = state.board[i];
    let el = sq.querySelector('.piece');
    if (!p) { el?.remove(); continue; }
    if (!el) { el = document.createElement('span'); sq.appendChild(el); }
    el.className = 'piece ' + p[0];
    if (el.dataset.p !== p) { el.innerHTML = Pieces.svg(p[1], p[0]); el.dataset.p = p; }
    el.style.opacity = '';
  }

  if (animMove) {
    slide(animMove.from, animMove.to);
    if (animMove.castle) {
      const row = animMove.to < 8 ? 0 : 7;
      const [rf, rt] = animMove.castle === 'K' ? [7, 5] : [0, 3];
      slide(row * 8 + rf, row * 8 + rt);
    }
  }

  board3d?.update({
    board: state.board, selected, hints, lastMove, checkSq, animMove,
    selectable: i => !over && !thinking && humanTurn() && state.board[i]?.[0] === state.turn,
  });

  renderPlayers();
  renderMoves();

  const who = state.turn === 'w' ? 'Weiß' : 'Schwarz';
  statusEl.classList.toggle('alert', !over && Chess.inCheck(state));
  statusEl.textContent = over ? over.text
    : thinking ? 'Computer denkt …'
    : Chess.inCheck(state) ? `${who} steht im Schach!`
    : `${who} am Zug`;
}

function slide(from, to) {
  const el = sqEls[to].querySelector('.piece');
  if (!el) return;
  const a = sqEls[from].getBoundingClientRect(), b = sqEls[to].getBoundingClientRect();
  el.style.transition = 'none';
  el.style.transform = `translate(${a.left - b.left}px, ${a.top - b.top}px)`;
  el.offsetWidth; // Reflow erzwingen
  el.style.transition = '';
  el.style.transform = '';
}

function capturedBy(color) {
  // Figuren der Gegenfarbe, die nicht mehr auf dem Brett sind
  const opp = color === 'w' ? 'b' : 'w';
  const left = {};
  for (const p of state.board) if (p && p[0] === opp) left[p[1]] = (left[p[1]] || 0) + 1;
  const out = [];
  for (const t of 'QRBNP') {
    let missing = START_COUNT[t] - (left[t] || 0);
    // umgewandelte Bauern ausgleichen
    if (missing < 0) missing = 0;
    for (let n = 0; n < missing; n++) out.push(t);
  }
  return out;
}

function material(color) {
  return state.board.reduce((s, p) => s + (p && p[0] === color ? VALUE[p[1]] : 0), 0);
}

function renderPlayers() {
  const names = settings.mode === 'ai' ? { w: 'Du', b: 'Computer' }
                                       : { w: 'Weiß', b: 'Schwarz' };
  const slots = { top: flipped ? 'w' : 'b', bottom: flipped ? 'b' : 'w' };
  for (const [slot, color] of Object.entries(slots)) {
    $(`${slot}-avatar`).className = 'avatar ' + color;
    $(`${slot}-avatar`).innerHTML = Pieces.svg('K', color);
    $(`${slot}-name`).textContent = names[color];
    const diff = material(color) - material(color === 'w' ? 'b' : 'w');
    $(`${slot}-captured`).innerHTML = capturedBy(color).map(t => icon(t, color === 'w' ? 'b' : 'w', 'cap-pc')).join('') +
      (diff > 0 ? `<span class="adv">+${diff}</span>` : '');
    $(`${slot}-player`).classList.toggle('active', !over && state.turn === color);
  }
}

function renderMoves() {
  if (!sans.length) { movesEl.innerHTML = '<div class="empty">Noch keine Züge</div>'; return; }
  let html = '';
  for (let n = 0; n < sans.length; n += 2) {
    const cur = k => (k === sans.length - 1 ? ' cur' : '');
    html += `<div class="mrow"><span class="mnum">${n / 2 + 1}.</span>` +
      `<span class="mv${cur(n)}">${fmt(sans[n], 'w')}</span>` +
      `<span class="mv${cur(n + 1)}">${sans[n + 1] ? fmt(sans[n + 1], 'w') : ''}</span></div>`;
  }
  movesEl.innerHTML = html;
  movesEl.scrollTop = movesEl.scrollHeight;
}

// Figurenbuchstaben in der Notation durch Symbole ersetzen
const fmt = (s, c) => s.replace(/^[KQRBN]/, t => icon(t, c, 'mv-pc')).replace(/=([QRBN])/, (_, t) => '=' + icon(t, c, 'mv-pc'));

/* ---------- Dialoge ---------- */

function openModal(html) { cardEl.innerHTML = html; modalEl.classList.remove('hidden'); }
function closeModal() { modalEl.classList.add('hidden'); }

function askPromotion(cands, animate) {
  const col = state.turn;
  openModal(`<h2>Umwandlung</h2><p>Wähle eine Figur</p><div class="promo-row">` +
    'QRBN'.split('').map(t => `<button data-t="${t}">${Pieces.svg(t, col)}</button>`).join('') +
    `</div>`);
  cardEl.querySelectorAll('button').forEach(b => b.onclick = () => {
    closeModal();
    play(cands.find(m => m.promo === b.dataset.t), animate);
  });
}

function showGameOver() {
  if (!over) return;
  const mate = over.text.startsWith('Schachmatt');
  const winner = mate ? (state.turn === 'w' ? 'b' : 'w') : null;
  let title = 'Remis', won = false;
  if (mate && settings.mode === 'ai') { won = winner === 'w'; title = won ? 'Gewonnen' : 'Verloren'; }
  else if (mate) { won = true; title = (winner === 'w' ? 'Weiß' : 'Schwarz') + ' gewinnt'; }
  const emblem = Pieces.svg('K', winner || 'w');
  openModal(`<div class="emblem${won ? ' win' : ''}">${emblem}</div><h2>${title}</h2><p>${over.text}</p>
    <button class="btn primary" id="again">Neue Partie</button>`);
  $('again').onclick = reset;
}

modalEl.addEventListener('click', e => { if (e.target === modalEl && over) closeModal(); });

/* ---------- Eingabe: Klicken & Ziehen ---------- */

const squareAt = (x, y) => document.elementFromPoint(x, y)?.closest('.sq');

boardEl.addEventListener('pointerdown', e => {
  if (e.button !== 0 || over || thinking || !humanTurn()) return;
  const sq = e.target.closest('.sq');
  if (!sq) return;
  const i = +sq.dataset.i, p = state.board[i];

  if (selected != null && selected !== i && tryMove(selected, i, true)) return;

  if (p && p[0] === state.turn) {
    const wasSelected = selected === i;
    selected = i;
    render();
    const pieceEl = sq.querySelector('.piece');
    const ghost = pieceEl.cloneNode(true);
    ghost.classList.add('dragging');
    const r = pieceEl.getBoundingClientRect();
    ghost.style.width = r.width + 'px'; ghost.style.height = r.height + 'px';
    drag = { from: i, ghost, pieceEl, startX: e.clientX, startY: e.clientY, moved: false, wasSelected, hover: null };
    boardEl.setPointerCapture(e.pointerId);
  } else {
    selected = null;
    render();
  }
});

boardEl.addEventListener('pointermove', e => {
  if (!drag) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 4) return;
  if (!drag.moved) {
    drag.moved = true;
    document.body.appendChild(drag.ghost);
    drag.pieceEl.style.opacity = '0';
  }
  drag.ghost.style.left = e.clientX + 'px';
  drag.ghost.style.top = e.clientY + 'px';
  const sq = squareAt(e.clientX, e.clientY);
  if (drag.hover !== sq) { drag.hover?.classList.remove('hover'); sq?.classList.add('hover'); drag.hover = sq; }
});

function endDrag(e) {
  if (!drag) return;
  const d = drag; drag = null;
  d.ghost.remove();
  d.hover?.classList.remove('hover');
  if (!d.moved) {
    if (d.wasSelected) { selected = null; render(); } // zweiter Klick hebt Auswahl auf
    return;
  }
  const sq = e && squareAt(e.clientX, e.clientY);
  if (!sq || !tryMove(d.from, +sq.dataset.i, false)) render();
}
boardEl.addEventListener('pointerup', endDrag);
boardEl.addEventListener('pointercancel', () => endDrag(null));

/* ---------- Bedienelemente ---------- */

function segmented(id, key, onChange) {
  const el = $(id);
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    el.querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
    settings[key] = key === 'level' ? +b.dataset.value : b.dataset.value;
    onChange();
  });
}
segmented('mode', 'mode', () => {
  $('level-group').style.display = settings.mode === 'ai' ? '' : 'none';
  reset();
});
segmented('level', 'level', () => render());

$('reset').onclick = reset;
$('undo').onclick = undo;
$('flip').onclick = () => { flipped = !flipped; buildBoard(); board3d?.flip(flipped); render(); };
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { selected = null; render(); }
  if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); }
});

/* ---------- 3D-Ansicht ---------- */

// Klick auf ein Feld in der 3D-Ansicht
function clickSquare(i) {
  if (over || thinking || !humanTurn()) return;
  if (selected != null && selected !== i && tryMove(selected, i, true)) return;
  const p = state.board[i];
  selected = p && p[0] === state.turn && selected !== i ? i : null;
  render();
}

let board3d = null;
function setView(v) {
  if (v === '3d' && !Board3D.supported()) v = '2d';
  settings.view = v;
  localStorage.setItem('chess-view', v);
  $('view').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.value === v));
  if (v === '3d' && !board3d) { board3d = Board3D.create($('board3d'), clickSquare); board3d.flip(flipped); }
  document.querySelector('.board-wrap').classList.toggle('is-3d', v === '3d');
  board3d?.show(v === '3d');
  if (state) render();
}
if (!Board3D.supported()) $('view-group').style.display = 'none';
segmented('view', 'view', () => setView(settings.view));

buildBoard();
setView(settings.view);
reset();
