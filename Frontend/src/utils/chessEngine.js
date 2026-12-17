export const PIECE_UNICODE = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
};

export const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

const PAWN_TABLE = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 27, 27, 10, 5, 5],
  [0, 0, 0, 24, 24, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -22, -22, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_TABLE = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 12, 16, 16, 12, 0, -30],
  [-30, 6, 16, 22, 22, 16, 6, -30],
  [-30, 0, 16, 22, 22, 16, 0, -30],
  [-30, 6, 12, 16, 16, 12, 6, -30],
  [-40, -20, 0, 6, 6, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const BISHOP_TABLE = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 8, 12, 12, 8, 0, -10],
  [-10, 6, 6, 12, 12, 6, 6, -10],
  [-10, 0, 12, 12, 12, 12, 0, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 6, 0, 0, 0, 0, 6, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export function squareName(r, c) {
  return `${FILES[c]}${8 - r}`;
}

export function createInitialGameState() {
  const backRank = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let c = 0; c < 8; c++) {
    board[0][c] = { color: 'b', type: backRank[c] };
    board[1][c] = { color: 'b', type: 'p' };
    board[6][c] = { color: 'w', type: 'p' };
    board[7][c] = { color: 'w', type: backRank[c] };
  }
  return {
    board,
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassant: null, // { r, c }
    halfMoveClock: 0,
    fullMoveNumber: 1,
  };
}

function cloneBoard(board) {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

function cloneState(state) {
  return {
    board: cloneBoard(state.board),
    turn: state.turn,
    castling: { ...state.castling },
    enPassant: state.enPassant ? { ...state.enPassant } : null,
    halfMoveClock: state.halfMoveClock,
    fullMoveNumber: state.fullMoveNumber,
  };
}

function inBounds(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export function findKing(board, color) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color && p.type === 'k') return { r, c };
    }
  }
  return null;
}

export function isSquareAttacked(board, targetR, targetC, attackerColor) {
  // Pawn attacks
  const pawnDir = attackerColor === 'w' ? 1 : -1;
  for (const dc of [-1, 1]) {
    const pr = targetR + pawnDir;
    const pc = targetC + dc;
    if (inBounds(pr, pc)) {
      const p = board[pr][pc];
      if (p && p.color === attackerColor && p.type === 'p') return true;
    }
  }

  // Knight attacks
  const knightOffsets = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of knightOffsets) {
    const nr = targetR + dr;
    const nc = targetC + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p && p.color === attackerColor && p.type === 'n') return true;
    }
  }

  // King attacks
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const kr = targetR + dr;
      const kc = targetC + dc;
      if (inBounds(kr, kc)) {
        const p = board[kr][kc];
        if (p && p.color === attackerColor && p.type === 'k') return true;
      }
    }
  }

  // Rook / Queen orthogonal rays
  const ortho = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of ortho) {
    let r = targetR + dr;
    let c = targetC + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === attackerColor && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Bishop / Queen diagonal rays
  const diag = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (const [dr, dc] of diag) {
    let r = targetR + dr;
    let c = targetC + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === attackerColor && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return false;
}

export function isKingInCheck(board, color) {
  const king = findKing(board, color);
  if (!king) return false;
  return isSquareAttacked(board, king.r, king.c, color === 'w' ? 'b' : 'w');
}

function generatePseudoMovesForSquare(state, r, c) {
  const { board, castling, enPassant } = state;
  const piece = board[r][c];
  if (!piece) return [];

  const moves = [];
  const enemy = piece.color === 'w' ? 'b' : 'w';

  if (piece.type === 'p') {
    const dir = piece.color === 'w' ? -1 : 1;
    const startRow = piece.color === 'w' ? 6 : 1;
    const promoRow = piece.color === 'w' ? 0 : 7;

    // 1 step forward
    if (inBounds(r + dir, c) && !board[r + dir][c]) {
      if (r + dir === promoRow) {
        for (const promo of ['q', 'r', 'b', 'n']) {
          moves.push({ fromR: r, fromC: c, toR: r + dir, toC: c, promotion: promo });
        }
      } else {
        moves.push({ fromR: r, fromC: c, toR: r + dir, toC: c });
        // 2 steps forward
        if (r === startRow && !board[r + 2 * dir][c]) {
          moves.push({ fromR: r, fromC: c, toR: r + 2 * dir, toC: c, isDoublePawn: true });
        }
      }
    }

    // Diagonal captures + En Passant
    for (const dc of [-1, 1]) {
      const nr = r + dir;
      const nc = c + dc;
      if (!inBounds(nr, nc)) continue;
      const target = board[nr][nc];
      if (target && target.color === enemy) {
        if (nr === promoRow) {
          for (const promo of ['q', 'r', 'b', 'n']) {
            moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, promotion: promo, isCapture: true });
          }
        } else {
          moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, isCapture: true });
        }
      } else if (enPassant && enPassant.r === nr && enPassant.c === nc) {
        moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, isEnPassant: true, isCapture: true });
      }
    }
    return moves;
  }

  if (piece.type === 'n') {
    const offsets = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of offsets) {
      const nr = r + dr;
      const nc = c + dc;
      if (!inBounds(nr, nc)) continue;
      const target = board[nr][nc];
      if (!target || target.color === enemy) {
        moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, isCapture: Boolean(target) });
      }
    }
    return moves;
  }

  if (piece.type === 'k') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        const target = board[nr][nc];
        if (!target || target.color === enemy) {
          moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, isCapture: Boolean(target) });
        }
      }
    }

    // Castling
    const homeRow = piece.color === 'w' ? 7 : 0;
    if (r === homeRow && c === 4 && !isSquareAttacked(board, r, c, enemy)) {
      const canK = piece.color === 'w' ? castling.wK : castling.bK;
      if (
        canK &&
        !board[homeRow][5] &&
        !board[homeRow][6] &&
        board[homeRow][7]?.type === 'r' &&
        board[homeRow][7]?.color === piece.color &&
        !isSquareAttacked(board, homeRow, 5, enemy) &&
        !isSquareAttacked(board, homeRow, 6, enemy)
      ) {
        moves.push({ fromR: r, fromC: c, toR: homeRow, toC: 6, isCastle: 'K' });
      }

      const canQ = piece.color === 'w' ? castling.wQ : castling.bQ;
      if (
        canQ &&
        !board[homeRow][3] &&
        !board[homeRow][2] &&
        !board[homeRow][1] &&
        board[homeRow][0]?.type === 'r' &&
        board[homeRow][0]?.color === piece.color &&
        !isSquareAttacked(board, homeRow, 3, enemy) &&
        !isSquareAttacked(board, homeRow, 2, enemy)
      ) {
        moves.push({ fromR: r, fromC: c, toR: homeRow, toC: 2, isCastle: 'Q' });
      }
    }
    return moves;
  }

  const dirs = [];
  if (piece.type === 'r' || piece.type === 'q') {
    dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
  }
  if (piece.type === 'b' || piece.type === 'q') {
    dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
  }

  for (const [dr, dc] of dirs) {
    let nr = r + dr;
    let nc = c + dc;
    while (inBounds(nr, nc)) {
      const target = board[nr][nc];
      if (!target) {
        moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
      } else {
        if (target.color === enemy) {
          moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, isCapture: true });
        }
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  return moves;
}

