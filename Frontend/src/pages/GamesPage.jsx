import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Brain,
  Calculator,
  Crown,
  Gamepad2,
  Grid2X2,
  Keyboard,
  MessageSquare,
  Send,
  Sparkles,
  Trophy,
  Type,
} from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { commentsApi, gamesApi } from '../api/playfuleduApi';
import ErrorMessage from '../components/ErrorMessage';
import ChessGame from '../components/games/ChessGame';
import Game2048 from '../components/games/Game2048';
import MathBlitzGame from '../components/games/MathBlitzGame';
import MemoryGame from '../components/games/MemoryGame';
import TypingGame from '../components/games/TypingGame';
import WordScrambleGame from '../components/games/WordScrambleGame';
import { useAuth } from '../context/AuthContext';

const GAME_ICON_MAP = {
  chess: Crown,
  memory: Brain,
  math: Calculator,
  word: Type,
  typing: Keyboard,
  puzzle: Grid2X2,
};

export default function GamesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated, updateUser } = useAuth();

  const [games, setGames] = useState([]);
  const [selectedGame, setSelectedGame] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const playSlug = searchParams.get('play');

  const loadGameExtras = useCallback(async (gameId) => {
    if (!gameId) return;
    try {
      const [boardRes, commentsRes] = await Promise.all([
        gamesApi.leaderboard(gameId, 10),
        commentsApi.list({ gameId }),
      ]);
      setLeaderboard(boardRes.leaderboard || []);
      setComments(commentsRes || []);
    } catch {
      // ignore non-critical extras failure
    }
  }, []);

  const fetchGames = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await gamesApi.list();
      const list = res.games || [];
      setGames(list);
      const initial =
        list.find((g) => g.slug === playSlug) ||
        list.find((g) => g.type === 'chess') ||
        list[0] ||
        null;
      setSelectedGame(initial);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load PlayfulEdu games.'));
    } finally {
      setLoading(false);
    }
  }, [playSlug]);

  useEffect(() => {
    fetchGames();
  }, [fetchGames]);

  useEffect(() => {
    if (selectedGame?._id) {
      loadGameExtras(selectedGame._id);
    }
  }, [selectedGame?._id, loadGameExtras]);

  const handleSelectGame = (game) => {
    setSelectedGame(game);
    setNotice('');
    setSearchParams({ play: game.slug });
  };

  const handleFinishMatch = useCallback(
    async (payload) => {
      if (!selectedGame?._id || !isAuthenticated) return null;
      try {
        const res = await gamesApi.submitScore(selectedGame._id, payload);
        if (res.user) updateUser(res.user);
        if (res.leaderboard) setLeaderboard(res.leaderboard);
        setNotice(`Score saved! +${res.xpEarned} XP earned.`);
        return res;
      } catch (err) {
        setNotice(extractErrorMessage(err, 'Could not submit score.'));
        return null;
      }
    },
    [selectedGame?._id, isAuthenticated, updateUser]
  );

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || !selectedGame?._id || !isAuthenticated) return;
    try {
      const created = await commentsApi.create({
        text: commentText.trim(),
        gameId: selectedGame._id,
      });
      setComments((prev) => [created, ...prev]);
      setCommentText('');
    } catch (err) {
      setNotice(extractErrorMessage(err, 'Failed to post comment.'));
    }
  };

  const renderActiveGame = () => {
    if (!selectedGame) return null;
    switch (selectedGame.type) {
      case 'chess':
        return <ChessGame onFinishMatch={handleFinishMatch} isAuthenticated={isAuthenticated} />;
      case 'memory':
        return <MemoryGame onFinishMatch={handleFinishMatch} />;
      case 'math':
        return <MathBlitzGame onFinishMatch={handleFinishMatch} />;
      case 'word':
        return <WordScrambleGame onFinishMatch={handleFinishMatch} />;
      case 'typing':
        return <TypingGame onFinishMatch={handleFinishMatch} />;
      case 'puzzle':
        return <Game2048 onFinishMatch={handleFinishMatch} />;
      default:
        return <ChessGame onFinishMatch={handleFinishMatch} isAuthenticated={isAuthenticated} />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="anim-slide-up relative overflow-hidden rounded-3xl border border-amber-500/25 bg-gradient-to-br from-slate-900 via-indigo-950/50 to-amber-950/25 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="anim-pulse-glow flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 text-slate-950 shadow-lg">
              <Gamepad2 className="h-6 w-6" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                <Sparkles className="h-3.5 w-3.5 anim-twinkle" />
                playfulEdu Arcade
              </span>
              <h1 className="text-2xl font-black text-white sm:text-3xl">
                Chess Arena & Brain Games
              </h1>
            </div>
          </div>
          {notice && (
            <div className="anim-pop-in rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-200">
              {notice}
            </div>
          )}
        </div>
      </section>

      {error ? (
        <ErrorMessage message={error} onRetry={fetchGames} />
      ) : loading ? (
        <div className="h-96 animate-pulse rounded-3xl border border-slate-800 bg-slate-900/60" />
      ) : (
        <>
          {/* Game Selector Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {games.map((g, idx) => {
              const Icon = GAME_ICON_MAP[g.type] || Gamepad2;
              const isSelected = selectedGame?._id === g._id;
              return (
                <button
                  key={g._id}
                  type="button"
                  onClick={() => handleSelectGame(g)}
                  style={{ animationDelay: `${idx * 55}ms` }}
                  className={`anim-slide-up group flex flex-col items-start gap-2 rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                    isSelected
                      ? 'anim-neon-border border-cyan-400 bg-gradient-to-br from-indigo-950/90 to-slate-900 shadow-lg shadow-cyan-500/15'
                      : 'border-slate-800 bg-slate-900/70 hover:-translate-y-1 hover:border-indigo-500/40'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                        g.type === 'chess'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-cyan-500/15 text-cyan-300'
                      }`}
                    >
                      <Icon className="h-5 w-5 anim-wiggle" />
                    </div>
                    <span className="rounded-lg bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                      +{g.xpReward} XP
                    </span>
                  </div>
                  <div>
                    <p className="line-clamp-1 text-xs font-extrabold text-white">{g.title}</p>
                    <p className="text-[10px] text-slate-400">{g.category}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Game Arena */}
          {selectedGame && (
            <div className="rounded-3xl border border-slate-800/90 bg-slate-900/50 p-4 sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
                <div>
                  <h2 className="text-xl font-extrabold text-white">{selectedGame.title}</h2>
                  <p className="text-xs text-slate-400">{selectedGame.description}</p>
                </div>
                <span className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-bold text-indigo-300">
                  {selectedGame.playsCount || 0} plays
                </span>
              </div>

              {renderActiveGame()}
            </div>
          )}

          {/* Game Leaderboard + Game Comments */}
          {selectedGame && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
                  <Trophy className="h-4 w-4 text-amber-400 anim-trophy" />
                  {selectedGame.title} Top Scores
                </h3>
                {leaderboard.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">
                    No scores recorded yet. Be the first champion!
                  </p>
                ) : (
                  <div className="space-y-2">
                    {leaderboard.map((entry, idx) => (
                      <div
                        key={entry._id || idx}
                        className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/70 px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`flex h-6 w-6 items-center justify-center rounded-lg font-extrabold ${
                              idx === 0
                                ? 'bg-amber-400 text-slate-950'
                                : idx === 1
                                  ? 'bg-slate-300 text-slate-950'
                                  : idx === 2
                                    ? 'bg-orange-400 text-slate-950'
                                    : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <span className="font-semibold text-white">@{entry.username}</span>
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] capitalize text-slate-400">
                            {entry.difficulty}
                          </span>
                        </div>
                        <span className="font-extrabold text-cyan-300">{entry.score} pts</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
                  <MessageSquare className="h-4 w-4 text-cyan-400" />
                  Player Tactics & Comments
                </h3>
                <form onSubmit={handlePostComment} className="mb-4 flex gap-2">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    disabled={!isAuthenticated}
                    placeholder={
                      isAuthenticated ? 'Share a strategy tip...' : 'Sign in to comment...'
                    }
                    className="flex-1 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!isAuthenticated || !commentText.trim()}
                    className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 px-3.5 py-2 text-xs font-bold text-white disabled:opacity-40 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>

                <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                  {comments.length === 0 ? (
                    <p className="py-5 text-center text-xs text-slate-500">
                      No comments yet on {selectedGame.title}.
                    </p>
                  ) : (
                    comments.map((c) => (
                      <div
                        key={c._id}
                        className="rounded-xl border border-slate-800/80 bg-slate-950/60 px-3 py-2 text-xs"
                      >
                        <p className="font-bold text-cyan-300">@{c.user?.username || 'player'}</p>
                        <p className="mt-0.5 text-slate-200">{c.text}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
