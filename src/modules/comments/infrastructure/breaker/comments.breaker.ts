import type { Comment } from "@/modules/comments/domain/entities/comment.entity";
import { createCircuitBreaker } from "@/shared/breaker/breaker.factory";
import type { HttpClient } from "@/shared/http/http-client";

export function createCommentsBreaker(httpClient: HttpClient) {
	const listCommentsBreaker = createCircuitBreaker(
		() => httpClient.get<Comment[]>("/comments"),
		"CommentsService.listComments",
	);

	const listCommentsByPostIdBreaker = createCircuitBreaker(
		(postId: number) =>
			httpClient.get<Comment[]>("/comments", { query: { postId } }),
		"CommentsService.listCommentsByPostId",
	);

	const getCommentBreaker = createCircuitBreaker(
		(id: number) => httpClient.get<Comment>(`/comments/${id}`),
		"CommentsService.getComment",
	);

	return {
		listComments: () => listCommentsBreaker.fire(),
		listCommentsByPostId: (postId: number) =>
			listCommentsByPostIdBreaker.fire(postId),
		getComment: (id: number) => getCommentBreaker.fire(id),
	};
}

export type CommentsBreaker = ReturnType<typeof createCommentsBreaker>;
