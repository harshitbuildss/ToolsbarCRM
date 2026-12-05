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

  try {
    if (!cachedPromise) {
      cachedPromise = mongoose.connect(uri, {
        maxPoolSize: 10,
        minPoolSize: 1,
        serverSelectionTimeoutMS: 5000,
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
