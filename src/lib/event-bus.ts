import { EventEmitter } from "events";
import { Redis } from "@upstash/redis";

export interface StreamEvent {
  type: string;
  data: unknown;
}

let _redis: Redis | null = null;

function getRedis() {
  if (!_redis) {
    _redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    });
  }
  return _redis;
}

const emitter = new EventEmitter();
emitter.setMaxListeners(200);

export function subscribeToUser(
  userId: string,
  callback: (event: StreamEvent) => void,
): () => void {
  emitter.on(userId, callback);
  return () => {
    emitter.off(userId, callback);
  };
}

const SSE_CHANNEL = "floussly-updates";

export async function publishEvent(
  userId: string,
  type: string,
  data: unknown,
) {
  const event: StreamEvent = { type, data };

  emitter.emit(userId, event);

  try {
    await getRedis().publish(
      SSE_CHANNEL,
      JSON.stringify({ userId, type, data }),
    );
  } catch {
    // Redis publish is best-effort
  }
}
