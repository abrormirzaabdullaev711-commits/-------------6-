import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Trophy } from 'lucide-react';

function emptyGrid() {
  return Array.from({ length: 4 }, () => Array(4).fill(0));
}

function addRandomTile(grid) {
  const empty = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (grid[r][c] === 0) empty.push([r, c]);
    }
  }
  if (empty.length === 0) return grid;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  const copy = grid.map((row) => [...row]);
  copy[r][c] = Math.random() < 0.9 ? 2 : 4;
  return copy;
}

function initGrid() {
  return addRandomTile(addRandomTile(emptyGrid()));
}

function slideRow(row) {
  const nonZero = row.filter((v) => v !== 0);
  const merged = [];
  let gained = 0;
  for (let i = 0; i < nonZero.length; i++) {
    if (nonZero[i] === nonZero[i + 1]) {
      const val = nonZero[i] * 2;
      merged.push(val);
      gained += val;
      i++;
    } else {
      merged.push(nonZero[i]);
    }
  }
  while (merged.length < 4) merged.push(0);
  return { row: merged, gained };
}

function rotateCW(grid) {
  return grid[0].map((_, c) => grid.map((row) => row[c]).reverse());
}

const TILE_COLORS = {
  0: 'bg-slate-900/90 text-transparent border-slate-800',
  2: 'bg-slate-800 text-slate-100 border-slate-700',
  4: 'bg-indigo-950 text-indigo-100 border-indigo-700/60',
  8: 'bg-cyan-700 text-white border-cyan-400/60',
  16: 'bg-indigo-600 text-white border-indigo-400/60',
  32: 'bg-purple-600 text-white border-purple-400/60',
  64: 'bg-fuchsia-600 text-white border-fuchsia-400/60',
  128: 'bg-amber-500 text-slate-950 border-amber-300',
  256: 'bg-orange-500 text-white border-orange-300',
  512: 'bg-emerald-500 text-slate-950 border-emerald-300',
  1024: 'bg-rose-500 text-white border-rose-300',
  2048: 'bg-yellow-400 text-slate-950 border-yellow-200 shadow-lg shadow-yellow-400/40',
};

export default function Game2048({ onFinishMatch }) {
  const [grid, setGrid] = useState(initGrid);
  const [score, setScore] = useState(0);
  const [moves, setMoves] = useState(0);
  const [submitted, setSubmitted] = useState(false);

  const move = useCallback(
    (dir) => {
      // dir: 0=left, 1=down, 2=right, 3=up
      let current = grid.map((r) => [...r]);
      for (let i = 0; i < dir; i++) current = rotateCW(current);

      let totalGained = 0;
      const next = current.map((row) => {
        const res = slideRow(row);
        totalGained += res.gained;
        return res.row;
      });

      let restored = next;
      for (let i = 0; i < (4 - dir) % 4; i++) restored = rotateCW(restored);

      const changed = JSON.stringify(restored) !== JSON.stringify(grid);
      if (!changed) return;

      const withNew = addRandomTile(restored);
      setGrid(withNew);
      setScore((s) => s + totalGained);
      setMoves((m) => m + 1);
    },
    [grid]
  );

  useEffect(() => {
    const onKey = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
        if (e.key === 'ArrowLeft') move(0);
        if (e.key === 'ArrowDown') move(1);
        if (e.key === 'ArrowRight') move(2);
        if (e.key === 'ArrowUp') move(3);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move]);

  const reset = () => {
    setGrid(initGrid());
    setScore(0);
    setMoves(0);
    setSubmitted(false);
  };

  const saveProgress = () => {
    if (submitted || score === 0) return;
    setSubmitted(true);
    onFinishMatch?.({
      score,
      result: score >= 1024 ? 'win' : 'completed',
      moves,
      difficulty: 'classic',
      timeSeconds: 0,
    });
  };

  return (
    <div className="anim-board-reveal mx-auto max-w-md space-y-4">
      <div className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
        <div>
          <p className="text-[11px] uppercase text-slate-400">Score</p>
          <p className="text-xl font-black text-cyan-300">{score}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={saveProgress}
            disabled={submitted || score === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/20 px-3 py-2 text-xs font-bold text-amber-200 ring-1 ring-amber-500/40 disabled:opacity-40 cursor-pointer"
          >
            <Trophy className="h-3.5 w-3.5" />
            {submitted ? 'Saved!' : 'Submit Score'}
          </button>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-slate-200 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2.5 rounded-3xl border border-slate-800 bg-slate-950 p-3.5 shadow-2xl">
        {grid.flat().map((val, idx) => (
          <div
            key={`${idx}-${val}`}
            className={`anim-tile-pop flex aspect-square items-center justify-center rounded-2xl border text-xl font-black sm:text-2xl ${
              TILE_COLORS[val] || 'bg-amber-400 text-slate-950 border-amber-200'
            }`}
          >
            {val || ''}
          </div>
        ))}
      </div>

      <div className="flex flex-col items-center gap-1.5 pt-1">
        <button
          type="button"
          onClick={() => move(3)}
          className="rounded-xl border border-slate-700 bg-slate-900 p-2.5 text-slate-200 hover:border-cyan-400 cursor-pointer"
          aria-label="Slide up"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => move(0)}
            className="rounded-xl border border-slate-700 bg-slate-900 p-2.5 text-slate-200 hover:border-cyan-400 cursor-pointer"
            aria-label="Slide left"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => move(1)}
            className="rounded-xl border border-slate-700 bg-slate-900 p-2.5 text-slate-200 hover:border-cyan-400 cursor-pointer"
            aria-label="Slide down"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => move(2)}
            className="rounded-xl border border-slate-700 bg-slate-900 p-2.5 text-slate-200 hover:border-cyan-400 cursor-pointer"
            aria-label="Slide right"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
