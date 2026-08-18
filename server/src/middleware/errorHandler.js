export function notFound(_req, res) {
  res.status(404).json({
    error: 'That CareBridge endpoint was not found.',
    code: 'NOT_FOUND'
  });
}

export function errorHandler(err, _req, res, _next) {
  console.error('[carebridge]', err);
  res.status(500).json({
    error: 'Something went wrong on our side. Please try again in a moment.',
    code: 'SERVER_ERROR'
  });
}
