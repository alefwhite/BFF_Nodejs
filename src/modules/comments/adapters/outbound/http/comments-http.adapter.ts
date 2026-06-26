import type { CommentsGateway } from "@/modules/comments/application/ports/outbound/comments.gateway";
import type { CommentsBreaker } from "@/modules/comments/infrastructure/breaker/comments.breaker";

export function createCommentsHttpAdapter(
	commentsBreaker: CommentsBreaker,
): CommentsGateway {
	return {
		listComments: () => commentsBreaker.listComments(),
		listCommentsByPostId: (postId: number) =>
			commentsBreaker.listCommentsByPostId(postId),
		getComment: (id: number) => commentsBreaker.getComment(id),
	};
}
