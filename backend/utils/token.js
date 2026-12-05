const jwt = require('jsonwebtoken');
const env = require('../config/env');

const signToken = (user) => jwt.sign({ sub: String(user._id), role: user.role, v: user.tokenVersion || 0 }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
const verifyToken = (t) => jwt.verify(t, env.jwtSecret);

module.exports = { signToken, verifyToken };
