import type { FastifyInstance } from "fastify";
import { createCommentsController } from "@/modules/comments/adapters/inbound/http/controllers/comments.controller";
import { createCommentsRoutes } from "@/modules/comments/adapters/inbound/http/routes/comments.routes";
import { createCommentsHttpAdapter } from "@/modules/comments/adapters/outbound/http/comments-http.adapter";
import { createUsersHttpAdapter } from "@/modules/comments/adapters/outbound/http/users-http.adapter";
import { createGetCommentDetailsUseCase } from "@/modules/comments/application/use-cases/get-comment-details.usecase";
import { createListCommentsUseCase } from "@/modules/comments/application/use-cases/list-comments.usecase";
import { createCommentsBreaker } from "@/modules/comments/infrastructure/breaker/comments.breaker";
import { createUsersBreaker } from "@/modules/comments/infrastructure/breaker/users.breaker";
import type { CacheGateway } from "@/shared/cache/cache.port";
import { env } from "@/shared/config/env";
import { createHttpClient } from "@/shared/http/http-client";

export function registerCommentsModule(
	fastify: FastifyInstance,
	cacheGateway: CacheGateway,
) {
	// 1. Create HTTP Clients
	const commentsHttpClient = createHttpClient(env.COMMENTS_API_URL);
	const usersHttpClient = createHttpClient(env.USERS_API_URL);

	// 2. Create Circuit Breaker wrappers
	const commentsBreaker = createCommentsBreaker(commentsHttpClient);
	const usersBreaker = createUsersBreaker(usersHttpClient);

	// 3. Create Outbound Adapters
	const commentsGateway = createCommentsHttpAdapter(commentsBreaker);
	const usersGateway = createUsersHttpAdapter(usersBreaker);

	// 4. Create Inbound Use Cases with dependencies injected
	const listCommentsUseCase = createListCommentsUseCase(
		commentsGateway,
		usersGateway,
		cacheGateway,
	);
	const getCommentDetailsUseCase = createGetCommentDetailsUseCase(
		commentsGateway,
		usersGateway,
		cacheGateway,
	);

	// 5. Create Inbound Controller
	const controller = createCommentsController(
		listCommentsUseCase,
		getCommentDetailsUseCase,
	);

	// 6. Register Fastify routes
	fastify.register(createCommentsRoutes(controller));
}
