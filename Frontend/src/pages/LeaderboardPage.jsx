import { useCallback, useEffect, useState } from 'react';
import { Crown, Flame, Medal, Trophy, Zap } from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { usersApi } from '../api/playfuleduApi';
import ErrorMessage from '../components/ErrorMessage';

export default function LeaderboardPage() {
  const [sort, setSort] = useState('xp');
  const [leaders, setLeaders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLeaders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await usersApi.leaderboard({ sort, limit: 25 });
      setLeaders(res.leaders || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load leaderboard.'));
    } finally {
      setLoading(false);
    }
  }, [sort]);

  useEffect(() => {
    loadLeaders();
  }, [loadLeaders]);

  const topThree = leaders.slice(0, 3);

  return (
    <div className="space-y-6">
      <div className="anim-slide-up flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="anim-trophy flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400/25 to-orange-500/25 text-amber-300 ring-1 ring-amber-400/40">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">playfulEdu Leaderboard</h1>
            <p className="text-sm text-slate-400">
              Top learners by Experience Points and Chess Grandmaster ELO.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 p-1">
          <button
            type="button"
            onClick={() => setSort('xp')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold cursor-pointer ${
              sort === 'xp'
                ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            XP Scholars
          </button>
          <button
            type="button"
            onClick={() => setSort('chess')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold cursor-pointer ${
              sort === 'chess'
                ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Crown className="h-3.5 w-3.5" />
            Chess ELO
          </button>
        </div>
      </div>

      {error ? (
        <ErrorMessage message={error} onRetry={loadLeaders} />
      ) : loading ? (
        <div className="h-72 animate-pulse rounded-3xl border border-slate-800 bg-slate-900/60" />
      ) : (
        <>
          {/* Top 3 Podium */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {topThree.map((u, idx) => (
              <div
                key={u._id}
                style={{ animationDelay: `${idx * 90}ms` }}
                className={`anim-pop-in anim-shimmer-wrap rounded-3xl border p-5 text-center ${
                  idx === 0
                    ? 'border-amber-400/50 bg-gradient-to-b from-amber-500/15 to-slate-900 shadow-xl shadow-amber-500/10'
                    : 'border-slate-800 bg-slate-900/80'
                }`}
              >
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950 text-amber-300 ring-1 ring-amber-500/40">
                  {idx === 0 ? (
                    <Crown className="h-6 w-6 anim-crown" />
                  ) : (
                    <Medal className="h-6 w-6 text-cyan-300" />
                  )}
                </div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Rank #{idx + 1}
                </p>
                <h3 className="mt-1 text-lg font-extrabold text-white">{u.name}</h3>
                <p className="text-xs text-slate-400">@{u.username}</p>
                <div className="mt-4 flex items-center justify-center gap-3 text-xs font-bold">
                  <span className="rounded-lg bg-indigo-500/20 px-2.5 py-1 text-indigo-200">
                    {u.xp} XP
                  </span>
                  <span className="rounded-lg bg-amber-500/20 px-2.5 py-1 text-amber-200">
                    ♟ {u.chessRating} ELO
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Full Table */}
          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/75">
            <div className="divide-y divide-slate-800/80">
              {leaders.map((u, idx) => (
                <div
                  key={u._id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm transition hover:bg-slate-800/40"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 text-center font-mono text-xs font-bold text-slate-400">
                      #{idx + 1}
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/25 to-purple-500/25 text-xs font-bold uppercase text-cyan-200">
                      {u.username?.slice(0, 2)}
                    </div>
                    <div>
                      <p className="font-bold text-white">{u.name}</p>
                      <p className="text-xs text-slate-400">
                        @{u.username} • Level {u.level || Math.floor((u.xp || 0) / 100) + 1}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-bold">
                    <span className="inline-flex items-center gap-1 text-rose-300">
                      <Flame className="h-3.5 w-3.5" />
                      {u.streak || 1}d
                    </span>
                    <span className="text-amber-300">♟ {u.chessRating ?? 1200}</span>
                    <span className="rounded-lg bg-cyan-500/15 px-2.5 py-1 text-cyan-300">
                      {u.xp ?? 0} XP
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
