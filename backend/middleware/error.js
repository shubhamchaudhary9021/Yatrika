const env = require('../config/env');
const ApiError = require('../utils/ApiError');

const notFound = (req, res, next) => next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.expose ? err.message : 'Something went wrong. Please try again.';
  let errors = err.errors;

  if (err.name === 'ValidationError' && err.errors) {
    status = 400;
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    message = errors[0].message;
  } else if (err.name === 'CastError') { status = 400; message = 'Invalid id or value'; }
  else if (err.code === 11000) { status = 409; message = 'A record with these details already exists.'; }
  else if (err.type === 'entity.too.large') { status = 413; message = 'Request is too large.'; }
  else if (err.type === 'entity.parse.failed') { status = 400; message = 'Malformed JSON body.'; }
  else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') { status = 401; message = 'Invalid or expired session. Please log in again.'; }

  if (status >= 500 && !env.isTest) console.error(err); // full detail stays in the server log only
  const body = { message };
  if (errors) body.errors = errors;
  res.status(status).json(body);
}

module.exports = { notFound, errorHandler };
