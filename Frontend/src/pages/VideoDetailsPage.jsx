import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Check,
  Eye,
  Heart,
  MessageCircle,
  Pencil,
  Send,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { commentsApi, savedApi, videosApi } from '../api/playfuleduApi';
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
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [savedRecordId, setSavedRecordId] = useState(null);
  const [saveBusy, setSaveBusy] = useState(false);
  const [likeBusy, setLikeBusy] = useState(false);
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

      const [related, foundSavedId, commentList] = await Promise.all([
        videosApi
          .list({ subject: current.subject, limit: 5 })
          .then((res) => (res.videos || []).filter((item) => item._id !== current._id).slice(0, 4))
          .catch(() => []),
        isAuthenticated
          ? savedApi
              .list()
              .then((res) => {
                const found = (res.savedVideos || []).find((entry) => entry.video?._id === current._id);
                return found ? found._id : null;
              })
              .catch(() => null)
          : Promise.resolve(null),
        commentsApi.list({ videoId: current._id }).catch(() => []),
      ]);

      setRelatedVideos(related);
      setSavedRecordId(foundSavedId);
      setComments(commentList);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load this video lesson.'));
    } finally {
      setLoading(false);
    }
  }, [id, isAuthenticated]);

  useEffect(() => {
    loadVideoDetails();
  }, [loadVideoDetails]);

  const handleLikeToggle = async () => {
    if (!isAuthenticated) {
      setSaveNotice({ type: 'warning', text: 'Sign in to like this lesson.' });
      return;
    }
    if (likeBusy) return;
    setLikeBusy(true);
    try {
      const res = await videosApi.toggleLike(video._id);
      setVideo((prev) => ({ ...prev, isLiked: res.liked, likesCount: res.likesCount }));
    } catch (err) {
      setSaveNotice({ type: 'error', text: extractErrorMessage(err, 'Failed to toggle like.') });
    } finally {
      setLikeBusy(false);
    }
  };

  const handleSaveToggle = async () => {
    if (!isAuthenticated) {
      setSaveNotice({ type: 'warning', text: 'Please sign in to save lessons to your library.' });
      return;
    }
    if (savedRecordId) {
      setSaveNotice({ type: 'info', text: 'Already saved in your library.' });
      return;
    }

    setSaveBusy(true);
    try {
      const data = await savedApi.save(video._id);
      setSavedRecordId(data.savedVideo?._id || video._id);
      setSaveNotice({ type: 'success', text: 'Lesson saved to your library!' });
    } catch (err) {
      setSaveNotice({ type: 'error', text: extractErrorMessage(err, 'Failed to save video.') });
    } finally {
      setSaveBusy(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!isAuthenticated || !commentText.trim() || commentBusy) return;
    setCommentBusy(true);
    try {
      const created = await commentsApi.create({
        text: commentText.trim(),
        videoId: video._id,
      });
      setComments((prev) => [created, ...prev]);
      setCommentText('');
    } catch (err) {
      setSaveNotice({ type: 'error', text: extractErrorMessage(err, 'Failed to post comment.') });
    } finally {
      setCommentBusy(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await commentsApi.remove(commentId);
      setComments((prev) => prev.filter((c) => c._id !== commentId));
    } catch (err) {
      setSaveNotice({ type: 'error', text: extractErrorMessage(err, 'Failed to delete comment.') });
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
    if (!window.confirm('Are you sure you want to delete this lesson?')) return;
    setDeleteBusy(true);
    try {
      await videosApi.remove(video._id);
      navigate('/', { replace: true });
    } catch (err) {
      setSaveNotice({ type: 'error', text: extractErrorMessage(err, 'Could not delete lesson.') });
      setDeleteBusy(false);
    }
  };

  if (loading) return <LoadingSkeleton variant="detail" />;

  if (error || !video) {
    return (
      <div className="space-y-4">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-white">
          <ArrowLeft className="h-4 w-4" />
          Back to Lessons
        </Link>
        <ErrorMessage message={error || 'Video not found.'} onRetry={loadVideoDetails} />
      </div>
    );
  }

  const isAuthor = Boolean(user && video.author && user._id === video.author._id);
  const formattedDate = video.createdAt
    ? new Date(video.createdAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })
    : '';

  return (
    <div className="space-y-8">
      <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-white">
        <ArrowLeft className="h-4 w-4" />
        Back to Lessons
      </Link>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <VideoPlayer videoUrl={video.videoUrl} thumbnail={video.thumbnail} title={video.title} />

          {saveNotice.text && (
            <div className="anim-pop-in flex items-center justify-between gap-3 rounded-xl border border-cyan-500/35 bg-cyan-950/35 px-4 py-3 text-sm text-cyan-200">
              <span>{saveNotice.text}</span>
              {!isAuthenticated && saveNotice.type === 'warning' && (
                <Link to="/login" className="rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-semibold text-white">
                  Sign In
                </Link>
              )}
            </div>
          )}

          <div className="rounded-2xl border border-slate-800/90 bg-slate-900/75 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  to={`/?subject=${encodeURIComponent(video.subject)}`}
                  className="rounded-lg bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-300 ring-1 ring-cyan-500/30"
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
                  onClick={handleLikeToggle}
                  disabled={likeBusy}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                    video.isLiked
                      ? 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-500/40'
                      : 'border border-slate-700 bg-slate-800 text-slate-200'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${video.isLiked ? 'fill-current text-rose-400 anim-heartbeat' : ''}`} />
                  {video.likesCount ?? 0}
                </button>

                <button
                  type="button"
                  disabled={saveBusy}
                  onClick={handleSaveToggle}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                    savedRecordId
                      ? 'border border-purple-500/40 bg-purple-500/15 text-purple-200'
                      : 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white'
                  }`}
                >
                  {savedRecordId ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                  {savedRecordId ? 'Saved' : saveBusy ? 'Saving...' : 'Save'}
                </button>

                {isAuthor && (
                  <>
                    <button
                      type="button"
                      onClick={() => setEditing((p) => !p)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={deleteBusy}
                      onClick={handleDelete}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </>
                )}
              </div>
            </div>

            {editing ? (
              <form onSubmit={handleEditSubmit} className="mt-5 space-y-4 border-t border-slate-800 pt-5">
                <input
                  type="text"
                  value={editForm.title}
                  onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                  required
                />
                <select
                  value={editForm.subject}
                  onChange={(e) => setEditForm((p) => ({ ...p, subject: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                >
                  {SUBJECT_OPTIONS.map((subj) => (
                    <option key={subj} value={subj}>{subj}</option>
                  ))}
                </select>
                <textarea
                  rows={3}
                  value={editForm.description}
                  onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
                <div className="flex items-center gap-2">
                  <button type="submit" disabled={editBusy} className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer">
                    <Check className="h-3.5 w-3.5" />
                    Save Changes
                  </button>
                  <button type="button" onClick={() => setEditing(false)} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 cursor-pointer">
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

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500/25 to-purple-500/25 text-sm font-bold uppercase text-cyan-200 ring-1 ring-cyan-500/40">
                  {video.author?.username?.slice(0, 2) || <User className="h-5 w-5" />}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{video.author?.username || 'playfulEdu Creator'}</p>
                  <p className="text-xs capitalize text-slate-400">{video.author?.role || 'student'}</p>
                </div>
              </div>
              {video.author?._id && (
                <Link
                  to={`/?author=${video.author._id}`}
                  className="rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-semibold text-slate-200"
                >
                  More by this Author
                </Link>
              )}
            </div>
          </div>

          {/* Lesson Comments */}
          <div className="rounded-2xl border border-slate-800/90 bg-slate-900/75 p-5 sm:p-6">
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-white">
              <MessageCircle className="h-4 w-4 text-cyan-400" />
              Discussion ({comments.length})
            </h2>
            <form onSubmit={handleAddComment} className="mb-4 flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                disabled={!isAuthenticated || commentBusy}
                placeholder={isAuthenticated ? 'Ask a question or leave feedback (+5 XP)...' : 'Sign in to comment...'}
                className="flex-1 rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!isAuthenticated || commentBusy || !commentText.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-40 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                Post
              </button>
            </form>

            <div className="space-y-3">
              {comments.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500">No comments yet. Start the discussion!</p>
              ) : (
                comments.map((c) => (
                  <div key={c._id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                    <div>
                      <p className="text-xs font-bold text-cyan-300">@{c.user?.username || 'learner'}</p>
                      <p className="mt-1 text-sm text-slate-200">{c.text}</p>
                    </div>
                    {user && c.user && user._id === c.user._id && (
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(c._id)}
                        className="rounded-lg p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">Related in {video.subject}</h2>
            <Link to={`/?subject=${encodeURIComponent(video.subject)}`} className="text-xs font-semibold text-cyan-400">
              View all
            </Link>
          </div>

          {relatedVideos.length === 0 ? (
            <EmptyState title="No related clips yet" description={`No other lessons under ${video.subject}.`} actionLabel="Browse All" actionTo="/" />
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
