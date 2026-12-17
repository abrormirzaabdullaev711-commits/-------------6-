import { useCallback, useEffect, useState } from 'react';
import { Bookmark, Trash2 } from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { savedApi } from '../api/playfuleduApi';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingSkeleton from '../components/LoadingSkeleton';
import VideoCard from '../components/VideoCard';

export default function SavedVideosPage() {
  const [savedVideos, setSavedVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [removingId, setRemovingId] = useState('');

  const fetchSaved = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await savedApi.list();
      setSavedVideos(data.savedVideos || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load your saved videos.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSaved();
  }, [fetchSaved]);

  const handleRemove = async (savedId) => {
    setRemovingId(savedId);
    setError('');
    try {
      await savedApi.remove(savedId);
      setSavedVideos((prev) => prev.filter((item) => item._id !== savedId));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to remove saved video.'));
    } finally {
      setRemovingId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600/25 to-purple-600/25 text-purple-300 ring-1 ring-purple-500/40">
            <Bookmark className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Saved Lessons</h1>
            <p className="text-sm text-slate-400">
              Your personal playlist of bookmarked study clips.
            </p>
          </div>
        </div>
        {!loading && !error && (
          <span className="rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-slate-300">
            {savedVideos.length} saved
          </span>
        )}
      </div>

      {loading ? (
        <LoadingSkeleton count={3} />
      ) : error ? (
        <ErrorMessage message={error} onRetry={fetchSaved} />
      ) : savedVideos.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved videos yet"
          description="Bookmark educational clips while browsing so you can quickly review them before exams."
          actionLabel="Explore Lessons"
          actionTo="/"
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {savedVideos.map((entry) => {
            const cardData =
              entry.video ||
              (entry.clip
                ? {
                    ...entry.clip,
                    title: entry.clip.caption,
                    author: entry.clip.owner,
                    subject: entry.clip.category || 'Clip',
                  }
                : null);
            const cardLink = entry.clip && !entry.video ? '/clips' : null;
            return (
              <VideoCard
                key={entry._id}
                video={cardData}
                to={cardLink}
                actionSlot={
                  <button
                    type="button"
                    disabled={removingId === entry._id}
                    onClick={() => handleRemove(entry._id)}
                    title="Remove from saved"
                    aria-label="Remove from saved"
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{removingId === entry._id ? '...' : 'Remove'}</span>
                  </button>
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
