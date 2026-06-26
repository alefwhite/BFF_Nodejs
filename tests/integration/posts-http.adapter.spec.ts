import { describe, expect, it, vi } from "vitest";
import { createPostsHttpAdapter } from "@/modules/posts/adapters/outbound/http/posts-http.adapter";
import { createPostsBreaker } from "@/modules/posts/infrastructure/breaker/posts.breaker";
import type { HttpClient } from "@/shared/http/http-client";

describe("PostsHttpAdapter Integration", () => {
	it("should successfully list posts via circuit breaker and http client", async () => {
		const mockHttpClient = {
			get: vi
				.fn()
				.mockResolvedValue([
					{ id: 1, title: "Post 1", text: "Text 1", authorId: 10 },
				]),
			post: vi.fn(),
			put: vi.fn(),
			delete: vi.fn(),
			close: vi.fn(),
		} as unknown as HttpClient;

		const postsBreaker = createPostsBreaker(mockHttpClient);
		const adapter = createPostsHttpAdapter(postsBreaker);

		const result = await adapter.listPosts();

		expect(mockHttpClient.get).toHaveBeenCalledWith("/posts");
		expect(result).toEqual([
			{ id: 1, title: "Post 1", text: "Text 1", authorId: 10 },
		]);
	});
});
