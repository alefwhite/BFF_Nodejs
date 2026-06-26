import { describe, expect, it, vi } from "vitest";
import type { CommentsGateway } from "@/modules/posts/application/ports/outbound/comments.gateway";
import type { PostsGateway } from "@/modules/posts/application/ports/outbound/posts.gateway";
import type { UsersGateway } from "@/modules/posts/application/ports/outbound/users.gateway";
import { createListPostsUseCase } from "@/modules/posts/application/use-cases/list-posts.usecase";
import type { CacheGateway } from "@/shared/cache/cache.port";

describe("ListPostsUseCase", () => {
	const mockCacheGateway: CacheGateway = {
		get: vi.fn().mockResolvedValue(null),
		set: vi.fn().mockResolvedValue(undefined),
		del: vi.fn().mockResolvedValue(undefined),
	};

	it("should successfully list posts with authors and comments", async () => {
		const mockPostsGateway: PostsGateway = {
			listPosts: vi
				.fn()
				.mockResolvedValue([
					{ id: 1, title: "Post 1", text: "Text 1", authorId: 10 },
				]),
			getPost: vi.fn(),
		};

		const mockUsersGateway: UsersGateway = {
			getUser: vi.fn(),
			listUsers: vi.fn().mockResolvedValue([
				{ id: 10, name: "Author 10" },
				{ id: 20, name: "Author 20" },
			]),
		};

		const mockCommentsGateway: CommentsGateway = {
			listCommentsByPostId: vi.fn(),
			listComments: vi
				.fn()
				.mockResolvedValue([
					{ id: 100, text: "Comment 100", userId: 20, postId: 1 },
				]),
		};

		const useCase = createListPostsUseCase(
			mockPostsGateway,
			mockUsersGateway,
			mockCommentsGateway,
			mockCacheGateway,
		);
		const result = await useCase.execute();

		expect(result).toEqual([
			{
				id: 1,
				title: "Post 1",
				text: "Text 1",
				author: { id: 10, name: "Author 10" },
				comments: [
					{
						id: 100,
						text: "Comment 100",
						author: { id: 20, name: "Author 20" },
					},
				],
			},
		]);
	});

	it("should return posts even if users or comments gateways fail (resilience)", async () => {
		const mockPostsGateway: PostsGateway = {
			listPosts: vi
				.fn()
				.mockResolvedValue([
					{ id: 1, title: "Post 1", text: "Text 1", authorId: 10 },
				]),
			getPost: vi.fn(),
		};

		const mockUsersGateway: UsersGateway = {
			getUser: vi.fn(),
			listUsers: vi.fn().mockRejectedValue(new Error("Users service down")),
		};

		const mockCommentsGateway: CommentsGateway = {
			listCommentsByPostId: vi.fn(),
			listComments: vi
				.fn()
				.mockRejectedValue(new Error("Comments service down")),
		};

		const useCase = createListPostsUseCase(
			mockPostsGateway,
			mockUsersGateway,
			mockCommentsGateway,
			mockCacheGateway,
		);
		const result = await useCase.execute();

		expect(result).toEqual([
			{
				id: 1,
				title: "Post 1",
				text: "Text 1",
				author: null,
				comments: [],
			},
		]);
	});
});
