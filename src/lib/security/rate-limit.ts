import { sql } from "drizzle-orm";
import { getDb, rateLimits } from "@/lib/db";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  limit: number;
  retryAfterSeconds: number;
  store: "postgres" | "memory";
}

export interface RateLimitStore {
  checkAndIncrement(
    bucketKey: string,
    limit: number,
    windowMs: number,
  ): Promise<RateLimitResult>;
}

const memoryBuckets = new Map<
  string,
  { windowStartMs: number; hitCount: number }
>();

export function resetMemoryRateLimits() {
  memoryBuckets.clear();
}

export const defaultMemoryRateLimitStore: RateLimitStore = {
  async checkAndIncrement(
    bucketKey: string,
    limit: number,
    windowMs: number,
  ): Promise<RateLimitResult> {
    const now = Date.now();
    const existing = memoryBuckets.get(bucketKey);

    if (!existing || now - existing.windowStartMs >= windowMs) {
      memoryBuckets.set(bucketKey, { windowStartMs: now, hitCount: 1 });
      return {
        allowed: true,
        remaining: Math.max(0, limit - 1),
        limit,
        retryAfterSeconds: Math.ceil(windowMs / 1000),
        store: "memory",
      };
    }

    existing.hitCount += 1;
    const allowed = existing.hitCount <= limit;
    const remaining = Math.max(0, limit - existing.hitCount);
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((existing.windowStartMs + windowMs - now) / 1000),
    );

    return {
      allowed,
      remaining,
      limit,
      retryAfterSeconds,
      store: "memory",
    };
  },
};

export async function checkIpRateLimit(
  namespace: "intake" | "lead",
  ipHash: string,
  limit: number,
  windowMs = 60 * 60 * 1000,
  overrideStore?: RateLimitStore,
): Promise<RateLimitResult> {
  const bucketKey = `${namespace}:${ipHash}`;
  if (overrideStore) {
    return overrideStore.checkAndIncrement(bucketKey, limit, windowMs);
  }

  const db = getDb();
  if (!db) {
    return defaultMemoryRateLimitStore.checkAndIncrement(
      bucketKey,
      limit,
      windowMs,
    );
  }

  const windowSeconds = Math.max(1, Math.floor(windowMs / 1000));

  const rows = await db
    .insert(rateLimits)
    .values({
      bucketKey,
      windowStart: new Date(),
      hitCount: 1,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: rateLimits.bucketKey,
      set: {
        windowStart: sql`CASE WHEN ${rateLimits.windowStart} + make_interval(secs => ${windowSeconds}::integer) <= NOW() THEN NOW() ELSE ${rateLimits.windowStart} END`,
        hitCount: sql`CASE WHEN ${rateLimits.windowStart} + make_interval(secs => ${windowSeconds}::integer) <= NOW() THEN 1 ELSE ${rateLimits.hitCount} + 1 END`,
        updatedAt: sql`NOW()`,
      },
    })
    .returning({
      hitCount: rateLimits.hitCount,
      windowStart: rateLimits.windowStart,
    });

  const row = rows[0];
  const hitCount = row?.hitCount ?? 1;
  const windowStartMs = row?.windowStart
    ? new Date(row.windowStart).getTime()
    : Date.now();
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((windowStartMs + windowMs - Date.now()) / 1000),
  );

  return {
    allowed: hitCount <= limit,
    remaining: Math.max(0, limit - hitCount),
    limit,
    retryAfterSeconds,
    store: "postgres",
  };
}
