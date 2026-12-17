import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bot,
  Crown,
  FlipVertical2,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Swords,
  Trophy,
  Undo2,
  Users,
} from 'lucide-react';
import {
  PIECE_UNICODE,
  PIECE_VALUES,
  applyMove,
  chooseAiMove,
  createInitialGameState,
  evaluateGameStatus,
  findKing,
  formatMoveNotation,
  getLegalMovesForSquare,
} from '../../utils/chessEngine';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export default function ChessGame({ onFinishMatch, isAuthenticated }) {
  const [gameState, setGameState] = useState(createInitialGameState);
  const [history, setHistory] = useState([]); // [{ state, move, notation, captured }]
  const [selected, setSelected] = useState(null); // { r, c }
  const [mode, setMode] = useState('ai'); // 'ai' | 'pvp'
  const [difficulty, setDifficulty] = useState('medium');
  const [flipped, setFlipped] = useState(false);
  const [pendingPromotion, setPendingPromotion] = useState(null);
  const [hintMove, setHintMove] = useState(null);
  const [aiThinking, setAiThinking] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [scoreSubmitted, setScoreSubmitted] = useState(false);
  const [rewardBanner, setRewardBanner] = useState('');

  const gameEval = useMemo(() => evaluateGameStatus(gameState), [gameState]);
  const isGameOver =
    gameEval.status === 'checkmate' ||
    gameEval.status === 'stalemate' ||
    gameEval.status === 'draw';

  const legalMovesForSelected = useMemo(() => {
    if (!selected) return [];
    return getLegalMovesForSquare(gameState, selected.r, selected.c);
  }, [gameState, selected]);

  const kingInCheckSquare = useMemo(() => {
    if (!gameEval.inCheck) return null;
    return findKing(gameState.board, gameState.turn);
  }, [gameEval.inCheck, gameState.board, gameState.turn]);

  const lastMove = history.length > 0 ? history[history.length - 1].move : null;

  const capturedByWhite = useMemo(
    () => history.filter((h) => h.captured && h.captured.color === 'b').map((h) => h.captured),
    [history]
  );
  const capturedByBlack = useMemo(
    () => history.filter((h) => h.captured && h.captured.color === 'w').map((h) => h.captured),
    [history]
  );

  const materialBalance = useMemo(() => {
    const wPts = capturedByWhite.reduce((acc, p) => acc + (PIECE_VALUES[p.type] || 0), 0);
    const bPts = capturedByBlack.reduce((acc, p) => acc + (PIECE_VALUES[p.type] || 0), 0);
    return Math.round((wPts - bPts) / 100);
  }, [capturedByWhite, capturedByBlack]);

  // Match timer
  useEffect(() => {
    if (isGameOver || history.length === 0) return undefined;
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [isGameOver, history.length]);

  const commitMove = useCallback((move) => {
    setGameState((prev) => {
      const { nextState, capturedPiece } = applyMove(prev, move);
      const notation = formatMoveNotation(prev, move, nextState, capturedPiece);
      setHistory((h) => [
        ...h,
        { state: prev, move, notation, captured: capturedPiece },
      ]);
      return nextState;
    });
    setSelected(null);
    setHintMove(null);
  }, []);

  // AI Turn (plays Black)
  useEffect(() => {
    if (mode !== 'ai' || gameState.turn !== 'b' || isGameOver) return undefined;
    setAiThinking(true);
    const timer = setTimeout(() => {
      const aiMove = chooseAiMove(gameState, difficulty);
      if (aiMove) {
        commitMove(aiMove);
      }
      setAiThinking(false);
    }, 360);
    return () => clearTimeout(timer);
  }, [mode, gameState, difficulty, isGameOver, commitMove]);

  // Auto-submit score when match ends
  useEffect(() => {
    if (!isGameOver || scoreSubmitted || !onFinishMatch) return;
    setScoreSubmitted(true);

    let result = 'draw';
    let score = 400;
    if (gameEval.status === 'checkmate') {
      if (mode === 'pvp') {
        result = 'win';
        score = Math.max(300, 1200 - history.length * 10);
      } else {
        result = gameEval.winner === 'w' ? 'win' : 'loss';
        const diffBonus = difficulty === 'hard' ? 450 : difficulty === 'medium' ? 250 : 100;
        score =
          gameEval.winner === 'w'
            ? Math.max(500, 1300 + diffBonus - history.length * 8)
            : 180;
      }
    }

    onFinishMatch({
      score,
      result,
      moves: history.length,
      difficulty: mode === 'ai' ? difficulty : '2-player',
      timeSeconds: elapsedSec,
    }).then((res) => {
      if (res?.xpEarned) {
        setRewardBanner(`+${res.xpEarned} XP earned! Chess ELO updated.`);
      }
    });
  }, [
    isGameOver,
    scoreSubmitted,
    onFinishMatch,
    gameEval,
    mode,
    difficulty,
    history.length,
    elapsedSec,
  ]);

  const handleSquareClick = (r, c) => {
    if (isGameOver || aiThinking) return;
    if (mode === 'ai' && gameState.turn === 'b') return;

    const matchingMoves = legalMovesForSelected.filter((m) => m.toR === r && m.toC === c);
    if (matchingMoves.length > 0) {
      if (matchingMoves.some((m) => m.promotion)) {
        setPendingPromotion(matchingMoves);
      } else {
        commitMove(matchingMoves[0]);
      }
      return;
    }

    const clickedPiece = gameState.board[r][c];
    if (clickedPiece && clickedPiece.color === gameState.turn) {
      if (selected && selected.r === r && selected.c === c) {
        setSelected(null);
      } else {
        setSelected({ r, c });
      }
    } else {
      setSelected(null);
    }
  };

  const handleUndo = () => {
    if (history.length === 0 || aiThinking) return;
    const stepsBack = mode === 'ai' && gameState.turn === 'w' && history.length >= 2 ? 2 : 1;
    const targetIndex = Math.max(0, history.length - stepsBack);
    setGameState(history[targetIndex].state);
    setHistory((h) => h.slice(0, targetIndex));
    setSelected(null);
    setHintMove(null);
    setScoreSubmitted(false);
    setRewardBanner('');
  };

  const handleReset = () => {
    setGameState(createInitialGameState());
    setHistory([]);
    setSelected(null);
    setPendingPromotion(null);
    setHintMove(null);
    setElapsedSec(0);
    setScoreSubmitted(false);
    setRewardBanner('');
  };

  const handleHint = () => {
    if (isGameOver || aiThinking) return;
    const suggested = chooseAiMove(gameState, 'medium');
    if (suggested) {
      setHintMove(suggested);
      setSelected({ r: suggested.fromR, c: suggested.fromC });
    }
  };

  const rows = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const cols = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];

  const movePairs = [];
  for (let i = 0; i < history.length; i += 2) {
    movePairs.push({
      num: Math.floor(i / 2) + 1,
      white: history[i]?.notation,
      black: history[i + 1]?.notation,
    });
  }

  return (
    <div className="anim-board-reveal grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Left/Center: Chessboard */}
      <div className="xl:col-span-7 flex flex-col items-center">
        {/* Top Controls */}
        <div className="mb-4 flex w-full max-w-[540px] flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900/80 p-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setMode('ai');
                handleReset();
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                mode === 'ai'
                  ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Bot className="h-3.5 w-3.5" />
              vs AI
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('pvp');
                handleReset();
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                mode === 'pvp'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              2 Players
            </button>
          </div>

          {mode === 'ai' && (
            <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-950 p-1">
              {['easy', 'medium', 'hard'].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficulty(lvl)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold capitalize transition cursor-pointer ${
                    difficulty === lvl
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleHint}
              disabled={isGameOver || aiThinking}
              title="Suggest best move"
              className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-2 text-amber-300 transition hover:bg-amber-500/20 disabled:opacity-40 cursor-pointer"
            >
              <Lightbulb className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              title="Flip board"
              className="rounded-xl border border-slate-700 bg-slate-800 p-2 text-slate-200 transition hover:bg-slate-700 cursor-pointer"
            >
              <FlipVertical2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0 || aiThinking}
              title="Undo move"
              className="rounded-xl border border-slate-700 bg-slate-800 p-2 text-slate-200 transition hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              title="New Match"
              className="rounded-xl border border-cyan-500/40 bg-cyan-500/15 p-2 text-cyan-200 transition hover:bg-cyan-500/25 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Captured by Black (top) */}
        <div className="mb-2 flex w-full max-w-[540px] items-center justify-between px-1 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-slate-300">
              {mode === 'ai' ? `PlayfulBot (${difficulty})` : 'Black Player'}
            </span>
            {aiThinking && (
              <span className="anim-pulse-glow rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] font-bold text-indigo-300">
                Thinking...
              </span>
            )}
            <div className="flex items-center text-base leading-none text-slate-200">
              {capturedByBlack.map((p, idx) => (
                <span key={idx} className="anim-chess-capture">
                  {PIECE_UNICODE.w[p.type]}
                </span>
              ))}
              {materialBalance < 0 && (
                <span className="ml-1 text-[11px] font-bold text-amber-300">
                  +{Math.abs(materialBalance)}
                </span>
              )}
            </div>
          </div>
          <span className="font-mono text-xs text-slate-400">
            {String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:
            {String(elapsedSec % 60).padStart(2, '0')}
          </span>
        </div>

        {/* 8x8 Chessboard */}
        <div className="anim-neon-border relative aspect-square w-full max-w-[540px] overflow-hidden rounded-2xl border-2 border-indigo-500/40 bg-slate-900 shadow-2xl shadow-indigo-950/50">
          <div className="grid h-full w-full grid-cols-8 grid-rows-8">
            {rows.map((r) =>
              cols.map((c) => {
                const isDark = (r + c) % 2 === 1;
                const piece = gameState.board[r][c];
                const isSelected = selected?.r === r && selected?.c === c;
                const legalTarget = legalMovesForSelected.find(
                  (m) => m.toR === r && m.toC === c
                );
                const isLastMove =
                  lastMove &&
                  ((lastMove.fromR === r && lastMove.fromC === c) ||
                    (lastMove.toR === r && lastMove.toC === c));
                const isCheckSq = kingInCheckSquare?.r === r && kingInCheckSquare?.c === c;
                const isHintSq =
                  hintMove &&
                  ((hintMove.fromR === r && hintMove.fromC === c) ||
                    (hintMove.toR === r && hintMove.toC === c));

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => handleSquareClick(r, c)}
                    className={`relative flex items-center justify-center select-none transition-colors cursor-pointer ${
                      isDark ? 'bg-slate-800/95' : 'bg-slate-200/90'
                    } ${isSelected ? 'ring-4 ring-inset ring-cyan-400 bg-cyan-500/30' : ''} ${
                      isLastMove && !isSelected
                        ? isDark
                          ? 'bg-indigo-900/75'
                          : 'bg-amber-200/80'
                        : ''
                    } ${isHintSq ? 'ring-2 ring-inset ring-amber-400' : ''} ${
                      isCheckSq ? 'anim-check-pulse bg-rose-600/75' : ''
                    }`}
                  >
                    {/* Coordinate labels */}
                    {c === cols[0] && (
                      <span
                        className={`pointer-events-none absolute left-1 top-0.5 text-[10px] font-bold ${
                          isDark ? 'text-slate-400' : 'text-slate-600'
                        }`}
                      >
                        {8 - r}
                      </span>
                    )}
                    {r === rows[7] && (
                      <span
                        className={`pointer-events-none absolute bottom-0.5 right-1 text-[10px] font-bold ${
                          isDark ? 'text-slate-400' : 'text-slate-600'
                        }`}
                      >
                        {FILES[c]}
                      </span>
                    )}

                    {/* Legal move indicator */}
                    {legalTarget && !piece && (
                      <span className="h-3.5 w-3.5 rounded-full bg-cyan-400/70 shadow-sm shadow-cyan-400/50" />
                    )}
                    {legalTarget && piece && (
                      <span className="pointer-events-none absolute inset-1 rounded-full border-4 border-rose-400/80" />
                    )}

                    {/* Chess piece */}
                    {piece && (
                      <span
                        className={`text-3xl sm:text-4xl md:text-[2.6rem] leading-none transition-transform ${
                          piece.color === 'w'
                            ? 'text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.85)]'
                            : 'text-slate-950 drop-shadow-[0_1px_1px_rgba(255,255,255,0.45)]'
                        } ${isSelected ? 'anim-chess-bounce' : 'hover:scale-110'}`}
                      >
                        {PIECE_UNICODE[piece.color][piece.type]}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Pawn Promotion Picker Modal */}
          {pendingPromotion && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm">
              <div className="anim-pop-in rounded-2xl border border-cyan-500/40 bg-slate-900 p-5 text-center shadow-2xl">
                <p className="mb-3 text-sm font-bold text-white">Choose Promotion Piece</p>
                <div className="flex items-center gap-3">
                  {['q', 'r', 'b', 'n'].map((type) => {
                    const promoMove = pendingPromotion.find((m) => m.promotion === type);
                    const color = gameState.turn;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          setPendingPromotion(null);
                          if (promoMove) commitMove(promoMove);
                        }}
                        className="flex h-14 w-14 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-4xl text-white transition hover:scale-110 hover:border-cyan-400 cursor-pointer"
                      >
                        {PIECE_UNICODE[color][type]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Checkmate / Draw Overlay */}
          {isGameOver && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
              <div className="anim-pop-in relative max-w-sm overflow-hidden rounded-3xl border border-amber-400/40 bg-slate-900/95 p-6 text-center shadow-2xl">
                <div className="anim-trophy mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-lg">
                  <Trophy className="h-7 w-7" />
                </div>
                <h3 className="text-xl font-extrabold text-white">
                  {gameEval.status === 'checkmate'
                    ? `${gameEval.winner === 'w' ? 'White' : 'Black'} Wins by Checkmate!`
                    : gameEval.status === 'stalemate'
                      ? 'Stalemate — Draw!'
                      : 'Match Drawn!'}
                </h3>
                <p className="mt-1 text-xs text-slate-300">
                  Completed in {history.length} half-moves • {elapsedSec}s
                </p>
                {rewardBanner && (
                  <p className="mt-3 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-200">
                    {rewardBanner}
                  </p>
                )}
                {!isAuthenticated && (
                  <p className="mt-2 text-[11px] text-amber-300">
                    Sign in to save your Chess ELO & earn XP!
                  </p>
                )}
                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg transition hover:brightness-110 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  Play Again
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Captured by White (bottom) */}
        <div className="mt-2 flex w-full max-w-[540px] items-center justify-between px-1 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-cyan-200">White (You)</span>
            <div className="flex items-center text-base leading-none text-slate-300">
              {capturedByWhite.map((p, idx) => (
                <span key={idx} className="anim-chess-capture">
                  {PIECE_UNICODE.b[p.type]}
                </span>
              ))}
              {materialBalance > 0 && (
                <span className="ml-1 text-[11px] font-bold text-emerald-300">
                  +{materialBalance}
                </span>
              )}
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              gameEval.inCheck
                ? 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40'
                : gameState.turn === 'w'
                  ? 'bg-cyan-500/15 text-cyan-300'
                  : 'bg-purple-500/15 text-purple-300'
            }`}
          >
            <Swords className="h-3 w-3" />
            {gameEval.inCheck
              ? `${gameState.turn === 'w' ? 'White' : 'Black'} in CHECK!`
              : `${gameState.turn === 'w' ? 'White' : 'Black'} to move`}
          </span>
        </div>
      </div>

      {/* Right Column: Match Info & Move History */}
      <div className="xl:col-span-5 space-y-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="flex items-center gap-2.5">
            <Crown className="h-5 w-5 text-amber-400 anim-crown" />
            <h3 className="text-base font-bold text-white">Chess Master Arena</h3>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Complete rules supported: Castling, En Passant, Pawn Promotion, Check & Checkmate detection, plus a 3-tier tactical AI bot.
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
              <p className="text-[11px] text-slate-400">Moves</p>
              <p className="text-base font-extrabold text-white">{history.length}</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
              <p className="text-[11px] text-slate-400">Mode</p>
              <p className="text-base font-extrabold text-cyan-300">
                {mode === 'ai' ? 'vs AI' : '2P'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
              <p className="text-[11px] text-slate-400">Reward</p>
              <p className="text-base font-extrabold text-amber-300">+75 XP</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="flex items-center gap-2 text-sm font-bold text-white">
              <Sparkles className="h-4 w-4 text-cyan-400" />
              Move History
            </h4>
            <span className="text-xs text-slate-500">{movePairs.length} turns</span>
          </div>
          {movePairs.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-800 py-8 text-center text-xs text-slate-500">
              Click any white piece to begin your opening!
            </p>
          ) : (
            <div className="max-h-[290px] space-y-1 overflow-y-auto pr-1 text-xs">
              {movePairs.map((row) => (
                <div
                  key={row.num}
                  className="grid grid-cols-12 items-center rounded-lg bg-slate-950/60 px-3 py-1.5"
                >
                  <span className="col-span-2 font-mono text-slate-500">{row.num}.</span>
                  <span className="col-span-5 font-semibold text-slate-100">{row.white}</span>
                  <span className="col-span-5 font-semibold text-indigo-300">
                    {row.black || ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
