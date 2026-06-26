import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import type { CommentsController } from "@/modules/comments/adapters/inbound/http/controllers/comments.controller";
import {
	commentResponseSchema,
	getCommentParamsSchema,
	listCommentsQuerySchema,
	listCommentsResponseSchema,
} from "@/modules/comments/adapters/inbound/http/schemas/comments.schemas";

export function createCommentsRoutes(controller: CommentsController) {
	return (
		fastify: FastifyInstance,
		_opts: unknown,
		done: (err?: Error) => void,
	) => {
		const app = fastify.withTypeProvider<ZodTypeProvider>();

		app.get("/comments", {
			schema: {
				description: "List all comments or filtered by postId",
				tags: ["Comments"],
				querystring: listCommentsQuerySchema,
				response: {
					200: listCommentsResponseSchema,
				},
			},
			handler: controller.handleListComments,
		});

		app.get("/comments/:id", {
			schema: {
				description: "Get comment details by ID",
				tags: ["Comments"],
				params: getCommentParamsSchema,
				response: {
					200: commentResponseSchema,
				},
			},
			handler: controller.handleGetComment,
		});

		done();
	};
}
