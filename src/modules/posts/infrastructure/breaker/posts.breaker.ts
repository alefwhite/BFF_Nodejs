import type { Post } from "@/modules/posts/domain/entities/post.entity";
import { createCircuitBreaker } from "@/shared/breaker/breaker.factory";
import type { HttpClient } from "@/shared/http/http-client";

export function createPostsBreaker(httpClient: HttpClient) {
	const listPostsBreaker = createCircuitBreaker(
		() => httpClient.get<Post[]>("/posts"),
		"PostsService.listPosts",
	);

	const getPostBreaker = createCircuitBreaker(
		(id: number) => httpClient.get<Post>(`/posts/${id}`),
		"PostsService.getPost",
	);

	return {
		listPosts: () => listPostsBreaker.fire(),
		getPost: (id: number) => getPostBreaker.fire(id),
	};
}

export type PostsBreaker = ReturnType<typeof createPostsBreaker>;
