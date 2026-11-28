import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Check,
  Eye,
  Pencil,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { savedApi, videosApi } from '../api/educlipApi';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingSkeleton from '../components/LoadingSkeleton';
import { SUBJECT_CATEGORIES } from '../components/Sidebar';
import VideoCard from '../components/VideoCard';
import VideoPlayer from '../components/VideoPlayer';
import { useAuth } from '../context/AuthContext';

const SUBJECT_OPTIONS = SUBJECT_CATEGORIES.filter((s) => s.value !== 'All').map((s) => s.value);

export default function VideoDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [video, setVideo] = useState(null);
  const [relatedVideos, setRelatedVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [savedRecordId, setSavedRecordId] = useState(null);
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveNotice, setSaveNotice] = useState({ type: '', text: '' });

  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', description: '', subject: '' });
  const [editBusy, setEditBusy] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadVideoDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    setSaveNotice({ type: '', text: '' });

    try {
      const data = await videosApi.getById(id);
      const current = data.video;
      setVideo(current);
      setEditForm({
        title: current.title || '',
        description: current.description || '',
        subject: current.subject || 'Computer Science',
      });

      const relatedPromise = videosApi
        .list({ subject: current.subject, limit: 5 })
        .then((res) => (res.videos || []).filter((item) => item._id !== current._id).slice(0, 4))
        .catch(() => []);

      const savedPromise = isAuthenticated
        ? savedApi
            .list()
            .then((res) => {
              const found = (res.savedVideos || []).find((entry) => entry.video?._id === current._id);
              return found ? found._id : null;
            })
            .catch(() => null)
        : Promise.resolve(null);

      const [related, foundSavedId] = await Promise.all([relatedPromise, savedPromise]);
      setRelatedVideos(related);
      setSavedRecordId(foundSavedId);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load this educational video.'));
    } finally {
      setLoading(false);
    }
  }, [id, isAuthenticated]);

  useEffect(() => {
    loadVideoDetails();
  }, [loadVideoDetails]);

  const handleSaveToggle = async () => {
    if (!isAuthenticated) {
      setSaveNotice({
        type: 'warning',
        text: 'Please sign in to save lessons to your personal library.',
      });
      return;
    }

    if (savedRecordId) {
      setSaveNotice({
        type: 'info',
        text: 'This lesson is already saved in your library. Visit Saved Videos to manage it.',
      });
      return;
    }

    setSaveBusy(true);
    setSaveNotice({ type: '', text: '' });
    try {
      const data = await savedApi.save(video._id);
      setSavedRecordId(data.savedVideo?._id || video._id);
      setSaveNotice({
        type: 'success',
        text: 'Lesson saved to your library!',
      });
    } catch (err) {
      const status = err?.response?.status;
      if (status === 409) {
        setSavedRecordId(video._id);
        setSaveNotice({
          type: 'info',
          text: extractErrorMessage(err, 'This video is already saved in your library.'),
        });
      } else {
        setSaveNotice({
          type: 'error',
          text: extractErrorMessage(err, 'Failed to save video.'),
        });
      }
    } finally {
      setSaveBusy(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editForm.title.trim()) return;
    setEditBusy(true);
    try {
      const data = await videosApi.update(video._id, {
        title: editForm.title.trim(),
        description: editForm.description.trim(),
        subject: editForm.subject,
      });
      setVideo(data.video);
      setEditing(false);
      setSaveNotice({ type: 'success', text: 'Lesson details updated.' });
    } catch (err) {
      setSaveNotice({ type: 'error', text: extractErrorMessage(err, 'Could not update lesson.') });
    } finally {
      setEditBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to permanently delete this educational clip?')) {
      return;
    }
    setDeleteBusy(true);
    try {
      await videosApi.remove(video._id);
      navigate('/', { replace: true });
    } catch (err) {
      setSaveNotice({ type: 'error', text: extractErrorMessage(err, 'Could not delete lesson.') });
      setDeleteBusy(false);
    }
  };

  if (loading) {
    return <LoadingSkeleton variant="detail" />;
  }

  if (error || !video) {
    return (
      <div className="space-y-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explore
        </Link>
        <ErrorMessage message={error || 'Video not found.'} onRetry={loadVideoDetails} />
      </div>
    );
  }

  const isAuthor = Boolean(user && video.author && user._id === video.author._id);
  const formattedDate = video.createdAt
    ? new Date(video.createdAt).toLocaleDateString(undefined, {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

  return (
    <div className="space-y-8">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Lessons
      </Link>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-3">
        {/* Main Player + Info */}
        <div className="space-y-5 xl:col-span-2">
          <VideoPlayer videoUrl={video.videoUrl} thumbnail={video.thumbnail} title={video.title} />

          {/* Save / Action Feedback Banner */}
          {saveNotice.text && (
            <div
              role="status"
              className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
                saveNotice.type === 'success'
                  ? 'border-emerald-500/30 bg-emerald-950/30 text-emerald-200'
                  : saveNotice.type === 'info' || saveNotice.type === 'warning'
                    ? 'border-indigo-500/30 bg-indigo-950/35 text-indigo-200'
                    : 'border-rose-500/30 bg-rose-950/30 text-rose-200'
              }`}
            >
              <span>{saveNotice.text}</span>
              {!isAuthenticated && saveNotice.type === 'warning' && (
                <Link
                  to="/login"
                  className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  Sign In
                </Link>
              )}
            </div>
          )}

          {/* Metadata Header */}
          <div className="rounded-2xl border border-slate-800/90 bg-slate-900/75 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  to={`/?subject=${encodeURIComponent(video.subject)}`}
                  className="rounded-lg bg-blue-500/15 px-3 py-1 text-xs font-semibold text-blue-300 ring-1 ring-blue-500/30 hover:bg-blue-500/25"
                >
                  {video.subject}
                </Link>
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                  <Eye className="h-3.5 w-3.5 text-purple-400" />
                  {video.views?.toLocaleString() || 0} views
                </span>
                {formattedDate && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                    <Calendar className="h-3.5 w-3.5 text-slate-500" />
                    {formattedDate}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={saveBusy}
                  onClick={handleSaveToggle}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                    savedRecordId
                      ? 'border border-purple-500/40 bg-purple-500/15 text-purple-200 hover:bg-purple-500/25'
                      : 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-md shadow-indigo-500/20 hover:from-blue-500 hover:to-purple-500'
                  }`}
                >
                  {savedRecordId ? (
                    <>
                      <BookmarkCheck className="h-4 w-4 text-purple-300" />
                      Saved
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-4 w-4" />
                      {saveBusy ? 'Saving...' : 'Save Video'}
                    </>
                  )}
                </button>

                {isAuthor && (
                  <>
                    <button
                      type="button"
                      onClick={() => setEditing((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={deleteBusy}
                      onClick={handleDelete}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {deleteBusy ? 'Deleting...' : 'Delete'}
                    </button>
                  </>
                )}
              </div>
            </div>

            {editing ? (
              <form onSubmit={handleEditSubmit} className="mt-5 space-y-4 border-t border-slate-800 pt-5">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Title</label>
                  <input
                    type="text"
                    value={editForm.title}
                    onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Subject</label>
                  <select
                    value={editForm.subject}
                    onChange={(e) => setEditForm((p) => ({ ...p, subject: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  >
                    {SUBJECT_OPTIONS.map((subj) => (
                      <option key={subj} value={subj}>
                        {subj}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Description</label>
                  <textarea
                    rows={3}
                    value={editForm.description}
                    onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={editBusy}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {editBusy ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <h1 className="mt-4 text-xl font-bold text-white sm:text-2xl">{video.title}</h1>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-300">
                  {video.description || 'No additional lesson notes provided.'}
                </p>
              </>
            )}

            {/* Author Card */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-blue-500/25 to-purple-500/25 text-sm font-bold uppercase text-indigo-200 ring-1 ring-indigo-500/40">
                  {video.author?.username?.slice(0, 2) || <User className="h-5 w-5" />}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">
                    {video.author?.username || 'EduClip Creator'}
                  </p>
                  <p className="text-xs capitalize text-slate-400">
                    {video.author?.role || 'student'} {video.author?.email ? `• ${video.author.email}` : ''}
                  </p>
                </div>
              </div>

              {video.author?._id && (
                <Link
                  to={`/?author=${video.author._id}`}
                  className="rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-indigo-500/50 hover:text-white"
                >
                  More by this Author
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Related Videos Column */}
        <aside className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">Related in {video.subject}</h2>
            <Link
              to={`/?subject=${encodeURIComponent(video.subject)}`}
              className="text-xs font-semibold text-indigo-400 hover:text-indigo-300"
            >
              View all
            </Link>
          </div>

          {relatedVideos.length === 0 ? (
            <EmptyState
              title="No related clips yet"
              description={`No other videos found under ${video.subject}.`}
              actionLabel="Browse All Lessons"
              actionTo="/"
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-1">
              {relatedVideos.map((related) => (
                <VideoCard key={related._id} video={related} />
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
