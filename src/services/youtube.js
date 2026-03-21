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

  return {
    title: data.title,
    channelName: data.author_name,
  };
}

module.exports = { extractVideoId, fetchVideoMetadata };
