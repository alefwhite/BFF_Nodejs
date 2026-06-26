import type { FastifyReply, FastifyRequest } from "fastify";
import type { GetCommentDetailsUseCase } from "@/modules/comments/application/use-cases/get-comment-details.usecase";
import type { ListCommentsUseCase } from "@/modules/comments/application/use-cases/list-comments.usecase";

export function createCommentsController(
	listCommentsUseCase: ListCommentsUseCase,
	getCommentDetailsUseCase: GetCommentDetailsUseCase,
) {
	return {
		async handleListComments(
			request: FastifyRequest<{ Querystring: { postId?: number } }>,
			reply: FastifyReply,
		) {
			const { postId } = request.query;
			const comments = await listCommentsUseCase.execute(postId);
			return reply.status(200).send(comments);
		},

		async handleGetComment(
			request: FastifyRequest<{ Params: { id: number } }>,
			reply: FastifyReply,
		) {
			const { id } = request.params;
			const comment = await getCommentDetailsUseCase.execute(id);
			return reply.status(200).send(comment);
		},
	};
}

export type CommentsController = ReturnType<typeof createCommentsController>;
