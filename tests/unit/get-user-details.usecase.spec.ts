import { describe, expect, it, vi } from "vitest";
import type { UsersGateway } from "@/modules/users/application/ports/outbound/users.gateway";
import { createGetUserDetailsUseCase } from "@/modules/users/application/use-cases/get-user-details.usecase";
import type { CacheGateway } from "@/shared/cache/cache.port";
import { NotFoundError } from "@/shared/errors/errors";

describe("GetUserDetailsUseCase", () => {
	const mockCacheGateway: CacheGateway = {
		get: vi.fn().mockResolvedValue(null),
		set: vi.fn().mockResolvedValue(undefined),
		del: vi.fn().mockResolvedValue(undefined),
	};

	it("should successfully retrieve user details and map to DTO", async () => {
		const mockUsersGateway: UsersGateway = {
			listUsers: vi.fn(),
			getUser: vi.fn().mockResolvedValue({
				id: 1,
				name: "User 1",
				email: "user1@example.com",
			}),
		};

		const useCase = createGetUserDetailsUseCase(
			mockUsersGateway,
			mockCacheGateway,
		);
		const result = await useCase.execute(1);

		expect(result).toEqual({
			id: 1,
			name: "User 1",
			email: "u***1@example.com",
		});
	});

	it("should return cached user if present in cache", async () => {
		const mockUsersGateway: UsersGateway = {
			listUsers: vi.fn(),
			getUser: vi.fn(),
		};

		const cacheWithData: CacheGateway = {
			get: vi.fn().mockResolvedValue({
				id: 1,
				name: "Cached User",
				email: "c***r@example.com",
			}),
			set: vi.fn(),
			del: vi.fn(),
		};

		const useCase = createGetUserDetailsUseCase(
			mockUsersGateway,
			cacheWithData,
		);
		const result = await useCase.execute(1);

		expect(result).toEqual({
			id: 1,
			name: "Cached User",
			email: "c***r@example.com",
		});
		expect(mockUsersGateway.getUser).not.toHaveBeenCalled();
	});

	it("should throw NotFoundError if user gateway returns 404 error", async () => {
		const mockUsersGateway: UsersGateway = {
			listUsers: vi.fn(),
			getUser: vi
				.fn()
				.mockRejectedValue({ statusCode: 404, message: "Not Found" }),
		};

		const useCase = createGetUserDetailsUseCase(
			mockUsersGateway,
			mockCacheGateway,
		);
		await expect(useCase.execute(99)).rejects.toThrow(NotFoundError);
	});
});
