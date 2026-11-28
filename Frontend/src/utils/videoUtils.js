const LEGACY_SAMPLE_FALLBACKS = {
  'forbiggerblazes.mp4': 'https://media.w3.org/2010/05/sintel/trailer.mp4',
  'forbiggerescapes.mp4': 'https://media.w3.org/2010/05/bunny/trailer.mp4',
  'forbiggerfun.mp4': 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  'forbiggerjoy.mp4': 'https://vjs.zencdn.net/v/oceans.mp4',
  'forbiggermeltdowns.mp4': 'https://www.w3schools.com/html/mov_bbb.mp4',
  'wearegoingonbullrun.mp4': 'https://www.w3schools.com/html/movie.mp4',
  'subaruoutbackonstreetanddirt.mp4': 'https://www.w3schools.com/html/mov_bbb.mp4',
  'sintel.mp4': 'https://media.w3.org/2010/05/sintel/trailer.mp4',
};

/**
 * Convert YouTube, Vimeo, or Google Drive links into embeddable iframe URLs.
 */
export function getEmbedUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const videoId = parsed.searchParams.get('v');
      if (videoId) return `https://www.youtube.com/embed/${videoId}`;
      if (parsed.pathname.startsWith('/embed/')) return rawUrl.trim();
      if (parsed.pathname.startsWith('/shorts/')) {
        const shortId = parsed.pathname.split('/shorts/')[1]?.split('/')[0];
        if (shortId) return `https://www.youtube.com/embed/${shortId}`;
      }
      if (parsed.pathname.startsWith('/live/')) {
        const liveId = parsed.pathname.split('/live/')[1]?.split('/')[0];
        if (liveId) return `https://www.youtube.com/embed/${liveId}`;
      }
    }

    if (host === 'youtu.be') {
      const videoId = parsed.pathname.replace('/', '').split('/')[0];
      if (videoId) return `https://www.youtube.com/embed/${videoId}`;
    }

    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      if (host === 'player.vimeo.com' && parsed.pathname.startsWith('/video/')) {
        return rawUrl.trim();
      }
      const segments = parsed.pathname.split('/').filter(Boolean);
      const vimeoId = segments[segments.length - 1];
      if (vimeoId && /^\d+$/.test(vimeoId)) {
        return `https://player.vimeo.com/video/${vimeoId}`;
      }
    }

    if (host === 'drive.google.com') {
      const fileMatch = parsed.pathname.match(/\/file\/d\/([^/]+)/);
      const fileId = fileMatch?.[1] || parsed.searchParams.get('id');
      if (fileId) {
        return `https://drive.google.com/file/d/${fileId}/preview`;
      }
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Replace broken legacy gtv-videos-bucket demo URLs with verified playable MP4 sources.
 */
export function resolvePlayableVideoUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return rawUrl;
  const trimmed = rawUrl.trim();
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (
      (host === 'commondatastorage.googleapis.com' || host === 'storage.googleapis.com') &&
      parsed.pathname.toLowerCase().includes('/gtv-videos-bucket/sample/')
    ) {
      const fileName = parsed.pathname.split('/').pop()?.toLowerCase() || '';
      return LEGACY_SAMPLE_FALLBACKS[fileName] || 'https://media.w3.org/2010/05/sintel/trailer.mp4';
    }
  } catch {
    return trimmed;
  }
  return trimmed;
}
