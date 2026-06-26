import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import type { PostsController } from "@/modules/posts/adapters/inbound/http/controllers/posts.controller";
import {
	getPostParamsSchema,
	listPostsResponseSchema,
	postResponseSchema,
} from "@/modules/posts/adapters/inbound/http/schemas/posts.schemas";

export function createPostsRoutes(controller: PostsController) {
	return (
		fastify: FastifyInstance,
		_opts: unknown,
		done: (err?: Error) => void,
	) => {
		const app = fastify.withTypeProvider<ZodTypeProvider>();

		app.get("/posts", {
			schema: {
				description: "List all posts with populated author and comments",
				tags: ["Posts"],
				response: {
					200: listPostsResponseSchema,
				},
			},
			handler: controller.handleListPosts,
		});

		app.get("/posts/:id", {
			schema: {
				description:
					"Get post details by ID with populated author and comments",
				tags: ["Posts"],
				params: getPostParamsSchema,
				response: {
					200: postResponseSchema,
				},
			},
			handler: controller.handleGetPost,
		});

		done();
	};
}
