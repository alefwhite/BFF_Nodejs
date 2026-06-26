import { describe, expect, it, vi } from "vitest";
import type { CommentsGateway } from "@/modules/posts/application/ports/outbound/comments.gateway";
import type { PostsGateway } from "@/modules/posts/application/ports/outbound/posts.gateway";
import type { UsersGateway } from "@/modules/posts/application/ports/outbound/users.gateway";
import { createGetPostDetailsUseCase } from "@/modules/posts/application/use-cases/get-post-details.usecase";
import type { CacheGateway } from "@/shared/cache/cache.port";
import { NotFoundError } from "@/shared/errors/errors";

describe("GetPostDetailsUseCase", () => {
	const mockCacheGateway: CacheGateway = {
		get: vi.fn().mockResolvedValue(null),
		set: vi.fn().mockResolvedValue(undefined),
		del: vi.fn().mockResolvedValue(undefined),
	};

	it("should successfully retrieve post details with author and comments", async () => {
		const mockPostsGateway: PostsGateway = {
			listPosts: vi.fn(),
			getPost: vi.fn().mockResolvedValue({
				id: 1,
				title: "Post 1",
				text: "Text 1",
				authorId: 10,
			}),
		};

		const mockUsersGateway: UsersGateway = {
			getUser: vi.fn(),
			listUsers: vi.fn().mockResolvedValue([
				{ id: 10, name: "Author 10" },
				{ id: 20, name: "Author 20" },
			]),
		};

		const mockCommentsGateway: CommentsGateway = {
			listCommentsByPostId: vi
				.fn()
				.mockResolvedValue([
					{ id: 100, text: "Comment 100", userId: 20, postId: 1 },
				]),
			listComments: vi.fn(),
		};

		const useCase = createGetPostDetailsUseCase(
			mockPostsGateway,
			mockUsersGateway,
			mockCommentsGateway,
			mockCacheGateway,
		);
		const result = await useCase.execute(1);

		expect(result).toEqual({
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
		});
	});

	it("should throw NotFoundError if post gateway throws a not found message", async () => {
		const mockPostsGateway: PostsGateway = {
			listPosts: vi.fn(),
			getPost: vi
				.fn()
				.mockRejectedValue(
					new Error("Request failed with status 404 not found"),
				),
		};

		const mockUsersGateway: UsersGateway = {
			getUser: vi.fn(),
			listUsers: vi.fn(),
		};

		const mockCommentsGateway: CommentsGateway = {
			listCommentsByPostId: vi.fn(),
			listComments: vi.fn(),
		};

		const useCase = createGetPostDetailsUseCase(
			mockPostsGateway,
			mockUsersGateway,
			mockCommentsGateway,
			mockCacheGateway,
		);

		await expect(useCase.execute(99)).rejects.toThrow(NotFoundError);
	});
});
