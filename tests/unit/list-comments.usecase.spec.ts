import { describe, expect, it, vi } from "vitest";
import type { CommentsGateway } from "@/modules/comments/application/ports/outbound/comments.gateway";
import type { UsersGateway } from "@/modules/comments/application/ports/outbound/users.gateway";
import { createListCommentsUseCase } from "@/modules/comments/application/use-cases/list-comments.usecase";
import type { CacheGateway } from "@/shared/cache/cache.port";

describe("ListCommentsUseCase", () => {
	const mockCacheGateway: CacheGateway = {
		get: vi.fn().mockResolvedValue(null),
		set: vi.fn().mockResolvedValue(undefined),
		del: vi.fn().mockResolvedValue(undefined),
	};

	it("should successfully list comments with populated author details", async () => {
		const mockCommentsGateway: CommentsGateway = {
			listComments: vi
				.fn()
				.mockResolvedValue([
					{ id: 1, text: "Comment 1", userId: 10, postId: 100 },
				]),
			listCommentsByPostId: vi.fn(),
			getComment: vi.fn(),
		};

		const mockUsersGateway: UsersGateway = {
			listUsers: vi.fn().mockResolvedValue([{ id: 10, name: "User 10" }]),
			getUser: vi.fn(),
		};

		const useCase = createListCommentsUseCase(
			mockCommentsGateway,
			mockUsersGateway,
			mockCacheGateway,
		);
		const result = await useCase.execute();

		expect(result).toEqual([
			{
				id: 1,
				text: "Comment 1",
				postId: 100,
				author: { id: 10, name: "User 10" },
			},
		]);
	});

	it("should filter comments by postId when provided", async () => {
		const mockCommentsGateway: CommentsGateway = {
			listComments: vi.fn(),
			listCommentsByPostId: vi
				.fn()
				.mockResolvedValue([
					{ id: 2, text: "Comment 2", userId: 20, postId: 200 },
				]),
			getComment: vi.fn(),
		};

		const mockUsersGateway: UsersGateway = {
			listUsers: vi.fn().mockResolvedValue([{ id: 20, name: "User 20" }]),
			getUser: vi.fn(),
		};

		const useCase = createListCommentsUseCase(
			mockCommentsGateway,
			mockUsersGateway,
			mockCacheGateway,
		);
		const result = await useCase.execute(200);

		expect(result).toEqual([
			{
				id: 2,
				text: "Comment 2",
				postId: 200,
				author: { id: 20, name: "User 20" },
			},
		]);
		expect(mockCommentsGateway.listCommentsByPostId).toHaveBeenCalledWith(200);
	});
});
