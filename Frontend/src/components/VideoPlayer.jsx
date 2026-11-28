import { useEffect, useState } from 'react';
import { ExternalLink, Film, RotateCcw } from 'lucide-react';
import { getEmbedUrl, resolvePlayableVideoUrl } from '../utils/videoUtils';

export default function VideoPlayer({ videoUrl, thumbnail, title }) {
  const [videoError, setVideoError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  const playableUrl = resolvePlayableVideoUrl(videoUrl);
  const embedUrl = getEmbedUrl(playableUrl);

  useEffect(() => {
    setVideoError(false);
  }, [playableUrl]);

  if (!videoUrl) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 text-slate-400">
        <Film className="mb-2 h-10 w-10 text-slate-600" />
        <p className="text-sm">No video source provided.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-800/90 bg-black shadow-2xl shadow-indigo-950/30">
      <div className="relative aspect-video w-full">
        {embedUrl ? (
          <iframe
            src={embedUrl}
            title={title || 'Educational video player'}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        ) : videoError ? (
          <div className="flex h-full w-full flex-col items-center justify-center bg-slate-900 px-6 text-center">
            <Film className="mb-3 h-10 w-10 text-indigo-400" />
            <p className="text-sm font-medium text-slate-200">
              Could not play this video directly inside the browser player.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setVideoError(false);
                  setRetryKey((k) => k + 1);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Retry Player
              </button>
              <a
                href={playableUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2 text-xs font-semibold text-white transition hover:from-blue-500 hover:to-purple-500"
              >
                Open Video Source
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        ) : (
          <video
            key={`${playableUrl}-${retryKey}`}
            src={playableUrl}
            poster={thumbnail || undefined}
            controls
            playsInline
            preload="metadata"
            onError={() => setVideoError(true)}
            className="h-full w-full bg-black object-contain"
          >
            Your browser does not support HTML5 video playback.
          </video>
        )}
      </div>
    </div>
  );
}