export function applyMove(state, move) {
  const next = cloneState(state);
  const { board } = next;
  const moving = board[move.fromR][move.fromC];
  let captured = board[move.toR][move.toC];

  board[move.fromR][move.fromC] = null;

  if (move.isEnPassant) {
    const capRow = moving.color === 'w' ? move.toR + 1 : move.toR - 1;
    captured = board[capRow][move.toC];
    board[capRow][move.toC] = null;
  }

  if (move.isCastle === 'K') {
    board[move.toR][5] = board[move.toR][7];
    board[move.toR][7] = null;
  } else if (move.isCastle === 'Q') {
    board[move.toR][3] = board[move.toR][0];
    board[move.toR][0] = null;
  }

  board[move.toR][move.toC] = move.promotion
    ? { color: moving.color, type: move.promotion }
    : { ...moving };

  // Update castling rights
  if (moving.type === 'k') {
    if (moving.color === 'w') {
      next.castling.wK = false;
      next.castling.wQ = false;
    } else {
      next.castling.bK = false;
      next.castling.bQ = false;
    }
  }
  if (moving.type === 'r') {
    if (move.fromR === 7 && move.fromC === 7) next.castling.wK = false;
    if (move.fromR === 7 && move.fromC === 0) next.castling.wQ = false;
    if (move.fromR === 0 && move.fromC === 7) next.castling.bK = false;
    if (move.fromR === 0 && move.fromC === 0) next.castling.bQ = false;
  }
  if (captured?.type === 'r') {
    if (move.toR === 7 && move.toC === 7) next.castling.wK = false;
    if (move.toR === 7 && move.toC === 0) next.castling.wQ = false;
    if (move.toR === 0 && move.toC === 7) next.castling.bK = false;
    if (move.toR === 0 && move.toC === 0) next.castling.bQ = false;
  }

  next.enPassant = move.isDoublePawn
    ? { r: (move.fromR + move.toR) / 2, c: move.fromC }
    : null;

  if (moving.type === 'p' || captured) {
    next.halfMoveClock = 0;
  } else {
    next.halfMoveClock += 1;
  }

  if (state.turn === 'b') {
    next.fullMoveNumber += 1;
  }
  next.turn = state.turn === 'w' ? 'b' : 'w';

  return { nextState: next, capturedPiece: captured };
}

export function getLegalMovesForSquare(state, r, c) {
  const piece = state.board[r][c];
  if (!piece || piece.color !== state.turn) return [];
  const pseudo = generatePseudoMovesForSquare(state, r, c);
  return pseudo.filter((move) => {
    const { nextState } = applyMove(state, move);
    return !isKingInCheck(nextState.board, piece.color);
  });
}

