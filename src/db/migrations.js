function nameToSlug(name) {
  return name.toLowerCase().replace(/\s+/g, '_');
}

function runMigrations(db) {
  // Enable foreign key enforcement
  db.pragma('foreign_keys = ON');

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

  // Create videos table (may already exist with or without status column)
  db.exec(`
    CREATE TABLE IF NOT EXISTS videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      url TEXT NOT NULL,
      video_id TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      channel_name TEXT NOT NULL,
      comment TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  // Create junction table for many-to-many video <-> category
  db.exec(`
    CREATE TABLE IF NOT EXISTS video_categories (
      video_id INTEGER NOT NULL,
      category_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (video_id, category_id),
      FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
    )
  `);

  // Migration: if videos table still has a `status` column, migrate to junction table
  // This must run before column-addition migrations so the recreated table gets those columns too
  const columnsInitial = db.pragma('table_info(videos)').map((c) => c.name);
  if (columnsInitial.includes('status')) {
    const migrateTransaction = db.transaction(() => {
      // Migrate existing status values to video_categories junction rows
      const allVideos = db.prepare('SELECT id, status FROM videos').all();
      const allCategories = db.prepare('SELECT id, name FROM categories').all();
      const categoryBySlug = {};
      allCategories.forEach((c) => {
        categoryBySlug[nameToSlug(c.name)] = c.id;
      });

      const insertJunction = db.prepare('INSERT OR IGNORE INTO video_categories (video_id, category_id) VALUES (?, ?)');
      allVideos.forEach((v) => {
        const catId = categoryBySlug[v.status];
        if (catId) {
          insertJunction.run(v.id, catId);
        }
      });

      // Recreate videos table without the status column
      db.exec(`
        CREATE TABLE videos_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          url TEXT NOT NULL,
          video_id TEXT NOT NULL UNIQUE,
          title TEXT NOT NULL,
          channel_name TEXT NOT NULL,
          comment TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        INSERT INTO videos_new (id, url, video_id, title, channel_name, comment, created_at)
          SELECT id, url, video_id, title, channel_name, comment, created_at FROM videos;
        DROP TABLE videos;
        ALTER TABLE videos_new RENAME TO videos;
      `);
    });
    migrateTransaction();
  }

  // Migration: add comment column if missing (from earlier version)
  const columns = db.pragma('table_info(videos)').map((c) => c.name);
  if (!columns.includes('comment')) {
    db.exec("ALTER TABLE videos ADD COLUMN comment TEXT NOT NULL DEFAULT ''");
  }

  // Migration: add duration column if missing
  if (!columns.includes('duration')) {
    db.exec("ALTER TABLE videos ADD COLUMN duration TEXT DEFAULT NULL");
  }

  // Migration: add published_at column if missing
  const columnsAfterDuration = db.pragma('table_info(videos)').map((c) => c.name);
  if (!columnsAfterDuration.includes('published_at')) {
    db.exec("ALTER TABLE videos ADD COLUMN published_at TEXT DEFAULT NULL");
  }
}

module.exports = { runMigrations };
