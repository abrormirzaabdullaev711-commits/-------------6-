import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Eye,
  Heart,
  Loader2,
  MessageCircle,
  Pause,
  Play,
  Send,
  Share2,
  Trash2,
  UserCheck,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { clipsApi, followApi } from '../api/educlipApi';
import { useAuth } from '../context/AuthContext';
import { getEmbedUrl, resolvePlayableVideoUrl } from '../utils/videoUtils';

export default function ClipCard({
  clip,
  isFollowingOwner = false,
  onFollowChange,
  onUpdateClip,
  onDeleteClip,
  onNotice,
}) {
  const { user, isAuthenticated } = useAuth();
  const cardRef = useRef(null);
  const videoRef = useRef(null);
  const viewRecordedRef = useRef(false);

  const [isVisible, setIsVisible] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [videoError, setVideoError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  const playableUrl = resolvePlayableVideoUrl(clip.videoUrl);
  const embedUrl = getEmbedUrl(playableUrl);

  useEffect(() => {
    setVideoError(false);
  }, [playableUrl]);

  const [likeBusy, setLikeBusy] = useState(false);
  const [saveBusy, setSaveBusy] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState(clip.comments || []);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);

  useEffect(() => {
    setComments(clip.comments || []);
  }, [clip.comments]);

  // Auto-play when visible in viewport and pause when scrolled away
  useEffect(() => {
    const node = cardRef.current;
    if (!node) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.65 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    if (isVisible) {
      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      } else {
        setIsPlaying(true);
      }

      if (!viewRecordedRef.current) {
        viewRecordedRef.current = true;
        clipsApi
          .incrementView(clip._id)
          .then((res) => {
            if (typeof res?.views === 'number') {
              onUpdateClip?.(clip._id, { views: res.views });
            }
          })
          .catch(() => {});
      }
    } else {
      videoEl.pause();
      setIsPlaying(false);
    }
  }, [isVisible, clip._id, onUpdateClip]);

  const togglePlayPause = () => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    if (videoEl.paused) {
      videoEl.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      videoEl.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = (e) => {
    e.stopPropagation();
    const videoEl = videoRef.current;
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (videoEl) {
      videoEl.muted = nextMuted;
    }
  };

  const handleLike = async () => {
    if (!isAuthenticated) {
      onNotice?.('Sign in to like clips.');
      return;
    }
    if (likeBusy) return;
    setLikeBusy(true);
    try {
      const res = await clipsApi.toggleLike(clip._id);
      onUpdateClip?.(clip._id, {
        isLiked: res.liked,
        likesCount: res.likesCount,
      });
    } catch (err) {
      onNotice?.(extractErrorMessage(err, 'Failed to update like.'));
    } finally {
      setLikeBusy(false);
    }
  };

  const handleSave = async () => {
    if (!isAuthenticated) {
      onNotice?.('Sign in to save clips.');
      return;
    }
    if (saveBusy) return;
    setSaveBusy(true);
    try {
      const res = await clipsApi.toggleSave(clip._id);
      onUpdateClip?.(clip._id, {
        isSaved: res.saved,
        savesCount: res.savesCount,
      });
      onNotice?.(res.saved ? 'Clip saved to your library.' : 'Removed from saved clips.');
    } catch (err) {
      onNotice?.(extractErrorMessage(err, 'Failed to save clip.'));
    } finally {
      setSaveBusy(false);
    }
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/clips?clip=${clip._id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: clip.caption, url: shareUrl });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
      const res = await clipsApi.incrementShare(clip._id);
      onUpdateClip?.(clip._id, { shares: res.shares });
      onNotice?.('Clip link copied to clipboard!');
    } catch {
      onNotice?.('Could not copy share link.');
    }
  };

  const openComments = async () => {
    const nextOpen = !commentsOpen;
    setCommentsOpen(nextOpen);
    if (nextOpen) {
      setCommentsLoading(true);
      try {
        const list = await clipsApi.getComments(clip._id);
        setComments(list);
      } catch (err) {
        onNotice?.(extractErrorMessage(err, 'Failed to load comments.'));
      } finally {
        setCommentsLoading(false);
      }
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onNotice?.('Sign in to comment on clips.');
      return;
    }
    if (!commentText.trim() || commentBusy) return;
    setCommentBusy(true);
    try {
      const created = await clipsApi.addComment(clip._id, commentText.trim());
      setComments((prev) => [created, ...prev]);
      setCommentText('');
      onUpdateClip?.(clip._id, {
        commentsCount: (clip.commentsCount ?? comments.length) + 1,
      });
    } catch (err) {
      onNotice?.(extractErrorMessage(err, 'Failed to post comment.'));
    } finally {
      setCommentBusy(false);
    }
  };

  const handleFollowToggle = async () => {
    if (!isAuthenticated) {
      onNotice?.('Sign in to follow creators.');
      return;
    }
    if (!clip.owner?._id || followBusy) return;
    setFollowBusy(true);
    try {
      if (isFollowingOwner) {
        await followApi.unfollow(clip.owner._id);
        onFollowChange?.(clip.owner._id, false);
      } else {
        await followApi.follow(clip.owner._id);
        onFollowChange?.(clip.owner._id, true);
      }
    } catch (err) {
      onNotice?.(extractErrorMessage(err, 'Could not update follow status.'));
    } finally {
      setFollowBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this clip permanently?')) return;
    setDeleteBusy(true);
    try {
      await clipsApi.remove(clip._id);
      onDeleteClip?.(clip._id);
      onNotice?.('Clip deleted.');
    } catch (err) {
      onNotice?.(extractErrorMessage(err, 'Could not delete clip.'));
      setDeleteBusy(false);
    }
  };

  const isOwner = Boolean(user && clip.owner && user._id === clip.owner._id);
  const ownerName = clip.owner?.username || 'creator';

  return (
    <article
      ref={cardRef}
      className="snap-start flex w-full max-w-[420px] flex-col gap-3 mx-auto"
    >
      <div className="relative aspect-[9/16] w-full overflow-hidden rounded-3xl border border-slate-800 bg-black shadow-2xl shadow-indigo-950/30">
        {embedUrl ? (
          <iframe
            src={embedUrl}
            title={clip.caption || 'EduClip video'}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        ) : videoError ? (
          <div className="flex h-full w-full flex-col items-center justify-center bg-slate-900 p-6 text-center text-slate-300">
            <p className="text-sm font-medium">Video preview unavailable.</p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setVideoError(false);
                  setRetryKey((k) => k + 1);
                }}
                className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
              >
                Retry
              </button>
              <a
                href={playableUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Open Source
              </a>
            </div>
          </div>
        ) : (
          <video
            key={`${playableUrl}-${retryKey}`}
            ref={videoRef}
            src={playableUrl}
            poster={clip.thumbnail || undefined}
            muted={muted}
            loop
            playsInline
            preload="metadata"
            onClick={togglePlayPause}
            onError={() => setVideoError(true)}
            className="h-full w-full cursor-pointer object-cover"
          />
        )}

        {/* Top bar */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/70 via-black/25 to-transparent p-4">
          <span className="rounded-lg bg-slate-950/75 px-2.5 py-1 text-[11px] font-semibold text-blue-300 ring-1 ring-blue-500/30 backdrop-blur-md">
            {clip.category || 'Clip'}
          </span>
          <div className="pointer-events-auto flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-950/75 px-2.5 py-1 text-xs font-medium text-slate-200 backdrop-blur-md">
              <Eye className="h-3.5 w-3.5 text-purple-400" />
              {clip.views ?? 0}
            </span>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute video' : 'Mute video'}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-950/75 text-white backdrop-blur-md transition hover:bg-slate-800 cursor-pointer"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Center Play/Pause Indicator when paused */}
        {!isPlaying && !videoError && (
          <button
            type="button"
            onClick={togglePlayPause}
            aria-label="Play clip"
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-14 w-14 items-center justify-center rounded-full bg-slate-950/70 text-white ring-1 ring-white/20 backdrop-blur-md transition hover:scale-105 cursor-pointer"
          >
            <Play className="ml-0.5 h-6 w-6 fill-current" />
          </button>
        )}

        {/* Right Action Rail */}
        <div className="absolute bottom-20 right-3 z-10 flex flex-col items-center gap-3.5">
          <button
            type="button"
            onClick={handleLike}
            disabled={likeBusy}
            aria-label={clip.isLiked ? 'Unlike clip' : 'Like clip'}
            className="flex flex-col items-center gap-1 text-white cursor-pointer"
          >
            <span
              className={`flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-md transition ${
                clip.isLiked
                  ? 'bg-rose-500/90 text-white shadow-lg shadow-rose-500/30'
                  : 'bg-slate-950/70 text-white hover:bg-slate-800'
              }`}
            >
              <Heart className={`h-5 w-5 ${clip.isLiked ? 'fill-current' : ''}`} />
            </span>
            <span className="text-xs font-semibold drop-shadow">{clip.likesCount ?? 0}</span>
          </button>

          <button
            type="button"
            onClick={openComments}
            aria-label="Comments"
            className="flex flex-col items-center gap-1 text-white cursor-pointer"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-950/70 text-white backdrop-blur-md transition hover:bg-slate-800">
              <MessageCircle className="h-5 w-5" />
            </span>
            <span className="text-xs font-semibold drop-shadow">{clip.commentsCount ?? 0}</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saveBusy}
            aria-label={clip.isSaved ? 'Unsave clip' : 'Save clip'}
            className="flex flex-col items-center gap-1 text-white cursor-pointer"
          >
            <span
              className={`flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-md transition ${
                clip.isSaved
                  ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/30'
                  : 'bg-slate-950/70 text-white hover:bg-slate-800'
              }`}
            >
              <Bookmark className={`h-5 w-5 ${clip.isSaved ? 'fill-current' : ''}`} />
            </span>
            <span className="text-xs font-semibold drop-shadow">{clip.savesCount ?? 0}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share clip"
            className="flex flex-col items-center gap-1 text-white cursor-pointer"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-950/70 text-white backdrop-blur-md transition hover:bg-slate-800">
              <Share2 className="h-5 w-5" />
            </span>
            <span className="text-xs font-semibold drop-shadow">{clip.shares ?? 0}</span>
          </button>

          {isOwner && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleteBusy}
              aria-label="Delete clip"
              className="flex flex-col items-center gap-1 text-rose-300 cursor-pointer"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-950/80 backdrop-blur-md transition hover:bg-rose-800">
                <Trash2 className="h-4 w-4" />
              </span>
            </button>
          )}
        </div>

        {/* Bottom Caption & Owner Info */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent p-4 pr-16">
          <div className="pointer-events-auto flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-xs font-bold uppercase text-white">
              {ownerName.slice(0, 2)}
            </div>
            <span className="truncate text-sm font-semibold text-white">@{ownerName}</span>
            {!isOwner && clip.owner?._id && (
              <button
                type="button"
                onClick={handleFollowToggle}
                disabled={followBusy}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                  isFollowingOwner
                    ? 'border border-slate-600 bg-slate-900/80 text-slate-200'
                    : 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                }`}
              >
                {isFollowingOwner ? (
                  <>
                    <UserCheck className="h-3 w-3" />
                    Following
                  </>
                ) : (
                  <>
                    <UserPlus className="h-3 w-3" />
                    Follow
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={togglePlayPause}
              aria-label={isPlaying ? 'Pause clip' : 'Play clip'}
              className="ml-auto rounded-lg bg-slate-900/70 p-1.5 text-slate-200 hover:text-white cursor-pointer"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
          </div>
          <p className="mt-2 line-clamp-2 text-sm text-slate-100">{clip.caption}</p>
        </div>

        {/* Slide-up Comments Drawer */}
        {commentsOpen && (
          <div className="absolute inset-x-0 bottom-0 z-20 flex max-h-[65%] flex-col rounded-t-2xl border-t border-slate-700 bg-slate-950/95 p-4 backdrop-blur-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">
                Comments ({clip.commentsCount ?? comments.length})
              </h3>
              <button
                type="button"
                onClick={() => setCommentsOpen(false)}
                aria-label="Close comments"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
              {commentsLoading ? (
                <div className="flex items-center justify-center py-6 text-slate-400">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </div>
              ) : comments.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  No comments yet. Be the first to comment!
                </p>
              ) : (
                comments.map((c) => (
                  <div
                    key={c._id}
                    className="rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2"
                  >
                    <p className="text-xs font-semibold text-indigo-300">
                      @{c.user?.username || 'user'}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-200">{c.text}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddComment} className="mt-3 flex items-center gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={isAuthenticated ? 'Add a comment...' : 'Sign in to comment...'}
                disabled={!isAuthenticated || commentBusy}
                className="flex-1 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!isAuthenticated || commentBusy || !commentText.trim()}
                aria-label="Post comment"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white disabled:opacity-40 cursor-pointer"
              >
                {commentBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </article>
  );
}
