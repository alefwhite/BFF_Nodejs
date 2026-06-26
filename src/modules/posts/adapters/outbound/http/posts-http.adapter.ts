import type { PostsGateway } from "@/modules/posts/application/ports/outbound/posts.gateway";
import type { PostsBreaker } from "@/modules/posts/infrastructure/breaker/posts.breaker";

export function createPostsHttpAdapter(
	postsBreaker: PostsBreaker,
): PostsGateway {
	return {
		listPosts: () => postsBreaker.listPosts(),
		getPost: (id: number) => postsBreaker.getPost(id),
	};
}
