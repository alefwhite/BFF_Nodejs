import type { FastifyInstance } from "fastify";
import { createPostsController } from "@/modules/posts/adapters/inbound/http/controllers/posts.controller";
import { createPostsRoutes } from "@/modules/posts/adapters/inbound/http/routes/posts.routes";
import { createCommentsHttpAdapter } from "@/modules/posts/adapters/outbound/http/comments-http.adapter";
import { createPostsHttpAdapter } from "@/modules/posts/adapters/outbound/http/posts-http.adapter";
import { createUsersHttpAdapter } from "@/modules/posts/adapters/outbound/http/users-http.adapter";
import { createGetPostDetailsUseCase } from "@/modules/posts/application/use-cases/get-post-details.usecase";
import { createListPostsUseCase } from "@/modules/posts/application/use-cases/list-posts.usecase";
import { createCommentsBreaker } from "@/modules/posts/infrastructure/breaker/comments.breaker";
import { createPostsBreaker } from "@/modules/posts/infrastructure/breaker/posts.breaker";
import { createUsersBreaker } from "@/modules/posts/infrastructure/breaker/users.breaker";
import type { CacheGateway } from "@/shared/cache/cache.port";
import { env } from "@/shared/config/env";
import { createHttpClient } from "@/shared/http/http-client";

export function registerPostsModule(
	fastify: FastifyInstance,
	cacheGateway: CacheGateway,
) {
	// 1. Create HTTP Clients referencing the corresponding mock microservices
	const postsHttpClient = createHttpClient(env.POSTS_API_URL);
	const commentsHttpClient = createHttpClient(env.COMMENTS_API_URL);
	const usersHttpClient = createHttpClient(env.USERS_API_URL);

	// 2. Create Circuit Breaker instances
	const postsBreaker = createPostsBreaker(postsHttpClient);
	const commentsBreaker = createCommentsBreaker(commentsHttpClient);
	const usersBreaker = createUsersBreaker(usersHttpClient);

	// 3. Create Outbound Adapters implementing outbound Ports
	const postsGateway = createPostsHttpAdapter(postsBreaker);
	const commentsGateway = createCommentsHttpAdapter(commentsBreaker);
	const usersGateway = createUsersHttpAdapter(usersBreaker);

	// 4. Instantiate Use Cases
	const listPostsUseCase = createListPostsUseCase(
		postsGateway,
		usersGateway,
		commentsGateway,
		cacheGateway,
	);
	const getPostDetailsUseCase = createGetPostDetailsUseCase(
		postsGateway,
		usersGateway,
		commentsGateway,
		cacheGateway,
	);

	// 5. Instantiate Controller
	const postsController = createPostsController(
		listPostsUseCase,
		getPostDetailsUseCase,
	);

	// 6. Register Fastify Routes plugin
	const postsRoutes = createPostsRoutes(postsController);
	fastify.register(postsRoutes);

	// 7. Cleanup Undici connection pools on server closure
	fastify.addHook("onClose", async () => {
		await Promise.all([
			postsHttpClient.close(),
			commentsHttpClient.close(),
			usersHttpClient.close(),
		]);
	});
}