export function getAllLegalMoves(state) {
  const all = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (p && p.color === state.turn) {
        all.push(...getLegalMovesForSquare(state, r, c));
      }
    }
  }
  return all;
}

function hasInsufficientMaterial(board) {
  const pieces = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.type !== 'k') pieces.push(p);
    }
  }
  if (pieces.length === 0) return true;
  if (pieces.length === 1 && (pieces[0].type === 'n' || pieces[0].type === 'b')) return true;
  return false;
}

export function evaluateGameStatus(state) {
  const legalMoves = getAllLegalMoves(state);
  const inCheck = isKingInCheck(state.board, state.turn);

  if (legalMoves.length === 0) {
    if (inCheck) {
      return {
        status: 'checkmate',
        winner: state.turn === 'w' ? 'b' : 'w',
        inCheck: true,
      };
    }
    return { status: 'stalemate', winner: 'draw', inCheck: false };
  }

  if (state.halfMoveClock >= 100 || hasInsufficientMaterial(state.board)) {
    return { status: 'draw', winner: 'draw', inCheck };
  }

  return { status: inCheck ? 'check' : 'playing', winner: null, inCheck };
}

export function formatMoveNotation(prevState, move, nextState, capturedPiece) {
  if (move.isCastle === 'K') return 'O-O';
  if (move.isCastle === 'Q') return 'O-O-O';

  const moving = prevState.board[move.fromR][move.fromC];
  const pieceLetter = moving.type === 'p' ? '' : moving.type.toUpperCase();
  const captureSign = capturedPiece || move.isEnPassant ? 'x' : '';
  const pawnPrefix = moving.type === 'p' && captureSign ? FILES[move.fromC] : '';
  const dest = squareName(move.toR, move.toC);
  const promoSuffix = move.promotion ? `=${move.promotion.toUpperCase()}` : '';
  const nextEval = evaluateGameStatus(nextState);
  const checkSuffix =
    nextEval.status === 'checkmate' ? '#' : nextEval.inCheck ? '+' : '';

  return `${pieceLetter}${pawnPrefix}${captureSign}${dest}${promoSuffix}${checkSuffix}`;
}

function evaluateBoardScore(board) {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      let val = PIECE_VALUES[p.type] || 0;
      const tableRow = p.color === 'w' ? r : 7 - r;
      if (p.type === 'p') val += PAWN_TABLE[tableRow][c];
      else if (p.type === 'n') val += KNIGHT_TABLE[tableRow][c];
      else if (p.type === 'b') val += BISHOP_TABLE[tableRow][c];
      score += p.color === 'w' ? val : -val;
    }
  }
  return score;
}

function orderMoves(moves, board) {
  return [...moves].sort((a, b) => {
    const capA = board[a.toR][a.toC] ? PIECE_VALUES[board[a.toR][a.toC].type] : 0;
    const capB = board[b.toR][b.toC] ? PIECE_VALUES[board[b.toR][b.toC].type] : 0;
    const promoA = a.promotion ? 800 : 0;
    const promoB = b.promotion ? 800 : 0;
    return capB + promoB - (capA + promoA);
  });
}

function minimax(state, depth, alpha, beta, maximizingWhite) {
  const legalMoves = getAllLegalMoves(state);
  if (legalMoves.length === 0) {
    if (isKingInCheck(state.board, state.turn)) {
      return maximizingWhite ? -50000 - depth : 50000 + depth;
    }
    return 0;
  }
  if (depth === 0) {
    return evaluateBoardScore(state.board);
  }

  const ordered = orderMoves(legalMoves, state.board);

  if (maximizingWhite) {
    let best = -Infinity;
    for (const m of ordered) {
      const { nextState } = applyMove(state, m);
      const val = minimax(nextState, depth - 1, alpha, beta, false);
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of ordered) {
      const { nextState } = applyMove(state, m);
      const val = minimax(nextState, depth - 1, alpha, beta, true);
      if (val < best) best = val;
      if (val < beta) beta = val;
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function chooseAiMove(state, difficulty = 'medium') {
  const moves = getAllLegalMoves(state);
  if (moves.length === 0) return null;

  const isWhiteTurn = state.turn === 'w';
  if (difficulty === 'easy') {
    const ordered = orderMoves(moves, state.board);
    const pool = ordered.slice(0, Math.min(6, ordered.length));
    return pool[Math.floor(Math.random() * pool.length)];
  }

  const depth = difficulty === 'hard' ? 3 : 2;
  const ordered = orderMoves(moves, state.board);
  let bestMove = ordered[0];
  let bestScore = isWhiteTurn ? -Infinity : Infinity;

  for (const m of ordered) {
    const { nextState } = applyMove(state, m);
    const score = minimax(nextState, depth - 1, -Infinity, Infinity, !isWhiteTurn);
    if (isWhiteTurn ? score > bestScore : score < bestScore) {
      bestScore = score;
      bestMove = m;
    }
  }
  return bestMove;
}
