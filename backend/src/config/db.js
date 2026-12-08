import mongoose from 'mongoose';

let cachedPromise = global.__mongoosePromise || null;

export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return true;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri || uri.includes('<username>')) {
    console.warn('⚠️  MONGODB_URI is not configured in backend/.env.');
    return false;
  }

  // If a previous connection dropped (readyState 0 or 3), discard the stale resolved promise
  if (mongoose.connection.readyState !== 2) {
    cachedPromise = null;
    global.__mongoosePromise = null;
  }

  try {
    if (!cachedPromise) {
      cachedPromise = mongoose.connect(uri, {
        maxPoolSize: 1,
        minPoolSize: 0,
        maxIdleTimeMS: 10000,
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000,
        socketTimeoutMS: 20000
      });
      global.__mongoosePromise = cachedPromise;
    }
    await cachedPromise;
    return mongoose.connection.readyState === 1;
  } catch (err) {
    cachedPromise = null;
    global.__mongoosePromise = null;
    console.error('❌ MongoDB connection error:', err.message);
    return false;
  }
};

export const getDbStatus = () => ({
  connected: mongoose.connection.readyState === 1,
  readyState: mongoose.connection.readyState,
  host: mongoose.connection.host || null,
  dbName: mongoose.connection.name || null
});
