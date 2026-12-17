import { useEffect, useState } from 'react';
import { Flame, Play, RotateCcw, Timer, Trophy, Zap } from 'lucide-react';

function makeProblem(level = 1) {
  const ops = ['+', '-', '*'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  const max = 10 + level * 6;
  let a = Math.floor(Math.random() * max) + 2;
  let b = Math.floor(Math.random() * max) + 2;
  if (op === '-' && a < b) [a, b] = [b, a];
  if (op === '*') {
    a = Math.floor(Math.random() * (6 + level * 2)) + 2;
    b = Math.floor(Math.random() * 12) + 2;
  }
  const answer = op === '+' ? a + b : op === '-' ? a - b : a * b;
  const options = new Set([answer]);
  while (options.size < 4) {
    const offset = Math.floor(Math.random() * 13) - 6;
    if (offset !== 0) options.add(answer + offset);
  }
  return {
    prompt: `${a} ${op === '*' ? '×' : op} ${b} = ?`,
    answer,
    options: Array.from(options).sort(() => Math.random() - 0.5),
  };
}

export default function MathBlitzGame({ onFinishMatch }) {
  const [phase, setPhase] = useState('idle'); // idle | playing | done
  const [timeLeft, setTimeLeft] = useState(45);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [solved, setSolved] = useState(0);
  const [problem, setProblem] = useState(() => makeProblem(1));
  const [feedback, setFeedback] = useState(''); // 'correct' | 'wrong' | ''
  const [xpBanner, setXpBanner] = useState('');

  useEffect(() => {
    if (phase !== 'playing') return undefined;
    if (timeLeft <= 0) {
      setPhase('done');
      onFinishMatch?.({
        score,
        result: score >= 300 ? 'win' : 'completed',
        moves: solved,
        difficulty: 'blitz-45s',
        timeSeconds: 45,
      }).then((res) => {
        if (res?.xpEarned) setXpBanner(`+${res.xpEarned} XP earned!`);
      });
      return undefined;
    }
    const timer = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [phase, timeLeft, score, solved, onFinishMatch]);

  const startGame = () => {
    setPhase('playing');
    setTimeLeft(45);
    setScore(0);
    setStreak(0);
    setSolved(0);
    setProblem(makeProblem(1));
    setFeedback('');
    setXpBanner('');
  };

  const handleAnswer = (val) => {
    if (phase !== 'playing') return;
    if (val === problem.answer) {
      const nextStreak = streak + 1;
      const mult = Math.min(4, 1 + Math.floor(nextStreak / 3));
      setScore((s) => s + 25 * mult);
      setStreak(nextStreak);
      setSolved((c) => c + 1);
      setFeedback('correct');
      setProblem(makeProblem(1 + Math.floor(solved / 5)));
    } else {
      setStreak(0);
      setFeedback('wrong');
    }
    setTimeout(() => setFeedback(''), 320);
  };

  return (
    <div className="anim-board-reveal mx-auto max-w-xl space-y-5">
      <div className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-300">
            <Zap className="h-3.5 w-3.5" />
            {score} pts
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-300">
            <Flame className="h-3.5 w-3.5 anim-heartbeat" />
            Streak {streak}
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500/15 px-3 py-1.5 text-sm font-extrabold text-cyan-200">
          <Timer className="h-4 w-4" />
          {timeLeft}s
        </span>
      </div>

      {phase === 'idle' && (
        <div className="anim-pop-in rounded-3xl border border-indigo-500/30 bg-slate-900/85 p-8 text-center">
          <h3 className="text-2xl font-black text-white">45-Second Math Blitz</h3>
          <p className="mt-2 text-sm text-slate-400">
            Solve equations rapidly to stack up to 4x combo multipliers!
          </p>
          <button
            type="button"
            onClick={startGame}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg cursor-pointer"
          >
            <Play className="h-4 w-4 fill-current" />
            Start Blitz
          </button>
        </div>
      )}

      {phase === 'playing' && (
        <div
          className={`rounded-3xl border border-slate-800 bg-slate-900/90 p-7 text-center transition ${
            feedback === 'wrong'
              ? 'anim-shake border-rose-500/60'
              : feedback === 'correct'
                ? 'anim-pop-in border-emerald-500/60'
                : ''
          }`}
        >
          <div className="mb-5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-purple-500 transition-all duration-1000"
              style={{ width: `${(timeLeft / 45) * 100}%` }}
            />
          </div>
          <p className="text-4xl font-black tracking-tight text-white sm:text-5xl">
            {problem.prompt}
          </p>
          <div className="mt-7 grid grid-cols-2 gap-3">
            {problem.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleAnswer(opt)}
                className="rounded-2xl border border-slate-700 bg-slate-950 py-4 text-xl font-extrabold text-slate-100 transition hover:-translate-y-0.5 hover:border-cyan-400 hover:bg-indigo-950/60 cursor-pointer"
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className="anim-pop-in rounded-3xl border border-amber-500/40 bg-slate-900/90 p-8 text-center">
          <Trophy className="anim-trophy mx-auto mb-3 h-12 w-12 text-amber-400" />
          <h3 className="text-2xl font-black text-white">Time&apos;s Up!</h3>
          <p className="mt-1 text-sm text-slate-300">
            Score: <strong className="text-cyan-300">{score}</strong> • Solved:{' '}
            <strong className="text-white">{solved}</strong>
          </p>
          {xpBanner && (
            <p className="mt-3 inline-block rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300">
              {xpBanner}
            </p>
          )}
          <div className="mt-5">
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Play Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
