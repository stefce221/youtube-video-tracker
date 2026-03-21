const { OEMBED_BASE_URL } = require('../config');

const VIDEO_ID_PATTERNS = [
  /(?:youtube\.com\/watch\?.*v=)([a-zA-Z0-9_-]{11})/,
  /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
  /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
  /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  /(?:youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/,
];

function extractVideoId(url) {
  if (!url || typeof url !== 'string') {
    return null;
  }

  for (const pattern of VIDEO_ID_PATTERNS) {
    const match = url.match(pattern);
    if (match) {
      return match[1];
    }
  }

  return null;
}

/**
 * Parse ISO 8601 duration (PT1H2M3S) to total seconds
 */
function parseDuration(isoDuration) {
  if (!isoDuration) return 0;
  const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] || '0', 10);
  const minutes = parseInt(match[2] || '0', 10);
  const seconds = parseInt(match[3] || '0', 10);
  return hours * 3600 + minutes * 60 + seconds;
}

/**
 * Format seconds to human-readable duration (e.g., "1:02:03" or "5:23")
 */
function formatDuration(totalSeconds) {
  if (!totalSeconds || totalSeconds <= 0) return null;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

async function fetchVideoMetadata(videoId) {
  const params = new URLSearchParams({
    url: `https://www.youtube.com/watch?v=${videoId}`,
    format: 'json',
  });
  const url = `${OEMBED_BASE_URL}?${params}`;

  const response = await fetch(url, { signal: AbortSignal.timeout(5000) });

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error('Video is private or restricted');
    }
    if (response.status === 404) {
      throw new Error('Video not found');
    }
    throw new Error(`Failed to fetch video metadata (status ${response.status})`);
  }

  const data = await response.json();

  const result = {
    title: data.title,
    channelName: data.author_name,
    duration: null,
    publishedAt: null,
  };

  // Fetch extra details from YouTube Data API v3 if key is available
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (apiKey) {
    try {
      const extraData = await fetchVideoDetails(videoId, apiKey);
      result.duration = extraData.duration;
      result.publishedAt = extraData.publishedAt;
    } catch (err) {
      console.error('Failed to fetch video details:', err.message);
    }
  }

  return result;
}

async function fetchVideoDetails(videoId, apiKey) {
  const params = new URLSearchParams({
    part: 'contentDetails,snippet',
    id: videoId,
    key: apiKey,
  });
  const url = `https://www.googleapis.com/youtube/v3/videos?${params}`;

  const response = await fetch(url, { signal: AbortSignal.timeout(5000) });

  if (!response.ok) {
    throw new Error(`YouTube API error (status ${response.status})`);
  }

  const data = await response.json();

  if (!data.items || data.items.length === 0) {
    return { duration: null, publishedAt: null };
  }

  const item = data.items[0];
  const isoDuration = item.contentDetails.duration;
  const totalSeconds = parseDuration(isoDuration);

  return {
    duration: formatDuration(totalSeconds),
    publishedAt: item.snippet.publishedAt || null,
  };
}

module.exports = { extractVideoId, fetchVideoMetadata, fetchVideoDetails, formatDuration, parseDuration };
