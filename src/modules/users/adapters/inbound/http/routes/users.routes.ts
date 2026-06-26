import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import type { UsersController } from "@/modules/users/adapters/inbound/http/controllers/users.controller";
import {
	getUserParamsSchema,
	listUsersResponseSchema,
	userResponseSchema,
} from "@/modules/users/adapters/inbound/http/schemas/users.schemas";

export function createUsersRoutes(controller: UsersController) {
	return (
		fastify: FastifyInstance,
		_opts: unknown,
		done: (err?: Error) => void,
	) => {
		const app = fastify.withTypeProvider<ZodTypeProvider>();

		app.get("/users", {
			schema: {
				description: "List all users",
				tags: ["Users"],
				response: {
					200: listUsersResponseSchema,
				},
			},
			handler: controller.handleListUsers,
		});

		app.get("/users/:id", {
			schema: {
				description: "Get user details by ID",
				tags: ["Users"],
				params: getUserParamsSchema,
				response: {
					200: userResponseSchema,
				},
			},
			handler: controller.handleGetUser,
		});

		done();
	};
}
