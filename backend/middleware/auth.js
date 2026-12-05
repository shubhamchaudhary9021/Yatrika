const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../utils/token');

async function loadUser(req) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return null;
  let payload;
  try { payload = verifyToken(token); } catch (e) {
    throw new ApiError(401, e.name === 'TokenExpiredError' ? 'Your session has expired. Please log in again.' : 'Invalid authentication token.');
  }
  const user = await User.findById(payload.sub).select('+tokenVersion');
  if (!user || (user.tokenVersion || 0) !== (payload.v || 0)) throw new ApiError(401, 'Your session is no longer valid. Please log in again.');
  if (user.status === 'suspended') throw new ApiError(403, 'This account has been suspended by an admin.');
  return user;
}

/** Requires a valid JWT. Sets req.user. */
const protect = asyncHandler(async (req, res, next) => {
  const user = await loadUser(req);
  if (!user) throw new ApiError(401, 'Authentication required. Please log in.');
  req.user = user;
  next();
});

/** Attaches req.user when a valid token is present but never blocks anonymous requests. */
const optionalAuth = asyncHandler(async (req, res, next) => {
  req.user = await loadUser(req);
  next();
});

/** Role-based access control. Use after protect. */
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) return next(new ApiError(403, 'You do not have permission to perform this action.'));
  next();
};

module.exports = { protect, optionalAuth, authorize };
