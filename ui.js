const GLYPH = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
const boardEl = document.getElementById('board');
const statusEl = document.getElementById('status');
const movesEl = document.getElementById('moves');
const promoEl = document.getElementById('promo');
const modeEl = document.getElementById('mode');

let state, stack, keys, sans, selected, lastMove, flipped = false, thinking = false, over = null;

function reset() {
  state = Chess.initial();
  stack = []; keys = [Chess.positionKey(state)]; sans = [];
  selected = null; lastMove = null; over = null;
  render();
}

function render() {
  boardEl.innerHTML = '';
  const legal = selected != null ? Chess.legalMoves(state).filter(m => m.from === selected) : [];
  const checkSq = Chess.inCheck(state) ? Chess.kingSq(state.board, state.turn) : -1;
  for (let k = 0; k < 64; k++) {
    const i = flipped ? 63 - k : k;
    const r = Math.floor(i / 8), c = i % 8;
    const sq = document.createElement('div');
    sq.className = 'sq ' + ((r + c) % 2 ? 'dark' : 'light');
    if (i === selected) sq.classList.add('sel');
    if (lastMove && (i === lastMove.from || i === lastMove.to)) sq.classList.add('last');
    if (i === checkSq) sq.classList.add('check');
    if (legal.some(m => m.to === i)) sq.classList.add('hint', ...(state.board[i] ? ['cap'] : []));
    const p = state.board[i];
    if (p) {
      const span = document.createElement('span');
      span.className = 'piece ' + p[0];
      span.textContent = GLYPH[p[1]];
      sq.appendChild(span);
    }
    const bottomRow = flipped ? 0 : 7, leftCol = flipped ? 7 : 0;
    if (r === bottomRow) sq.insertAdjacentHTML('beforeend', `<span class="coord f">${'abcdefgh'[c]}</span>`);
    if (c === leftCol) sq.insertAdjacentHTML('beforeend', `<span class="coord r">${8 - r}</span>`);
    sq.onclick = () => onSquare(i);
    boardEl.appendChild(sq);
  }
  movesEl.innerHTML = '';
  for (let n = 0; n < sans.length; n += 2) {
    const li = document.createElement('li');
    li.textContent = sans[n] + (sans[n + 1] ? '  ' + sans[n + 1] : '');
    movesEl.appendChild(li);
  }
  movesEl.scrollTop = movesEl.scrollHeight;
  const who = state.turn === 'w' ? 'Weiß' : 'Schwarz';
  statusEl.textContent = over ? over.text
    : thinking ? 'Computer denkt …'
    : `${who} am Zug${Chess.inCheck(state) ? ' – Schach!' : ''}`;
}

function onSquare(i) {
  if (over || thinking) return;
  if (modeEl.value === 'ai' && state.turn === 'b') return;
  const p = state.board[i];
  if (selected != null) {
    const cands = Chess.legalMoves(state).filter(m => m.from === selected && m.to === i);
    if (cands.length) {
      if (cands.length > 1) return askPromotion(cands);
      return play(cands[0]);
    }
  }
  selected = p && p[0] === state.turn ? i : null;
  render();
}

function askPromotion(cands) {
  promoEl.innerHTML = '';
  for (const t of 'QRBN') {
    const b = document.createElement('button');
    b.textContent = GLYPH[t];
    b.onclick = () => { promoEl.classList.add('hidden'); play(cands.find(m => m.promo === t)); };
    promoEl.appendChild(b);
  }
  promoEl.classList.remove('hidden');
}

function play(m) {
  stack.push({ state, lastMove, sans: sans.slice(), keys: keys.slice() });
  sans.push(Chess.san(state, m));
  state = Chess.apply(state, m);
  keys.push(Chess.positionKey(state));
  lastMove = m; selected = null;
  const res = Chess.result(state, keys);
  over = res.over ? res : null;
  render();
  if (!over && modeEl.value === 'ai' && state.turn === 'b') {
    thinking = true; render();
    setTimeout(() => {
      const mv = Chess.bestMove(state, 3);
      thinking = false;
      if (mv) play(mv);
    }, 30);
  }
}

function undo() {
  if (thinking || !stack.length) return;
  let steps = modeEl.value === 'ai' && state.turn === 'w' && stack.length >= 2 ? 2 : 1;
  let snap;
  while (steps-- && stack.length) snap = stack.pop();
  ({ state, lastMove } = snap); sans = snap.sans; keys = snap.keys;
  over = null; selected = null;
  render();
}

document.getElementById('reset').onclick = reset;
document.getElementById('undo').onclick = undo;
document.getElementById('flip').onclick = () => { flipped = !flipped; render(); };
modeEl.onchange = reset;
reset();
