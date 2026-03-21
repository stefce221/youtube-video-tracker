const crypto = require('crypto');

const APP_PASSWORD = 'dsa';

function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

const validTokens = new Set();

function authMiddleware(req, res, next) {
  // Allow login endpoint through
  if (req.path === '/api/login') {
    return next();
  }

  const token = req.headers['x-auth-token'] || req.query.token;

  if (token && validTokens.has(token)) {
    return next();
  }

  // For API requests, return 401
  if (req.path.startsWith('/api/')) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }

  // For page requests, serve login page
  return next();
}

function loginHandler(req, res) {
  const { password } = req.body;

  if (password === APP_PASSWORD) {
    const token = generateToken();
    validTokens.add(token);
    return res.json({ success: true, data: { token } });
  }

  return res.status(401).json({ success: false, error: 'Wrong password' });
}

module.exports = { authMiddleware, loginHandler };
