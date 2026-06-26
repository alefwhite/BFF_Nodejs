import type { FastifyReply, FastifyRequest } from "fastify";
import type { GetPostDetailsUseCase } from "@/modules/posts/application/use-cases/get-post-details.usecase";
import type { ListPostsUseCase } from "@/modules/posts/application/use-cases/list-posts.usecase";

export function createPostsController(
	listPostsUseCase: ListPostsUseCase,
	getPostDetailsUseCase: GetPostDetailsUseCase,
) {
	return {
		async handleListPosts(_request: FastifyRequest, reply: FastifyReply) {
			const posts = await listPostsUseCase.execute();
			return reply.status(200).send(posts);
		},

		async handleGetPost(
			request: FastifyRequest<{ Params: { id: number } }>,
			reply: FastifyReply,
		) {
			const { id } = request.params;
			const post = await getPostDetailsUseCase.execute(id);
			return reply.status(200).send(post);
		},
	};
}

export type PostsController = ReturnType<typeof createPostsController>;
