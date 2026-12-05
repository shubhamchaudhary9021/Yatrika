const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const env = require('./config/env');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();
app.set('trust proxy', 1); // Render sits behind a proxy; needed for correct client IPs in rate limiting

app.use(helmet());
app.use(cors({
  origin(origin, cb) {
    // allow tools without an Origin header (curl, health checks) and the configured frontend origins
    if (!origin || env.clientUrls.includes(origin.replace(/\/$/, ''))) return cb(null, true);
    cb(null, false); // blocked: no CORS headers are sent, so the browser refuses the response
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '2mb' })); // package images are sent as small data URLs
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 600, standardHeaders: true, legacyHeaders: false, skip: () => env.isTest, message: { message: 'Too many requests. Please slow down.' } }));

app.get('/api/health', (req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({ status: dbUp ? 'ok' : 'degraded', database: dbUp ? 'connected' : 'disconnected', uptime: Math.round(process.uptime()), time: new Date().toISOString() });
});
app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
