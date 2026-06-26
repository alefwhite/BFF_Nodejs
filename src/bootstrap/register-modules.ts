import type { FastifyInstance } from "fastify";
import { registerCommentsModule } from "@/modules/comments/comments.module";
import { registerPostsModule } from "@/modules/posts/posts.module";
import { registerUsersModule } from "@/modules/users/users.module";
import { createInMemoryCacheAdapter } from "@/shared/cache/in-memory-cache.adapter";
import { createRedisCacheAdapter } from "@/shared/cache/redis-cache.adapter";
import { env } from "@/shared/config/env";
import { logger } from "@/shared/logger/logger";

export function registerModules(fastify: FastifyInstance) {
	// Initialize cache adapter (graceful fallback if Redis is not configured)
	const redisUrl = env.REDIS_URL;
	const cacheGateway = redisUrl
		? createRedisCacheAdapter(redisUrl)
		: createInMemoryCacheAdapter();

	if (redisUrl) {
		logger.info("Cache layer initialized using Redis");
	} else {
		logger.warn(
			"Redis URL not provided. Cache layer initialized using In-Memory fallback",
		);
	}

	// Register BFF feature modules
	registerPostsModule(fastify, cacheGateway);
	registerUsersModule(fastify, cacheGateway);
	registerCommentsModule(fastify, cacheGateway);
}
