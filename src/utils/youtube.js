/**
 * YouTube utility - fetches video metadata from a YouTube URL
 * Uses oEmbed API (no key needed) + YouTube Data API v3 (optional)
 */

export function extractYouTubeVideoId(url) {
  if (!url) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/)([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

export function isValidYouTubeUrl(url) {
  return !!extractYouTubeVideoId(url);
}

export async function fetchYouTubeMetadata(url) {
  const videoId = extractYouTubeVideoId(url);
  if (!videoId) throw new Error('Invalid YouTube URL');

  // Try YouTube oEmbed first (free, no key required)
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;
    const res = await fetch(oembedUrl);
    if (res.ok) {
      const data = await res.json();
      return {
        videoId,
        title: data.title || 'Unknown Title',
        channelName: data.author_name || 'Unknown Channel',
        thumbnailUrl: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
        videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
      };
    }
  } catch (e) {
    console.warn('oEmbed failed, trying Data API...');
  }

  // Fallback: YouTube Data API v3
  const apiKey = import.meta.env.VITE_YOUTUBE_API_KEY;
  if (apiKey && apiKey !== 'your_youtube_data_api_key') {
    try {
      const apiUrl = `https://www.googleapis.com/youtube/v3/videos?id=${videoId}&key=${apiKey}&part=snippet`;
      const res = await fetch(apiUrl);
      if (res.ok) {
        const data = await res.json();
        if (data.items && data.items.length > 0) {
          const snippet = data.items[0].snippet;
          return {
            videoId,
            title: snippet.title,
            channelName: snippet.channelTitle,
            thumbnailUrl: snippet.thumbnails?.high?.url || `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
            videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
          };
        }
      }
    } catch (e) {
      console.warn('YouTube Data API failed');
    }
  }

  // Minimal fallback
  return {
    videoId,
    title: 'Video ' + videoId,
    channelName: 'YouTube Channel',
    thumbnailUrl: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
    videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
  };
}
