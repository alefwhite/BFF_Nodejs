import type { CommentsGateway } from "@/modules/posts/application/ports/outbound/comments.gateway";
import type { CommentsBreaker } from "@/modules/posts/infrastructure/breaker/comments.breaker";

export function createCommentsHttpAdapter(
	commentsBreaker: CommentsBreaker,
): CommentsGateway {
	return {
		listCommentsByPostId: (postId: number) =>
			commentsBreaker.listCommentsByPostId(postId),
		listComments: () => commentsBreaker.listComments(),
	};
}
