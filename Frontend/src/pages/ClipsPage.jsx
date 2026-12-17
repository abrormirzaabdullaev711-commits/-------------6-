import { useCallback, useEffect, useRef, useState } from 'react';
import { Clapperboard, Loader2, PlusCircle, X } from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { clipsApi } from '../api/playfuleduApi';
import ClipCard from '../components/ClipCard';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import { useAuth } from '../context/AuthContext';

const CLIP_CATEGORIES = ['All', 'Chess', 'Tech', 'Science', 'Education', 'Entertainment'];

export default function ClipsPage() {
  const { isAuthenticated } = useAuth();
  const [clips, setClips] = useState([]);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    videoUrl: '',
    caption: '',
    thumbnail: '',
    category: 'Education',
  });
  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const sentinelRef = useRef(null);

  const loadClips = useCallback(
    async (pageNum = 1, append = false) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError('');

      try {
        const params = { page: pageNum, limit: 6, sort: 'newest' };
        if (category !== 'All') params.category = category;

        const data = await clipsApi.list(params);
        setClips((prev) => (append ? [...prev, ...(data.clips || [])] : data.clips || []));
        setPage(data.pagination?.page || pageNum);
        setHasNextPage(Boolean(data.pagination?.hasNextPage));
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load clips feed.'));
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [category]
  );

  useEffect(() => {
    loadClips(1, false);
  }, [loadClips]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasNextPage || loading || loadingMore) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) loadClips(page + 1, true);
      },
      { threshold: 0.2 }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasNextPage, loading, loadingMore, page, loadClips]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 3000);
    return () => clearTimeout(timer);
  }, [notice]);

  const handleUpdateClip = useCallback((clipId, patch) => {
    setClips((prev) => prev.map((c) => (c._id === clipId ? { ...c, ...patch } : c)));
  }, []);

  const handleDeleteClip = useCallback((clipId) => {
    setClips((prev) => prev.filter((c) => c._id !== clipId));
  }, []);

  const handleCreateClip = async (e) => {
    e.preventDefault();
    setUploadError('');
    if (!uploadForm.videoUrl.trim() || !uploadForm.caption.trim()) {
      setUploadError('Video URL and caption are required.');
      return;
    }

    setUploadBusy(true);
    try {
      const created = await clipsApi.create({
        videoUrl: uploadForm.videoUrl.trim(),
        caption: uploadForm.caption.trim(),
        thumbnail: uploadForm.thumbnail.trim() || null,
        category: uploadForm.category,
      });
      setClips((prev) => [created, ...prev]);
      setUploadForm({ videoUrl: '', caption: '', thumbnail: '', category: 'Education' });
      setUploadOpen(false);
      setNotice('Clip published! +15 XP earned.');
    } catch (err) {
      setUploadError(extractErrorMessage(err, 'Failed to upload clip.'));
    } finally {
      setUploadBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="anim-slide-up flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="anim-pulse-glow flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-600/25 to-purple-600/25 text-cyan-300 ring-1 ring-cyan-500/40">
            <Clapperboard className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">playfulEdu Clips</h1>
            <p className="text-sm text-slate-400">
              Vertical micro-lessons & quick chess traps — auto-plays on scroll.
            </p>
          </div>
        </div>

        {isAuthenticated && (
          <button
            type="button"
            onClick={() => setUploadOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-md cursor-pointer"
          >
            <PlusCircle className="h-4 w-4" />
            Post Clip
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {CLIP_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
              category === cat
                ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow-md'
                : 'border border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {notice && (
        <div className="anim-pop-in rounded-xl border border-cyan-500/35 bg-cyan-950/40 px-4 py-2.5 text-xs font-medium text-cyan-200">
          {notice}
        </div>
      )}

      {uploadOpen && (
        <form
          onSubmit={handleCreateClip}
          className="anim-pop-in mx-auto max-w-md space-y-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">New Study Clip</h2>
            <button
              type="button"
              onClick={() => setUploadOpen(false)}
              className="rounded-lg p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {uploadError && (
            <p className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-xs text-rose-200">
              {uploadError}
            </p>
          )}
          <input
            type="text"
            placeholder="Video MP4 URL or string"
            value={uploadForm.videoUrl}
            onChange={(e) => setUploadForm((p) => ({ ...p, videoUrl: e.target.value }))}
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            required
          />
          <input
            type="text"
            placeholder="Caption..."
            value={uploadForm.caption}
            onChange={(e) => setUploadForm((p) => ({ ...p, caption: e.target.value }))}
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            required
          />
          <input
            type="text"
            placeholder="Thumbnail URL (optional)"
            value={uploadForm.thumbnail}
            onChange={(e) => setUploadForm((p) => ({ ...p, thumbnail: e.target.value }))}
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
          <select
            value={uploadForm.category}
            onChange={(e) => setUploadForm((p) => ({ ...p, category: e.target.value }))}
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
          >
            {CLIP_CATEGORIES.filter((c) => c !== 'All').map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={uploadBusy}
            className="w-full rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 py-2.5 text-sm font-bold text-white disabled:opacity-50 cursor-pointer"
          >
            {uploadBusy ? 'Publishing...' : 'Publish Clip'}
          </button>
        </form>
      )}

      {loading ? (
        <div className="mx-auto aspect-[9/16] max-w-[420px] animate-pulse rounded-3xl border border-slate-800 bg-slate-900/70" />
      ) : error ? (
        <ErrorMessage message={error} onRetry={() => loadClips(1, false)} />
      ) : clips.length === 0 ? (
        <EmptyState
          icon={Clapperboard}
          title="No clips found"
          description="No vertical clips are available in this category yet."
          actionLabel={category !== 'All' ? 'Show All Clips' : undefined}
          onAction={category !== 'All' ? () => setCategory('All') : undefined}
        />
      ) : (
        <div className="snap-y snap-mandatory space-y-8 pb-8">
          {clips.map((clip) => (
            <ClipCard
              key={clip._id}
              clip={clip}
              onUpdateClip={handleUpdateClip}
              onDeleteClip={handleDeleteClip}
              onNotice={setNotice}
            />
          ))}

          {hasNextPage && (
            <div ref={sentinelRef} className="flex justify-center py-4">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => loadClips(page + 1, true)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
                {loadingMore ? 'Loading more clips...' : 'Load More Clips'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
