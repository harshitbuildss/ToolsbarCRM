import { Redis } from '@upstash/redis';

let client = null;

export function isRedisConfigured() {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}

export function getRedisClient() {
  if (!isRedisConfigured()) return null;
  if (!client) {
    client = Redis.fromEnv();
  }
  return client;
}

export async function redisGetJson(key) {
  const redis = getRedisClient();
  if (!redis) return null;
  try {
    const val = await redis.get(key);
    if (val === null || val === undefined) return null;
    if (typeof val === 'string') {
      try { return JSON.parse(val); } catch { return val; }
    }
    return val;
  } catch {
    return null;
  }
}

export async function redisSetJson(key, value, ttlSeconds = 300) {
  const redis = getRedisClient();
  if (!redis) return null;
  try {
    return await redis.set(key, JSON.stringify(value), { ex: Math.max(1, Math.floor(ttlSeconds)) });
  } catch {
    return null;
  }
}

export async function redisDel(...keys) {
  const redis = getRedisClient();
  const valid = keys.filter(Boolean);
  if (!redis || !valid.length) return null;
  try {
    return await redis.del(...valid);
  } catch {
    return null;
  }
}
