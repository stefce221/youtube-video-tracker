function runMigrations(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      url TEXT NOT NULL,
      video_id TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      channel_name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'not_watched'
        CHECK(status IN ('not_watched', 'watching', 'watched')),
      comment TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  const columns = db.pragma('table_info(videos)').map((c) => c.name);
  if (!columns.includes('comment')) {
    db.exec("ALTER TABLE videos ADD COLUMN comment TEXT NOT NULL DEFAULT ''");
  }
}

module.exports = { runMigrations };
