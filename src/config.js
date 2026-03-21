const path = require('path');

const PORT = process.env.PORT || 3000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'videos.db');
const OEMBED_BASE_URL = 'https://www.youtube.com/oembed';
const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY || '';

module.exports = { PORT, DB_PATH, OEMBED_BASE_URL, YOUTUBE_API_KEY };
