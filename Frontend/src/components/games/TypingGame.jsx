import { useEffect, useState } from 'react';
import { Keyboard, RotateCcw, Trophy } from 'lucide-react';

const PROMPTS = [
  'const chessMove = evaluateBoard(state, depth);',
  'Binary search divides sorted arrays in logarithmic time.',
  'CSS @keyframes bring playfulEdu interfaces to life.',
  'Knights leap in an L-shape while bishops glide diagonally.',
];

export default function TypingGame({ onFinishMatch }) {
  const [promptIdx, setPromptIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [startedAt, setStartedAt] = useState(null);
  const [finished, setFinished] = useState(false);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [xpBanner, setXpBanner] = useState('');

  const target = PROMPTS[promptIdx];

  useEffect(() => {
    if (!startedAt || finished) return;
    let correct = 0;
    for (let i = 0; i < typed.length; i++) {
      if (typed[i] === target[i]) correct++;
    }
    setAccuracy(typed.length ? Math.round((correct / typed.length) * 100) : 100);

    const mins = Math.max(0.05, (Date.now() - startedAt) / 60000);
    setWpm(Math.round(typed.length / 5 / mins));

    if (typed === target) {
      setFinished(true);
      const sec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      const finalWpm = Math.round(target.length / 5 / (sec / 60));
      const score = Math.max(150, finalWpm * 12 + accuracy * 3);
      setWpm(finalWpm);
      onFinishMatch?.({
        score,
        result: 'win',
        moves: target.length,
        difficulty: 'code',
        timeSeconds: sec,
      }).then((res) => {
        if (res?.xpEarned) setXpBanner(`+${res.xpEarned} XP earned!`);
      });
    }
  }, [typed, target, startedAt, finished, accuracy, onFinishMatch]);

  const handleChange = (e) => {
    const val = e.target.value;
    if (!startedAt && val.length > 0) {
      setStartedAt(Date.now());
    }
    setTyped(val);
  };

  const reset = (nextIdx = promptIdx) => {
    setPromptIdx(nextIdx);
    setTyped('');
    setStartedAt(null);
    setFinished(false);
    setWpm(0);
    setAccuracy(100);
    setXpBanner('');
  };

  return (
    <div className="anim-board-reveal mx-auto max-w-2xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 text-xs font-bold">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-cyan-300">
            <Keyboard className="h-4 w-4" />
            WPM: {wpm}
          </span>
          <span className="text-emerald-300">Accuracy: {accuracy}%</span>
        </div>
        <button
          type="button"
          onClick={() => reset((promptIdx + 1) % PROMPTS.length)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-slate-200 hover:bg-slate-700 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Next Prompt
        </button>
      </div>

      <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-6">
        <p className="mb-4 font-mono text-base leading-relaxed sm:text-lg">
          {target.split('').map((ch, idx) => {
            let color = 'text-slate-500';
            if (idx < typed.length) {
              color = typed[idx] === ch ? 'text-emerald-400' : 'text-rose-400 bg-rose-500/20';
            }
            const isCursor = idx === typed.length && !finished;
            return (
              <span key={idx} className={color}>
                {isCursor && (
                  <span className="anim-blink-cursor inline-block w-0.5 h-5 bg-cyan-400 align-middle mr-0.5" />
                )}
                {ch}
              </span>
            );
          })}
        </p>

        <input
          type="text"
          value={typed}
          onChange={handleChange}
          disabled={finished}
          placeholder="Start typing the prompt above..."
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 font-mono text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
        />

        {finished && (
          <div className="anim-pop-in mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-950/30 p-4">
            <div className="flex items-center gap-3">
              <Trophy className="h-7 w-7 text-amber-400 anim-trophy" />
              <div>
                <p className="text-sm font-bold text-white">
                  Completed at {wpm} WPM ({accuracy}% accuracy)
                </p>
                {xpBanner && <p className="text-xs text-emerald-300">{xpBanner}</p>}
              </div>
            </div>
            <button
              type="button"
              onClick={() => reset((promptIdx + 1) % PROMPTS.length)}
              className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
            >
              Next Challenge
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
