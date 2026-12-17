import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Brain,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  Flame,
  Gamepad2,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { videosApi } from '../api/playfuleduApi';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingSkeleton from '../components/LoadingSkeleton';
import { SUBJECT_CATEGORIES } from '../components/Sidebar';
import VideoCard from '../components/VideoCard';

const PAGE_LIMIT = 9;

const TICKER_ITEMS = [
  '♟️ Chess Master Arena (vs AI & 2-Player)',
  '⚡ 45s Math Blitz Arcade',
  '🧠 3D Memory Flip Lab',
  '⌨️ Speed Typing Code Lab',
  '🔢 Logic 2048 Powers',
  '🏆 Global XP & Chess ELO Rankings',
  '🎓 Bite-Sized STEM Video Lessons',
];

export default function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [videos, setVideos] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const search = searchParams.get('search') || '';
  const subject = searchParams.get('subject') || 'All';
  const author = searchParams.get('author') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);

  const fetchVideos = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { sort, page, limit: PAGE_LIMIT };
      if (search.trim()) params.search = search.trim();
      if (subject && subject !== 'All') params.subject = subject;
      if (author) params.author = author;

      const data = await videosApi.list(params);
      setVideos(data.videos || []);
      setPagination(
        data.pagination || {
          total: 0,
          page: 1,
          totalPages: 1,
          hasNextPage: false,
          hasPrevPage: false,
        }
      );
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load playfulEdu video lessons.'));
    } finally {
      setLoading(false);
    }
  }, [search, subject, author, sort, page]);

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'All') next.delete(key);
    else next.set(key, value);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const resetFilters = () => setSearchParams({});

  const hasActiveFilters = Boolean(search || (subject && subject !== 'All') || author);

  return (
    <div className="space-y-6">
      {/* Animated PlayfulEdu Hero */}
      <section className="anim-board-reveal anim-neon-border relative overflow-hidden rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-slate-900 via-indigo-950/50 to-purple-950/35 p-6 sm:p-8">
        <div className="anim-float pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="anim-float-reverse pointer-events-none absolute -bottom-12 left-1/3 h-44 w-44 rounded-full bg-fuchsia-500/15 blur-3xl" />

        {/* Floating decorative chess & wave glyphs */}
        <div className="pointer-events-none absolute right-6 top-6 hidden items-center gap-3 md:flex">
          <span className="anim-float text-4xl opacity-80 drop-shadow-lg">♞</span>
          <span className="anim-float-reverse text-4xl opacity-80 drop-shadow-lg">♛</span>
        </div>

        <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div className="space-y-3">
            <span className="anim-shimmer-wrap inline-flex items-center gap-1.5 rounded-full border border-cyan-500/35 bg-cyan-500/10 px-3 py-1 text-xs font-bold text-cyan-300">
              <Sparkles className="h-3.5 w-3.5 anim-twinkle" />
              Welcome to playfulEdu
            </span>
            <h1 className="text-2xl font-black tracking-tight text-white sm:text-4xl">
              Learn Smarter.{' '}
              <span className="anim-gradient bg-gradient-to-r from-cyan-400 via-indigo-400 to-amber-300 bg-clip-text text-transparent">
                Play Chess.
              </span>{' '}
              Earn XP.
            </h1>
            <p className="max-w-2xl text-sm text-slate-300/90">
              Watch bite-sized STEM & Chess strategy lessons, solve interactive quizzes, and compete in 6 brain-training games.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link
                to="/games?play=chess-arena"
                className="anim-pulse-glow inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
              >
                <Crown className="h-4 w-4 anim-crown" />
                Play Chess Now
              </Link>
              <Link
                to="/quizzes"
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25"
              >
                <Brain className="h-4 w-4" />
                Take a Quiz
              </Link>
              <Link
                to="/leaderboard"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-xs font-bold text-slate-200 transition hover:border-cyan-400/50"
              >
                <Trophy className="h-4 w-4 text-amber-400" />
                Rankings
              </Link>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-slate-800 bg-slate-950/80 p-1 md:self-end">
            <button
              type="button"
              onClick={() => updateParam('sort', 'newest')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                sort === 'newest'
                  ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              Newest
            </button>
            <button
              type="button"
              onClick={() => updateParam('sort', 'views')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                sort === 'views'
                  ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              Most Viewed
            </button>
          </div>
        </div>
      </section>

      {/* Animated Marquee Ticker */}
      <div className="overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900/60 py-2">
        <div className="anim-marquee flex w-max gap-8 whitespace-nowrap px-4 text-xs font-semibold text-cyan-300/90">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-2">
              <Gamepad2 className="h-3.5 w-3.5 text-amber-400" />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Subject Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {SUBJECT_CATEGORIES.map(({ label, value }) => {
          const isActive = subject.toLowerCase() === value.toLowerCase();
          return (
            <button
              key={value}
              type="button"
              onClick={() => updateParam('subject', value)}
              className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow-md shadow-cyan-500/20'
                  : 'border border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {hasActiveFilters && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-slate-900/50 px-4 py-2.5 text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-400">Active filters:</span>
            {search && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/15 px-2.5 py-1 font-medium text-cyan-300">
                Search: &quot;{search}&quot;
                <button
                  type="button"
                  onClick={() => updateParam('search', '')}
                  className="hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            )}
            {subject && subject !== 'All' && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-purple-500/15 px-2.5 py-1 font-medium text-purple-300">
                Subject: {subject}
                <button
                  type="button"
                  onClick={() => updateParam('subject', 'All')}
                  className="hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            )}
            {author && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/15 px-2.5 py-1 font-medium text-indigo-300">
                Author Filter
                <button
                  type="button"
                  onClick={() => updateParam('author', '')}
                  className="hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="font-semibold text-cyan-400 hover:text-cyan-300 cursor-pointer"
          >
            Reset all
          </button>
        </div>
      )}

      {loading ? (
        <LoadingSkeleton count={6} />
      ) : error ? (
        <ErrorMessage message={error} onRetry={fetchVideos} />
      ) : videos.length === 0 ? (
        <EmptyState
          title={hasActiveFilters ? 'No matching lessons found' : 'No educational videos yet'}
          description={
            hasActiveFilters
              ? 'No lessons matched your filters. Try clearing them or upload a new lesson.'
              : 'Be the first creator to upload a lesson to playfulEdu!'
          }
          actionLabel={hasActiveFilters ? 'Clear Filters' : 'Upload First Lesson'}
          actionTo={hasActiveFilters ? undefined : '/upload'}
          onAction={hasActiveFilters ? resetFilters : undefined}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {videos.map((video, idx) => (
              <div
                key={video._id}
                className="anim-slide-up"
                style={{ animationDelay: `${idx * 50}ms` }}
              >
                <VideoCard video={video} />
              </div>
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                type="button"
                disabled={!pagination.hasPrevPage}
                onClick={() => updateParam('page', String(page - 1))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <span className="px-3 text-xs font-bold text-slate-300">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={!pagination.hasNextPage}
                onClick={() => updateParam('page', String(page + 1))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 disabled:opacity-40 cursor-pointer"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
