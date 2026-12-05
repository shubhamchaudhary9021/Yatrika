const env = require('./config/env');
const { connectDB } = require('./config/db');
const app = require('./app');

async function start() {
  env.assertReady();
  await connectDB();
  console.log('MongoDB connected');
  const server = app.listen(env.port, () => console.log(`Yatrika API listening on port ${env.port} (${env.nodeEnv})`));
  const stop = () => server.close(() => process.exit(0));
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}

start().catch((err) => { console.error('Failed to start server:', err.message); process.exit(1); });
