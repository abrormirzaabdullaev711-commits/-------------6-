import { useCallback, useEffect, useState } from 'react';
import { Brain, CheckCircle2, Play, PlusCircle, Sparkles, Trophy, X, XCircle } from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { quizzesApi } from '../api/playfuleduApi';
import ErrorMessage from '../components/ErrorMessage';
import { useAuth } from '../context/AuthContext';

export default function QuizzesPage() {
  const { isAuthenticated, updateUser } = useAuth();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeQuiz, setActiveQuiz] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [newQuiz, setNewQuiz] = useState({
    title: '',
    subject: 'Computer Science',
    difficulty: 'Medium',
    prompt: '',
    optionA: '',
    optionB: '',
    optionC: '',
    correctIndex: 0,
    explanation: '',
  });

  const loadQuizzes = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await quizzesApi.list();
      setQuizzes(res.quizzes || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load quizzes.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQuizzes();
  }, [loadQuizzes]);

  const startQuiz = (quiz) => {
    setActiveQuiz(quiz);
    setAnswers(Array(quiz.questions.length).fill(-1));
    setResult(null);
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    setSubmitting(true);
    try {
      const res = await quizzesApi.submit(activeQuiz._id, answers);
      setResult(res);
      if (res.user) updateUser(res.user);
      loadQuizzes();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not submit quiz.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateQuiz = async (e) => {
    e.preventDefault();
    try {
      const res = await quizzesApi.create({
        title: newQuiz.title.trim(),
        subject: newQuiz.subject.trim(),
        difficulty: newQuiz.difficulty,
        xpReward: 60,
        questions: [
          {
            prompt: newQuiz.prompt.trim(),
            options: [newQuiz.optionA.trim(), newQuiz.optionB.trim(), newQuiz.optionC.trim()].filter(
              Boolean
            ),
            correctIndex: Number(newQuiz.correctIndex),
            explanation: newQuiz.explanation.trim(),
          },
        ],
      });
      setQuizzes((prev) => [res.quiz, ...prev]);
      setCreateOpen(false);
      setNewQuiz({
        title: '',
        subject: 'Computer Science',
        difficulty: 'Medium',
        prompt: '',
        optionA: '',
        optionB: '',
        optionC: '',
        correctIndex: 0,
        explanation: '',
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to create quiz.'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="anim-slide-up flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="anim-pulse-glow flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/25 to-cyan-500/25 text-emerald-300 ring-1 ring-emerald-500/40">
            <Brain className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Interactive Quizzes</h1>
            <p className="text-sm text-slate-400">
              Test your mastery in Chess, CS, Math, and Physics to earn XP!
            </p>
          </div>
        </div>
        {isAuthenticated && (
          <button
            type="button"
            onClick={() => setCreateOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
          >
            <PlusCircle className="h-4 w-4" />
            Create Quiz
          </button>
        )}
      </div>

      {createOpen && (
        <form
          onSubmit={handleCreateQuiz}
          className="anim-pop-in space-y-3 rounded-2xl border border-emerald-500/30 bg-slate-900/85 p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">New Quick Quiz</h2>
            <button type="button" onClick={() => setCreateOpen(false)} className="text-slate-400 cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Quiz Title"
              value={newQuiz.title}
              onChange={(e) => setNewQuiz((p) => ({ ...p, title: e.target.value }))}
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              required
              placeholder="Subject"
              value={newQuiz.subject}
              onChange={(e) => setNewQuiz((p) => ({ ...p, subject: e.target.value }))}
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <select
              value={newQuiz.difficulty}
              onChange={(e) => setNewQuiz((p) => ({ ...p, difficulty: e.target.value }))}
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
            >
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>
          <input
            type="text"
            required
            placeholder="Question Prompt"
            value={newQuiz.prompt}
            onChange={(e) => setNewQuiz((p) => ({ ...p, prompt: e.target.value }))}
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
          />
          <div className="grid gap-2 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Option 1"
              value={newQuiz.optionA}
              onChange={(e) => setNewQuiz((p) => ({ ...p, optionA: e.target.value }))}
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              required
              placeholder="Option 2"
              value={newQuiz.optionB}
              onChange={(e) => setNewQuiz((p) => ({ ...p, optionB: e.target.value }))}
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              required
              placeholder="Option 3"
              value={newQuiz.optionC}
              onChange={(e) => setNewQuiz((p) => ({ ...p, optionC: e.target.value }))}
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={newQuiz.correctIndex}
              onChange={(e) => setNewQuiz((p) => ({ ...p, correctIndex: Number(e.target.value) }))}
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
            >
              <option value={0}>Correct: Option 1</option>
              <option value={1}>Correct: Option 2</option>
              <option value={2}>Correct: Option 3</option>
            </select>
            <input
              type="text"
              placeholder="Short explanation (optional)"
              value={newQuiz.explanation}
              onChange={(e) => setNewQuiz((p) => ({ ...p, explanation: e.target.value }))}
              className="flex-1 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
            >
              Publish Quiz
            </button>
          </div>
        </form>
      )}

      {error && <ErrorMessage message={error} onRetry={loadQuizzes} />}

      {/* Active Quiz Player */}
      {activeQuiz && (
        <div className="anim-board-reveal relative overflow-hidden rounded-3xl border border-cyan-500/35 bg-slate-900/90 p-6">
          {result?.percentage === 100 && (
            <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-around">
              {['🎉', '✨', '🏆', '⚡', '🎯', '🌟'].map((icon, i) => (
                <span
                  key={i}
                  className="anim-confetti text-xl"
                  style={{ animationDelay: `${i * 180}ms` }}
                >
                  {icon}
                </span>
              ))}
            </div>
          )}

          <div className="mb-5 flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <span className="text-xs font-bold text-cyan-300">{activeQuiz.subject}</span>
              <h2 className="text-xl font-black text-white">{activeQuiz.title}</h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveQuiz(null)}
              className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              Close
            </button>
          </div>

          <div className="space-y-5">
            {activeQuiz.questions.map((q, qIdx) => {
              const rev = result?.review?.[qIdx];
              return (
                <div
                  key={q._id || qIdx}
                  className="rounded-2xl border border-slate-800 bg-slate-950/75 p-4"
                >
                  <p className="text-sm font-bold text-white">
                    {qIdx + 1}. {q.prompt}
                  </p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt, oIdx) => {
                      const chosen = answers[qIdx] === oIdx;
                      const isCorrectOpt = rev && rev.correctIndex === oIdx;
                      const isWrongChosen = rev && chosen && !rev.isCorrect;

                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={Boolean(result)}
                          onClick={() =>
                            setAnswers((prev) => prev.map((a, i) => (i === qIdx ? oIdx : a)))
                          }
                          className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition cursor-pointer ${
                            isCorrectOpt
                              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                              : isWrongChosen
                                ? 'anim-shake border-rose-500 bg-rose-500/20 text-rose-200'
                                : chosen
                                  ? 'border-cyan-400 bg-cyan-500/20 text-white'
                                  : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <span>{opt}</span>
                          {isCorrectOpt && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                          {isWrongChosen && <XCircle className="h-4 w-4 text-rose-400" />}
                        </button>
                      );
                    })}
                  </div>
                  {rev?.explanation && (
                    <p className="mt-2.5 text-xs text-indigo-300">💡 {rev.explanation}</p>
                  )}
                </div>
              );
            })}
          </div>

          {!result ? (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmitQuiz}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 px-6 py-3 text-sm font-bold text-white cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              {submitting ? 'Grading...' : 'Submit Answers'}
            </button>
          ) : (
            <div className="anim-pop-in mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-500/40 bg-emerald-950/35 p-4">
              <div className="flex items-center gap-3">
                <Trophy className="h-8 w-8 text-amber-400 anim-trophy" />
                <div>
                  <p className="text-base font-black text-white">
                    Score: {result.correctCount}/{result.totalQuestions} ({result.percentage}%)
                  </p>
                  <p className="text-xs font-semibold text-emerald-300">
                    +{result.xpEarned} XP awarded!
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => startQuiz(activeQuiz)}
                className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
              >
                Retry Quiz
              </button>
            </div>
          )}
        </div>
      )}

      {/* Quiz Grid */}
      {!loading && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {quizzes.map((quiz, idx) => (
            <article
              key={quiz._id}
              style={{ animationDelay: `${idx * 65}ms` }}
              className="anim-slide-up flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-slate-900/75 p-5 transition hover:-translate-y-1 hover:border-emerald-500/45"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                    {quiz.subject}
                  </span>
                  <span className="rounded-lg bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-300">
                    +{quiz.xpReward} XP
                  </span>
                </div>
                <h3 className="mt-3 text-base font-extrabold text-white">{quiz.title}</h3>
                <p className="mt-1.5 line-clamp-2 text-xs text-slate-400">{quiz.description}</p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-3 text-xs text-slate-400">
                <span>
                  {quiz.questions?.length || 0} questions • {quiz.difficulty}
                </span>
                <button
                  type="button"
                  onClick={() => startQuiz(quiz)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Start
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
