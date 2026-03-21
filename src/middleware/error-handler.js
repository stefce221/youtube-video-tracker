function errorHandler(err, req, res, _next) {
  console.error(`[ERROR] ${err.message}`);

  const statusCode = err.statusCode || 500;
  const isOperational = statusCode < 500;
  res.status(statusCode).json({
    success: false,
    data: null,
    error: isOperational ? err.message : 'Internal server error',
  });
}

module.exports = { errorHandler };
