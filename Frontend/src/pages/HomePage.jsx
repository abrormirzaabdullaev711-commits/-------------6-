import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Clock, Flame, Sparkles, X } from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { videosApi } from '../api/educlipApi';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingSkeleton from '../components/LoadingSkeleton';
import { SUBJECT_CATEGORIES } from '../components/Sidebar';
import VideoCard from '../components/VideoCard';

const PAGE_LIMIT = 9;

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
      const params = {
        sort,
        page,
        limit: PAGE_LIMIT,
      };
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
      setError(extractErrorMessage(err, 'Failed to load educational videos.'));
    } finally {
      setLoading(false);
    }
  }, [search, subject, author, sort, page]);

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'All') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (key !== 'page') {
      next.delete('page');
    }
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchParams({});
  };

  const hasActiveFilters = Boolean(search || (subject && subject !== 'All') || author);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-indigo-500/20 bg-gradient-to-br from-slate-900 via-indigo-950/40 to-purple-950/30 p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-blue-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-12 left-1/3 h-48 w-48 rounded-full bg-purple-600/20 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300">
              <Sparkles className="h-3.5 w-3.5 text-blue-400" />
              Bite-Sized Educational Clips
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Learn Smarter, One Clip at a Time
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-300/90">
              Explore focused lessons created by students and instructors across computer science, math, physics, and more.
            </p>
          </div>

          {/* Sort Controls */}
          <div className="flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-slate-800 bg-slate-950/80 p-1 md:self-end">
            <button
              type="button"
              onClick={() => updateParam('sort', 'newest')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                sort === 'newest'
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow'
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
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              Most Viewed
            </button>
          </div>
        </div>
      </section>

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
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-md shadow-indigo-500/20'
                  : 'border border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Active Filter Summary */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-slate-900/50 px-4 py-2.5 text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-400">Active filters:</span>
            {search && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-blue-500/15 px-2.5 py-1 font-medium text-blue-300">
                Search: "{search}"
                <button
                  type="button"
                  onClick={() => updateParam('search', '')}
                  className="hover:text-white cursor-pointer"
                  aria-label="Clear search filter"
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
                  aria-label="Clear subject filter"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            )}
            {author && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/15 px-2.5 py-1 font-medium text-indigo-300">
                Filtered by Author
                <button
                  type="button"
                  onClick={() => updateParam('author', '')}
                  className="hover:text-white cursor-pointer"
                  aria-label="Clear author filter"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="font-semibold text-indigo-400 hover:text-indigo-300 cursor-pointer"
          >
            Reset all
          </button>
        </div>
      )}

      {/* Video Grid States */}
      {loading ? (
        <LoadingSkeleton count={6} />
      ) : error ? (
        <ErrorMessage message={error} onRetry={fetchVideos} />
      ) : videos.length === 0 ? (
        <EmptyState
          title={hasActiveFilters ? 'No matching lessons found' : 'No educational videos yet'}
          description={
            hasActiveFilters
              ? 'No clips matched your current search or subject filter. Try clearing filters or upload a new clip.'
              : 'Be the first creator to upload a short educational lesson to EduClip!'
          }
          actionLabel={hasActiveFilters ? 'Clear Filters' : 'Upload First Clip'}
          actionTo={hasActiveFilters ? undefined : '/upload'}
          onAction={hasActiveFilters ? resetFilters : undefined}
        />
      ) : (
        <>
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>
              Showing <strong className="text-slate-200">{videos.length}</strong> of{' '}
              <strong className="text-slate-200">{pagination.total}</strong> lessons
            </span>
            <span>
              Page <strong className="text-slate-200">{pagination.page}</strong> of{' '}
              <strong className="text-slate-200">{pagination.totalPages}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {videos.map((video) => (
              <VideoCard key={video._id} video={video} />
            ))}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                type="button"
                disabled={!pagination.hasPrevPage}
                onClick={() => updateParam('page', String(page - 1))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-indigo-500/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => updateParam('page', String(pageNum))}
                    className={`h-9 w-9 rounded-xl text-xs font-semibold transition cursor-pointer ${
                      pageNum === pagination.page
                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow'
                        : 'border border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={!pagination.hasNextPage}
                onClick={() => updateParam('page', String(page + 1))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-indigo-500/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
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
