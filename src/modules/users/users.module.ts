import type { FastifyInstance } from "fastify";
import { createUsersController } from "@/modules/users/adapters/inbound/http/controllers/users.controller";
import { createUsersRoutes } from "@/modules/users/adapters/inbound/http/routes/users.routes";
import { createUsersHttpAdapter } from "@/modules/users/adapters/outbound/http/users-http.adapter";
import { createGetUserDetailsUseCase } from "@/modules/users/application/use-cases/get-user-details.usecase";
import { createListUsersUseCase } from "@/modules/users/application/use-cases/list-users.usecase";
import { createUsersBreaker } from "@/modules/users/infrastructure/breaker/users.breaker";
import type { CacheGateway } from "@/shared/cache/cache.port";
import { env } from "@/shared/config/env";
import { createHttpClient } from "@/shared/http/http-client";

export function registerUsersModule(
	fastify: FastifyInstance,
	cacheGateway: CacheGateway,
) {
	// 1. Create HTTP Client targeting external Users API
	const usersHttpClient = createHttpClient(
		env.USERS_API_URL || "http://localhost:3003",
	);

	// 2. Create Circuit Breaker wrapper
	const usersBreaker = createUsersBreaker(usersHttpClient);

	// 3. Create Outbound Adapter (implements UsersGateway port)
	const usersGateway = createUsersHttpAdapter(usersBreaker);

	// 4. Create Inbound Use Cases with dependencies injected
	const listUsersUseCase = createListUsersUseCase(usersGateway, cacheGateway);
	const getUserDetailsUseCase = createGetUserDetailsUseCase(
		usersGateway,
		cacheGateway,
	);

	// 5. Create Inbound Controller
	const controller = createUsersController(
		listUsersUseCase,
		getUserDetailsUseCase,
	);

	// 6. Register Fastify routes
	fastify.register(createUsersRoutes(controller));
}
