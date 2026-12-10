// Chess engine: board state, full rules (castling, en passant, promotion,
// check, checkmate, stalemate, 50-move rule, insufficient material) and a
// small alpha-beta AI.
// Board: array of 64, index 0 = a8, 63 = h1. Pieces: 'wP','bK', ... or null.

const Chess = (() => {
  const FILES = 'abcdefgh';
  const sqName = i => FILES[i % 8] + (8 - Math.floor(i / 8));
  const rc = i => [Math.floor(i / 8), i % 8];
  const idx = (r, c) => r * 8 + c;
  const on = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
  const other = col => (col === 'w' ? 'b' : 'w');

  function initial() {
    const back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
    const board = Array(64).fill(null);
    for (let c = 0; c < 8; c++) {
      board[c] = 'b' + back[c];
      board[8 + c] = 'bP';
      board[48 + c] = 'wP';
      board[56 + c] = 'w' + back[c];
    }
    return {
      board, turn: 'w',
      castling: { wK: true, wQ: true, bK: true, bQ: true },
      ep: null, half: 0, full: 1, history: [],
    };
  }

  function clone(s) {
    return {
      board: s.board.slice(), turn: s.turn, castling: { ...s.castling },
      ep: s.ep, half: s.half, full: s.full, history: s.history,
    };
  }

  function attacked(board, sq, by) {
    const [r, c] = rc(sq);
    const pd = by === 'w' ? 1 : -1; // attacking pawn sits one row "below" from its view
    for (const dc of [-1, 1]) {
      const rr = r + pd, cc = c + dc;
      if (on(rr, cc) && board[idx(rr, cc)] === by + 'P') return true;
    }
    for (const [dr, dc] of [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]]) {
      const rr = r + dr, cc = c + dc;
      if (on(rr, cc) && board[idx(rr, cc)] === by + 'N') return true;
    }
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr, cc = c + dc;
      if (on(rr, cc) && board[idx(rr, cc)] === by + 'K') return true;
    }
    const slide = (dirs, types) => {
      for (const [dr, dc] of dirs) {
        let rr = r + dr, cc = c + dc;
        while (on(rr, cc)) {
          const p = board[idx(rr, cc)];
          if (p) { if (p[0] === by && types.includes(p[1])) return true; break; }
          rr += dr; cc += dc;
        }
      }
      return false;
    };
    return slide([[1,0],[-1,0],[0,1],[0,-1]], 'RQ') ||
           slide([[1,1],[1,-1],[-1,1],[-1,-1]], 'BQ');
  }

  const kingSq = (board, col) => board.indexOf(col + 'K');
  const inCheck = (s, col = s.turn) => attacked(s.board, kingSq(s.board, col), other(col));

  function pseudoMoves(s) {
    const { board, turn } = s, moves = [];
    const add = (from, to, extra = {}) => moves.push({ from, to, ...extra });
    for (let i = 0; i < 64; i++) {
      const p = board[i];
      if (!p || p[0] !== turn) continue;
      const [r, c] = rc(i), t = p[1];
      if (t === 'P') {
        const dir = turn === 'w' ? -1 : 1, start = turn === 'w' ? 6 : 1, last = turn === 'w' ? 0 : 7;
        const push = (to, extra) => {
          if (rc(to)[0] === last) for (const pr of 'QRBN') add(i, to, { ...extra, promo: pr });
          else add(i, to, extra);
        };
        if (on(r + dir, c) && !board[idx(r + dir, c)]) {
          push(idx(r + dir, c));
          if (r === start && !board[idx(r + 2 * dir, c)]) add(i, idx(r + 2 * dir, c), { double: true });
        }
        for (const dc of [-1, 1]) {
          if (!on(r + dir, c + dc)) continue;
          const to = idx(r + dir, c + dc), q = board[to];
          if (q && q[0] !== turn) push(to);
          else if (to === s.ep) add(i, to, { enPassant: true });
        }
      } else if (t === 'N' || t === 'K') {
        const deltas = t === 'N'
          ? [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]]
          : [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
        for (const [dr, dc] of deltas) {
          if (!on(r + dr, c + dc)) continue;
          const to = idx(r + dr, c + dc), q = board[to];
          if (!q || q[0] !== turn) add(i, to);
        }
        if (t === 'K') {
          const row = turn === 'w' ? 7 : 0, opp = other(turn);
          if (i === idx(row, 4) && !attacked(board, i, opp)) {
            if (s.castling[turn + 'K'] && !board[idx(row, 5)] && !board[idx(row, 6)] &&
                board[idx(row, 7)] === turn + 'R' &&
                !attacked(board, idx(row, 5), opp) && !attacked(board, idx(row, 6), opp))
              add(i, idx(row, 6), { castle: 'K' });
            if (s.castling[turn + 'Q'] && !board[idx(row, 3)] && !board[idx(row, 2)] && !board[idx(row, 1)] &&
                board[idx(row, 0)] === turn + 'R' &&
                !attacked(board, idx(row, 3), opp) && !attacked(board, idx(row, 2), opp))
              add(i, idx(row, 2), { castle: 'Q' });
          }
        }
      } else {
        const dirs = t === 'R' ? [[1,0],[-1,0],[0,1],[0,-1]]
          : t === 'B' ? [[1,1],[1,-1],[-1,1],[-1,-1]]
          : [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
        for (const [dr, dc] of dirs) {
          let rr = r + dr, cc = c + dc;
          while (on(rr, cc)) {
            const to = idx(rr, cc), q = board[to];
            if (q) { if (q[0] !== turn) add(i, to); break; }
            add(i, to);
            rr += dr; cc += dc;
          }
        }
      }
    }
    return moves;
  }

  function apply(s, m) {
    const n = clone(s), b = n.board, p = b[m.from], col = p[0];
    const captured = m.enPassant ? b[m.to + (col === 'w' ? 8 : -8)] : b[m.to];
    b[m.to] = m.promo ? col + m.promo : p;
    b[m.from] = null;
    if (m.enPassant) b[m.to + (col === 'w' ? 8 : -8)] = null;
    if (m.castle) {
      const row = col === 'w' ? 7 : 0;
      if (m.castle === 'K') { b[idx(row, 5)] = b[idx(row, 7)]; b[idx(row, 7)] = null; }
      else { b[idx(row, 3)] = b[idx(row, 0)]; b[idx(row, 0)] = null; }
    }
    if (p[1] === 'K') { n.castling[col + 'K'] = false; n.castling[col + 'Q'] = false; }
    const corner = { 63: 'wK', 56: 'wQ', 7: 'bK', 0: 'bQ' };
    if (corner[m.from]) n.castling[corner[m.from]] = false;
    if (corner[m.to]) n.castling[corner[m.to]] = false;
    n.ep = m.double ? (m.from + m.to) / 2 : null;
    n.half = p[1] === 'P' || captured ? 0 : s.half + 1;
    if (col === 'b') n.full++;
    n.turn = other(col);
    return n;
  }

  function legalMoves(s) {
    return pseudoMoves(s).filter(m => !inCheck(apply(s, m), s.turn));
  }

  function insufficient(board) {
    const rest = board.filter(p => p && p[1] !== 'K');
    if (rest.length === 0) return true;
    if (rest.length === 1 && 'BN'.includes(rest[0][1])) return true;
    return false;
  }

  function positionKey(s) {
    return s.board.map(p => p || '-').join('') + s.turn + JSON.stringify(s.castling) + s.ep;
  }

  function result(s, keys = []) {
    const moves = legalMoves(s);
    if (moves.length === 0) {
      return inCheck(s)
        ? { over: true, text: `Schachmatt! ${s.turn === 'w' ? 'Schwarz' : 'Weiß'} gewinnt.` }
        : { over: true, text: 'Patt – Remis.' };
    }
    if (s.half >= 100) return { over: true, text: 'Remis (50-Züge-Regel).' };
    if (insufficient(s.board)) return { over: true, text: 'Remis (ungenügendes Material).' };
    const k = positionKey(s);
    if (keys.filter(x => x === k).length >= 3) return { over: true, text: 'Remis (dreifache Stellungswiederholung).' };
    return { over: false };
  }

  function san(s, m) {
    const p = s.board[m.from];
    if (m.castle) return m.castle === 'K' ? 'O-O' : 'O-O-O';
    const cap = s.board[m.to] || m.enPassant;
    let out = '';
    if (p[1] === 'P') {
      if (cap) out += FILES[m.from % 8] + 'x';
      out += sqName(m.to);
      if (m.promo) out += '=' + m.promo;
    } else {
      out += p[1];
      const others = legalMoves(s).filter(o => o.to === m.to && o.from !== m.from && s.board[o.from] === p);
      if (others.length) {
        const sameFile = others.some(o => o.from % 8 === m.from % 8);
        const sameRank = others.some(o => Math.floor(o.from / 8) === Math.floor(m.from / 8));
        if (!sameFile) out += FILES[m.from % 8];
        else if (!sameRank) out += sqName(m.from)[1];
        else out += sqName(m.from);
      }
      if (cap) out += 'x';
      out += sqName(m.to);
    }
    const n = apply(s, m);
    if (inCheck(n)) out += legalMoves(n).length ? '+' : '#';
    return out;
  }

  // --- AI: material + piece-square tables, alpha-beta with move ordering ---
  const VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
  const PST = {
    P: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5,
        0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
    N: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30,
        -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
    B: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10,
        -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
    R: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5,
        -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
    Q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5,
        0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
    K: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
        -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10,
        20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20],
  };

  function evaluate(board) {
    let score = 0;
    for (let i = 0; i < 64; i++) {
      const p = board[i];
      if (!p) continue;
      const t = p[1], v = VAL[t] + PST[t][p[0] === 'w' ? i : (7 - Math.floor(i / 8)) * 8 + (i % 8)];
      score += p[0] === 'w' ? v : -v;
    }
    return score;
  }

  function order(s, moves) {
    const score = m => {
      const cap = s.board[m.to];
      return (cap ? 10 * VAL[cap[1]] - VAL[s.board[m.from][1]] : 0) + (m.promo === 'Q' ? 800 : 0);
    };
    return moves.sort((a, b) => score(b) - score(a));
  }

  function quiesce(s, alpha, beta, left) {
    const stand = (s.turn === 'w' ? 1 : -1) * evaluate(s.board);
    if (stand >= beta || !left) return stand;
    if (stand > alpha) alpha = stand;
    const caps = legalMoves(s).filter(m => s.board[m.to] || m.enPassant || m.promo);
    for (const m of order(s, caps)) {
      const v = -quiesce(apply(s, m), -beta, -alpha, left - 1);
      if (v >= beta) return v;
      if (v > alpha) alpha = v;
    }
    return alpha;
  }

  function search(s, depth, alpha, beta) {
    const moves = legalMoves(s);
    const sign = s.turn === 'w' ? 1 : -1;
    if (!moves.length) return inCheck(s) ? -100000 - depth : 0;
    if (depth === 0) return quiesce(s, alpha, beta, 4);
    for (const m of order(s, moves)) {
      const v = -search(apply(s, m), depth - 1, -beta, -alpha);
      if (v >= beta) return v;
      if (v > alpha) alpha = v;
    }
    return alpha;
  }

  function bestMove(s, depth = 3) {
    let best = null, alpha = -Infinity;
    const moves = legalMoves(s);
    for (let i = moves.length - 1; i > 0; i--) { // shuffle so equal moves vary
      const j = Math.floor(Math.random() * (i + 1));
      [moves[i], moves[j]] = [moves[j], moves[i]];
    }
    for (const m of order(s, moves)) {
      const v = -search(apply(s, m), depth - 1, -Infinity, -alpha);
      if (v > alpha) { alpha = v; best = m; }
    }
    return best;
  }

  return { initial, legalMoves, apply, inCheck, result, san, bestMove, positionKey, kingSq, sqName };
})();

if (typeof module !== 'undefined') module.exports = Chess;
