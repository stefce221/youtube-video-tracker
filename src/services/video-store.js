const db = require('../db/connection');

function getAllVideos() {
  return db.prepare('SELECT * FROM videos ORDER BY created_at DESC').all();
}

function findByVideoId(videoId) {
  return db.prepare('SELECT * FROM videos WHERE video_id = ?').get(videoId);
}

function addVideo({ url, videoId, title, channelName }) {
  const stmt = db.prepare(
    'INSERT INTO videos (url, video_id, title, channel_name) VALUES (?, ?, ?, ?)'
  );
  const result = stmt.run(url, videoId, title, channelName);
  return db.prepare('SELECT * FROM videos WHERE id = ?').get(result.lastInsertRowid);
}

function updateStatus(id, status) {
  const stmt = db.prepare('UPDATE videos SET status = ? WHERE id = ?');
  const result = stmt.run(status, id);

  if (result.changes === 0) {
    return null;
  }

  return db.prepare('SELECT * FROM videos WHERE id = ?').get(id);
}

function updateComment(id, comment) {
  const stmt = db.prepare('UPDATE videos SET comment = ? WHERE id = ?');
  const result = stmt.run(comment, id);

  if (result.changes === 0) {
    return null;
  }

  return db.prepare('SELECT * FROM videos WHERE id = ?').get(id);
}

function deleteVideo(id) {
  const result = db.prepare('DELETE FROM videos WHERE id = ?').run(id);
  return result.changes > 0;
}

function importVideo({ url, videoId, title, channelName, status, comment }) {
  const stmt = db.prepare(
    'INSERT INTO videos (url, video_id, title, channel_name, status, comment) VALUES (?, ?, ?, ?, ?, ?)'
  );
  stmt.run(url, videoId, title, channelName, status, comment);
}

module.exports = { getAllVideos, findByVideoId, addVideo, updateStatus, updateComment, deleteVideo, importVideo };
