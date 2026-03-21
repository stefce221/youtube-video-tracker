function runMigrations(db) {
  // Create categories table
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      color TEXT NOT NULL DEFAULT '#aaaaaa',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  // Seed default categories if table is empty
  const categoryCount = db.prepare('SELECT COUNT(*) as count FROM categories').get();
  if (categoryCount.count === 0) {
    const insertCat = db.prepare('INSERT INTO categories (name, color, sort_order) VALUES (?, ?, ?)');
    insertCat.run('Not Watched', '#aaaaaa', 0);
    insertCat.run('Watching', '#f9a825', 1);
    insertCat.run('Watched', '#4ecca3', 2);
  }

  // Create videos table (without CHECK constraint for dynamic categories)
  db.exec(`
    CREATE TABLE IF NOT EXISTS videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      url TEXT NOT NULL,
      video_id TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      channel_name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'not_watched',
      comment TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  // Migration: add comment column if missing (from earlier version)
  const columns = db.pragma('table_info(videos)').map((c) => c.name);
  if (!columns.includes('comment')) {
    db.exec("ALTER TABLE videos ADD COLUMN comment TEXT NOT NULL DEFAULT ''");
  }

  // Migration: remove CHECK constraint if present (recreate table without it)
  const createSql = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='videos'").get();
  if (createSql && createSql.sql && createSql.sql.includes('CHECK')) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS videos_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        url TEXT NOT NULL,
        video_id TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        channel_name TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'not_watched',
        comment TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      INSERT INTO videos_new SELECT * FROM videos;
      DROP TABLE videos;
      ALTER TABLE videos_new RENAME TO videos;
    `);
  }
}

module.exports = { runMigrations };
