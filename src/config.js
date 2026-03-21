const path = require('path');

const PORT = process.env.PORT || 3000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'videos.db');
const VALID_STATUSES = ['not_watched', 'watching', 'watched'];
const OEMBED_BASE_URL = 'https://www.youtube.com/oembed';

module.exports = { PORT, DB_PATH, VALID_STATUSES, OEMBED_BASE_URL };
