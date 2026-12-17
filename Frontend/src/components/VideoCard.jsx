import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Play, User } from 'lucide-react';

function formatViews(views = 0) {
  if (views >= 1000000) return `${(views / 1000000).toFixed(1)}M`;
  if (views >= 1000) return `${(views / 1000).toFixed(1)}K`;
  return String(views);
}

function formatDate(dateString) {
  if (!dateString) return '';
  try {
    return new Date(dateString).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export default function VideoCard({ video, actionSlot = null, to = null }) {
  const [imgError, setImgError] = useState(false);

  if (!video) return null;

  const authorName = video.author?.username || 'playfulEdu Creator';
  const showThumbnail = Boolean(video.thumbnail) && !imgError;
  const targetUrl = to || `/videos/${video._id}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/75 transition duration-200 hover:-translate-y-0.5 hover:border-indigo-500/50 hover:shadow-xl hover:shadow-indigo-500/10">
      <Link to={targetUrl} className="relative block aspect-video overflow-hidden bg-slate-950">
        {showThumbnail ? (
          <img
            src={video.thumbnail}
            alt={video.title}
            onError={() => setImgError(true)}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-blue-950 via-slate-900 to-purple-950 p-4 text-center">
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-500/40">
              <Play className="h-6 w-6 fill-current" />
            </div>
            <span className="line-clamp-1 text-xs font-semibold text-slate-300">{video.subject}</span>
          </div>
        )}

        {/* Play overlay */}
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/35 opacity-0 transition duration-200 group-hover:opacity-100">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg">
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          </div>
        </div>

        {/* Subject pill */}
        <span className="absolute left-3 top-3 rounded-lg bg-slate-950/80 px-2.5 py-1 text-[11px] font-semibold text-blue-300 ring-1 ring-blue-500/30 backdrop-blur-md">
          {video.subject}
        </span>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <Link to={targetUrl}>
            <h3 className="line-clamp-2 text-base font-semibold leading-snug text-slate-100 transition group-hover:text-blue-300">
              {video.title}
            </h3>
          </Link>
          {video.description && (
            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
              {video.description}
            </p>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500/25 to-purple-500/25 text-xs font-bold uppercase text-indigo-300 ring-1 ring-indigo-500/30">
              {authorName.slice(0, 2) || <User className="h-3.5 w-3.5" />}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-slate-200">{authorName}</p>
              <p className="text-[11px] text-slate-500">{formatDate(video.createdAt)}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-800/80 px-2 py-1 text-xs font-medium text-slate-300">
              <Eye className="h-3.5 w-3.5 text-purple-400" />
              {formatViews(video.views)}
            </span>
            {actionSlot}
          </div>
        </div>
      </div>
    </article>
  );
}
