import type { Comment } from "@/modules/posts/domain/entities/post.entity";
import { createCircuitBreaker } from "@/shared/breaker/breaker.factory";
import type { HttpClient } from "@/shared/http/http-client";

export function createCommentsBreaker(httpClient: HttpClient) {
	const listCommentsByPostIdBreaker = createCircuitBreaker(
		(postId: number) =>
			httpClient.get<Comment[]>(`/comments`, { query: { postId } }),
		"CommentsService.listCommentsByPostId",
	);

	const listCommentsBreaker = createCircuitBreaker(
		() => httpClient.get<Comment[]>("/comments"),
		"CommentsService.listComments",
	);

	return {
		listCommentsByPostId: (postId: number) =>
			listCommentsByPostIdBreaker.fire(postId),
		listComments: () => listCommentsBreaker.fire(),
	};
}

export type CommentsBreaker = ReturnType<typeof createCommentsBreaker>;
