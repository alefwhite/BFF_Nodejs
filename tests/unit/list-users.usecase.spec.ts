import { describe, expect, it, vi } from "vitest";
import type { UsersGateway } from "@/modules/users/application/ports/outbound/users.gateway";
import { createListUsersUseCase } from "@/modules/users/application/use-cases/list-users.usecase";
import type { CacheGateway } from "@/shared/cache/cache.port";

describe("ListUsersUseCase", () => {
	const mockCacheGateway: CacheGateway = {
		get: vi.fn().mockResolvedValue(null),
		set: vi.fn().mockResolvedValue(undefined),
		del: vi.fn().mockResolvedValue(undefined),
	};

	it("should successfully list users and map to DTO", async () => {
		const mockUsersGateway: UsersGateway = {
			listUsers: vi.fn().mockResolvedValue([
				{ id: 1, name: "User 1" },
				{ id: 2, name: "User 2" },
			]),
			getUser: vi.fn(),
		};

		const useCase = createListUsersUseCase(mockUsersGateway, mockCacheGateway);
		const result = await useCase.execute();

		expect(result).toEqual([
			{ id: 1, name: "User 1" },
			{ id: 2, name: "User 2" },
		]);
	});

	it("should return cached users if present in cache", async () => {
		const mockUsersGateway: UsersGateway = {
			listUsers: vi.fn(),
			getUser: vi.fn(),
		};

		const cacheWithData: CacheGateway = {
			get: vi.fn().mockResolvedValue([{ id: 3, name: "Cached User" }]),
			set: vi.fn(),
			del: vi.fn(),
		};

		const useCase = createListUsersUseCase(mockUsersGateway, cacheWithData);
		const result = await useCase.execute();

		expect(result).toEqual([{ id: 3, name: "Cached User" }]);
		expect(mockUsersGateway.listUsers).not.toHaveBeenCalled();
	});
});
