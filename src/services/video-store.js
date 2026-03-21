const db = require('../db/connection');

function attachCategories(videos) {
  if (videos.length === 0) return videos;

  const allJunctions = db.prepare(`
    SELECT vc.video_id, c.id, c.name, c.color
    FROM video_categories vc
    JOIN categories c ON vc.category_id = c.id
    ORDER BY c.sort_order ASC, c.id ASC
  `).all();

  const catsByVideo = {};
  allJunctions.forEach((row) => {
    if (!catsByVideo[row.video_id]) {
      catsByVideo[row.video_id] = [];
    }
    catsByVideo[row.video_id].push({ id: row.id, name: row.name, color: row.color });
  });

  return videos.map((v) => ({
    ...v,
    categories: catsByVideo[v.id] || [],
  }));
}

function getAllVideos() {
  const videos = db.prepare('SELECT * FROM videos ORDER BY created_at DESC').all();
  return attachCategories(videos);
}

function findByVideoId(videoId) {
  const video = db.prepare('SELECT * FROM videos WHERE video_id = ?').get(videoId);
  if (!video) return null;
  return attachCategories([video])[0];
}

function findById(id) {
  const video = db.prepare('SELECT * FROM videos WHERE id = ?').get(id);
  if (!video) return null;
  return attachCategories([video])[0];
}

function addVideo({ url, videoId, title, channelName, duration, publishedAt }) {
  const stmt = db.prepare(
    'INSERT INTO videos (url, video_id, title, channel_name, duration, published_at) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const result = stmt.run(url, videoId, title, channelName, duration || null, publishedAt || null);
  const newId = result.lastInsertRowid;

  // Auto-assign "Not Watched" category if it exists
  const notWatched = db.prepare("SELECT id FROM categories WHERE name = 'Not Watched'").get();
  if (notWatched) {
    db.prepare('INSERT OR IGNORE INTO video_categories (video_id, category_id) VALUES (?, ?)').run(newId, notWatched.id);
  }

  return findById(newId);
}

function addVideoCategory(videoId, categoryId) {
  db.prepare('INSERT OR IGNORE INTO video_categories (video_id, category_id) VALUES (?, ?)').run(videoId, categoryId);
  return findById(videoId);
}

function removeVideoCategory(videoId, categoryId) {
  const result = db.prepare('DELETE FROM video_categories WHERE video_id = ? AND category_id = ?').run(videoId, categoryId);
  if (result.changes === 0) {
    return null;
  }
  return findById(videoId);
}

function updateComment(id, comment) {
  const stmt = db.prepare('UPDATE videos SET comment = ? WHERE id = ?');
  const result = stmt.run(comment, id);

  if (result.changes === 0) {
    return null;
  }

  return findById(id);
}

function deleteVideo(id) {
  const result = db.prepare('DELETE FROM videos WHERE id = ?').run(id);
  return result.changes > 0;
}

function importVideo({ url, videoId, title, channelName, comment, categoryIds }) {
  const stmt = db.prepare(
    'INSERT INTO videos (url, video_id, title, channel_name, comment) VALUES (?, ?, ?, ?, ?)'
  );
  const result = stmt.run(url, videoId, title, channelName, comment);
  const newId = result.lastInsertRowid;

  if (categoryIds && categoryIds.length > 0) {
    const insertJunction = db.prepare('INSERT OR IGNORE INTO video_categories (video_id, category_id) VALUES (?, ?)');
    categoryIds.forEach((catId) => insertJunction.run(newId, catId));
  }
}

module.exports = {
  getAllVideos,
  findByVideoId,
  findById,
  addVideo,
  addVideoCategory,
  removeVideoCategory,
  updateComment,
  deleteVideo,
  importVideo,
};
