import mongoose from 'mongoose';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let listenersAttached = false;

function attachConnectionListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('connected', () => {
    console.log(`[DB] MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  });

  mongoose.connection.on('error', (err) => {
    console.error('[DB] MongoDB connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[DB] MongoDB disconnected');
  });
}

/**
 * Connect to MongoDB Atlas with bounded retry and backoff.
 */
export async function connectDB({ retries = 5, retryDelayMs = 4000 } = {}) {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error('MONGO_URI is not defined in environment variables.');
  }

  attachConnectionListeners();

  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 8000,
      });
      return mongoose.connection;
    } catch (err) {
      const isLastAttempt = attempt === retries;
      console.error(
        `[DB] Connection attempt ${attempt}/${retries} failed: ${err.message}`
      );

      if (isLastAttempt) {
        throw err;
      }

      console.log(`[DB] Retrying connection in ${retryDelayMs / 1000}s...`);
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    }
  }
}

export function getDbStatus() {
  return READY_STATES[mongoose.connection.readyState] || 'unknown';
}
