const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

/** validate(schema) parses req.body with a zod schema and replaces it with the cleaned value. */
const validate = (schema, source = 'body') => (req, res, next) => {
  const r = schema.safeParse(req[source]);
  if (!r.success) {
    const errors = r.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    return next(new ApiError(400, errors[0] ? `${errors[0].field ? errors[0].field + ': ' : ''}${errors[0].message}` : 'Invalid request', errors));
  }
  req[source] = r.data;
  next();
};

/** Rejects malformed ObjectIds with 400 instead of a Mongoose CastError. */
const validId = (...params) => (req, res, next) => {
  for (const p of params) {
    if (!mongoose.isValidObjectId(req.params[p])) return next(new ApiError(400, 'Invalid id'));
  }
  next();
};

module.exports = { validate, validId };
