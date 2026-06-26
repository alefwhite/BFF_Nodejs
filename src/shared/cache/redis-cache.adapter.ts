import Redis from "ioredis";
import type { CacheGateway } from "@/shared/cache/cache.port";
import { logger } from "@/shared/logger/logger";

export function createRedisCacheAdapter(redisUrl: string): CacheGateway {
	const redis = new Redis(redisUrl, {
		maxRetriesPerRequest: 3,
		lazyConnect: true,
	});

	redis.on("error", (err) => {
		logger.error({ err }, "Redis connection error");
	});

	return {
		async get<T>(key: string): Promise<T | null> {
			try {
				const value = await redis.get(key);
				if (!value) return null;
				return JSON.parse(value) as T;
			} catch (err) {
				logger.error({ err, key }, "Failed to get key from Redis cache");
				return null;
			}
		},

		async set<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
			try {
				const serialized = JSON.stringify(value);
				if (ttlSeconds) {
					await redis.set(key, serialized, "EX", ttlSeconds);
				} else {
					await redis.set(key, serialized);
				}
			} catch (err) {
				logger.error({ err, key }, "Failed to set key in Redis cache");
			}
		},

		async del(key: string): Promise<void> {
			try {
				await redis.del(key);
			} catch (err) {
				logger.error({ err, key }, "Failed to delete key from Redis cache");
			}
		},
	};
}
