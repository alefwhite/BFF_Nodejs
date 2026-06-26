import { describe, expect, it, vi } from "vitest";
import type { CommentsGateway } from "@/modules/comments/application/ports/outbound/comments.gateway";
import type { UsersGateway } from "@/modules/comments/application/ports/outbound/users.gateway";
import { createGetCommentDetailsUseCase } from "@/modules/comments/application/use-cases/get-comment-details.usecase";
import type { CacheGateway } from "@/shared/cache/cache.port";
import { NotFoundError } from "@/shared/errors/errors";

describe("GetCommentDetailsUseCase", () => {
	const mockCacheGateway: CacheGateway = {
		get: vi.fn().mockResolvedValue(null),
		set: vi.fn().mockResolvedValue(undefined),
		del: vi.fn().mockResolvedValue(undefined),
	};

	it("should successfully retrieve comment details and populate author", async () => {
		const mockCommentsGateway: CommentsGateway = {
			listComments: vi.fn(),
			listCommentsByPostId: vi.fn(),
			getComment: vi.fn().mockResolvedValue({
				id: 1,
				text: "Comment 1",
				userId: 10,
				postId: 100,
			}),
		};

		const mockUsersGateway: UsersGateway = {
			listUsers: vi.fn(),
			getUser: vi.fn().mockResolvedValue({ id: 10, name: "User 10" }),
		};

		const useCase = createGetCommentDetailsUseCase(
			mockCommentsGateway,
			mockUsersGateway,
			mockCacheGateway,
		);
		const result = await useCase.execute(1);

		expect(result).toEqual({
			id: 1,
			text: "Comment 1",
			postId: 100,
			author: { id: 10, name: "User 10" },
		});
	});

	it("should throw NotFoundError if comment is not found", async () => {
		const mockCommentsGateway: CommentsGateway = {
			listComments: vi.fn(),
			listCommentsByPostId: vi.fn(),
			getComment: vi
				.fn()
				.mockRejectedValue({ statusCode: 404, message: "Not Found" }),
		};

		const mockUsersGateway: UsersGateway = {
			listUsers: vi.fn(),
			getUser: vi.fn(),
		};

		const useCase = createGetCommentDetailsUseCase(
			mockCommentsGateway,
			mockUsersGateway,
			mockCacheGateway,
		);

		await expect(useCase.execute(99)).rejects.toThrow(NotFoundError);
	});
});
