const dotenvPath = require('path');
require('dotenv').config({ path: dotenvPath.join(__dirname, '..', '.env') });
const express = require('express');
const path = require('path');
const { PORT } = require('./config');
const db = require('./db/connection');
const { runMigrations } = require('./db/migrations');
const videosRouter = require('./routes/videos');
const categoriesRouter = require('./routes/categories');
const { errorHandler } = require('./middleware/error-handler');
const { authMiddleware, loginHandler } = require('./middleware/auth');

try {
  runMigrations(db);
} catch (err) {
  console.error('[FATAL] Migration failed:', err.message);
  process.exit(1);
}

const app = express();

app.use(express.json({ limit: '5mb' }));
app.use(authMiddleware);
app.use(express.static(path.join(__dirname, '..', 'public')));

app.post('/api/login', loginHandler);
app.use('/api/videos', videosRouter);
app.use('/api/categories', categoriesRouter);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`YouTube Video Tracker running at http://localhost:${PORT}`);
});
