import { useEffect, useState } from 'react';
import { RotateCcw, Sparkles, Trophy } from 'lucide-react';

const SYMBOLS = ['⚛️', '🧬', '♟️', '🚀', '💻', '📐', '🔭', '🧠', '⚡', '🎯'];

function buildDeck(pairCount) {
  const chosen = SYMBOLS.slice(0, pairCount);
  const deck = [...chosen, ...chosen].map((symbol, idx) => ({
    id: idx,
    symbol,
    matched: false,
  }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export default function MemoryGame({ onFinishMatch }) {
  const [pairCount, setPairCount] = useState(8);
  const [cards, setCards] = useState(() => buildDeck(8));
  const [flipped, setFlipped] = useState([]);
  const [moves, setMoves] = useState(0);
  const [streak, setStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [won, setWon] = useState(false);
  const [locked, setLocked] = useState(false);
  const [xpBanner, setXpBanner] = useState('');

  useEffect(() => {
    if (won || moves === 0) return undefined;
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [won, moves]);

  const reset = (pairs = pairCount) => {
    setPairCount(pairs);
    setCards(buildDeck(pairs));
    setFlipped([]);
    setMoves(0);
    setStreak(0);
    setScore(0);
    setElapsed(0);
    setWon(false);
    setLocked(false);
    setXpBanner('');
  };

  const handleFlip = (index) => {
    if (locked || won) return;
    if (flipped.includes(index) || cards[index].matched) return;

    const nextFlipped = [...flipped, index];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = nextFlipped;
      if (cards[a].symbol === cards[b].symbol) {
        const nextStreak = streak + 1;
        const gained = 100 * Math.min(3, nextStreak);
        const nextScore = score + gained;
        setStreak(nextStreak);
        setScore(nextScore);

        const updated = cards.map((c, idx) =>
          idx === a || idx === b ? { ...c, matched: true } : c
        );
        setCards(updated);
        setFlipped([]);

        if (updated.every((c) => c.matched)) {
          const finalScore = Math.max(200, nextScore + Math.max(0, 300 - elapsed * 3));
          setScore(finalScore);
          setWon(true);
          onFinishMatch?.({
            score: finalScore,
            result: 'win',
            moves: moves + 1,
            difficulty: pairCount === 10 ? '4x5' : '4x4',
            timeSeconds: elapsed,
          }).then((res) => {
            if (res?.xpEarned) setXpBanner(`+${res.xpEarned} XP earned!`);
          });
        }
      } else {
        setStreak(0);
        setLocked(true);
        setTimeout(() => {
          setFlipped([]);
          setLocked(false);
        }, 650);
      }
    }
  };

  return (
    <div className="anim-board-reveal mx-auto max-w-2xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-cyan-500/15 px-3 py-1.5 text-xs font-bold text-cyan-300">
            Score: {score}
          </div>
          <div className="rounded-xl bg-purple-500/15 px-3 py-1.5 text-xs font-bold text-purple-300">
            Streak: x{Math.max(1, Math.min(3, streak))}
          </div>
          <div className="rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300">
            Moves: {moves} • {elapsed}s
          </div>
        </div>

        <div className="flex items-center gap-2">
          {[8, 10].map((cnt) => (
            <button
              key={cnt}
              type="button"
              onClick={() => reset(cnt)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                pairCount === cnt
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-700 bg-slate-800 text-slate-300'
              }`}
            >
              {cnt === 8 ? '4x4' : '4x5'}
            </button>
          ))}
          <button
            type="button"
            onClick={() => reset(pairCount)}
            className="inline-flex items-center gap-1 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart
          </button>
        </div>
      </div>

      {won && (
        <div className="anim-pop-in flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-950/35 p-4">
          <div className="flex items-center gap-3">
            <Trophy className="h-7 w-7 text-amber-400 anim-trophy" />
            <div>
              <p className="text-sm font-bold text-white">All Pairs Matched! Final Score: {score}</p>
              <p className="text-xs text-emerald-300">{xpBanner || 'Great memory momentum!'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => reset(pairCount)}
            className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
          >
            Play Again
          </button>
        </div>
      )}

      <div className={`grid gap-3 ${pairCount === 10 ? 'grid-cols-5' : 'grid-cols-4'}`}>
        {cards.map((card, idx) => {
          const isRevealed = flipped.includes(idx) || card.matched;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleFlip(idx)}
              className={`aspect-square rounded-2xl border text-3xl sm:text-4xl font-bold transition duration-200 cursor-pointer flex items-center justify-center ${
                card.matched
                  ? 'anim-pop-in border-emerald-400/60 bg-emerald-500/20 shadow-lg shadow-emerald-500/15'
                  : isRevealed
                    ? 'anim-flip-3d border-cyan-400/70 bg-indigo-950/80 shadow-lg shadow-cyan-500/20'
                    : 'border-slate-700/80 bg-gradient-to-br from-slate-900 to-slate-800 hover:-translate-y-1 hover:border-indigo-400/60'
              }`}
            >
              {isRevealed ? (
                <span>{card.symbol}</span>
              ) : (
                <Sparkles className="h-6 w-6 text-indigo-400/60" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
