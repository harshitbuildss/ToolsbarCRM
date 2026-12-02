import crypto from 'crypto';
import ApiKey from '../models/ApiKey.js';

export const requireApiKey = async (req, res, next) => {
  try {
    const rawKey = req.headers['x-api-key'] || req.query.apiKey;
    if (!rawKey || typeof rawKey !== 'string') {
      return res.status(401).json({ error: 'Missing X-API-Key header.' });
    }

    const keyHash = crypto.createHash('sha256').update(rawKey.trim()).digest('hex');
    const apiKey = await ApiKey.findOne({ keyHash, isActive: true });
    if (!apiKey) {
      return res.status(401).json({ error: 'Invalid or revoked API key.' });
    }

    apiKey.lastUsedAt = new Date();
    apiKey.requestCount += 1;
    await apiKey.save();

    req.apiKey = apiKey;
    next();
  } catch (err) {
    res.status(500).json({ error: 'API key authentication error.' });
  }
};
