import { useMemo, useState } from 'react';
import { HelpCircle, RotateCcw, Sparkles, Trophy } from 'lucide-react';

const WORDS = [
  { word: 'CHECKMATE', hint: 'Chess move that traps the enemy king with no escape' },
  { word: 'ALGORITHM', hint: 'Step-by-step procedure for solving a computational problem' },
  { word: 'QUANTUM', hint: 'Physics branch studying subatomic discrete packets of energy' },
  { word: 'DERIVATIVE', hint: 'Instantaneous rate of change in calculus' },
  { word: 'ENPASSANT', hint: 'Special chess pawn capture right after a two-square advance' },
  { word: 'RECURSION', hint: 'When a function calls itself until reaching a base case' },
  { word: 'CASTLING', hint: 'Special chess move moving the king and rook simultaneously' },
  { word: 'KEYFRAMES', hint: 'CSS rule defining intermediate steps in an animation sequence' },
];

function scramble(word) {
  const arr = word.split('');
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  const joined = arr.join('');
  return joined === word ? word.split('').reverse().join('') : joined;
}

export default function WordScrambleGame({ onFinishMatch }) {
  const [index, setIndex] = useState(0);
  const [guess, setGuess] = useState('');
  const [score, setScore] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [shake, setShake] = useState(false);
  const [done, setDone] = useState(false);
  const [xpBanner, setXpBanner] = useState('');

  const current = WORDS[index];
  const scrambled = useMemo(() => scramble(current.word), [current.word]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (done) return;
    if (guess.trim().toUpperCase() === current.word) {
      const gained = showHint ? 70 : 120;
      const nextScore = score + gained;
      setScore(nextScore);
      setGuess('');
      setShowHint(false);

      if (index + 1 >= WORDS.length) {
        setDone(true);
        onFinishMatch?.({
          score: nextScore,
          result: 'win',
          moves: WORDS.length,
          difficulty: 'stem-chess',
          timeSeconds: 0,
        }).then((res) => {
          if (res?.xpEarned) setXpBanner(`+${res.xpEarned} XP earned!`);
        });
      } else {
        setIndex((i) => i + 1);
      }
    } else {
      setShake(true);
      setTimeout(() => setShake(false), 400);
    }
  };

  const reset = () => {
    setIndex(0);
    setGuess('');
    setScore(0);
    setShowHint(false);
    setDone(false);
    setXpBanner('');
  };

  if (done) {
    return (
      <div className="anim-pop-in mx-auto max-w-lg rounded-3xl border border-emerald-500/40 bg-slate-900/90 p-8 text-center">
        <Trophy className="anim-trophy mx-auto mb-3 h-12 w-12 text-amber-400" />
        <h3 className="text-2xl font-black text-white">Vocabulary Master!</h3>
        <p className="mt-1 text-sm text-slate-300">Final Score: {score}</p>
        {xpBanner && (
          <p className="mt-2 inline-block rounded-xl bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
            {xpBanner}
          </p>
        )}
        <div className="mt-5">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="anim-board-reveal mx-auto max-w-xl space-y-5">
      <div className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-4 text-xs font-bold">
        <span className="text-cyan-300">
          Word {index + 1} / {WORDS.length}
        </span>
        <span className="rounded-xl bg-amber-500/15 px-3 py-1 text-amber-300">
          Score: {score}
        </span>
      </div>

      <div
        className={`rounded-3xl border border-slate-800 bg-slate-900/90 p-7 text-center ${
          shake ? 'anim-shake border-rose-500/60' : ''
        }`}
      >
        <div className="flex flex-wrap justify-center gap-2">
          {scrambled.split('').map((ch, idx) => (
            <span
              key={`${index}-${idx}`}
              className="anim-tile-pop flex h-11 w-10 items-center justify-center rounded-xl border border-indigo-500/40 bg-indigo-950/70 text-xl font-black text-white shadow"
              style={{ animationDelay: `${idx * 40}ms` }}
            >
              {ch}
            </span>
          ))}
        </div>

        {showHint && (
          <p className="anim-pop-in mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-200">
            Hint: {current.hint}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            placeholder="Type unscrambled word..."
            className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-center text-sm font-bold uppercase tracking-widest text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 px-5 py-3 text-sm font-bold text-white cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            Check
          </button>
        </form>

        <div className="mt-4 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => setShowHint(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            Show Hint (-50 pts)
          </button>
        </div>
      </div>
    </div>
  );
}
