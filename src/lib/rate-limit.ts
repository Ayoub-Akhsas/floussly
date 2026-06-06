import { getRedis } from "@/lib/redis";

export interface RateLimitResult {
  success: boolean;
  remaining: number;
}

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

export async function rateLimitByIp(
  request: Request,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const ip = getClientIp(request);
  return rateLimit(`ip:${ip}`, limit, windowSeconds);
}

export async function rateLimitByKey(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  return rateLimit(key, limit, windowSeconds);
}

async function rateLimit(
  identifier: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const redis = getRedis();
  const now = Math.floor(Date.now() / 1000);
  const windowKey = `ratelimit:${identifier}:${Math.floor(now / windowSeconds)}`;

  const count = await redis.incr(windowKey);
  if (count === 1) {
    await redis.expire(windowKey, windowSeconds);
  }

  return {
    success: count <= limit,
    remaining: Math.max(0, limit - count),
  };
}
