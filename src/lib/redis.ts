import { Redis } from "@upstash/redis";

let _redis: Redis | null = null;

export function getRedis() {
  if (!_redis) {
    _redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    });
  }
  return _redis;
}

const CACHE_TTL = 300;

function getKey(userId: string, prefix: string): string {
  return `floussly:${userId}:${prefix}`;
}

export async function getCached<T>(
  userId: string,
  prefix: string,
  fetchFn: () => Promise<T>,
): Promise<T> {
  const key = getKey(userId, prefix);
  const cached = await getRedis().get<T>(key);
  if (cached) return cached;

  const data = await fetchFn();
  await getRedis().setex(key, CACHE_TTL, JSON.stringify(data));
  return data;
}

export async function invalidateCache(
  userId: string,
  ...prefixes: string[]
): Promise<void> {
  if (prefixes.length === 0) {
    const pattern = `floussly:${userId}:*`;
    const keys = await getRedis().keys(pattern);
    if (keys.length > 0) await getRedis().del(...keys);
    return;
  }

  const keys = prefixes.map((p) => getKey(userId, p));
  await getRedis().del(...keys);
}
