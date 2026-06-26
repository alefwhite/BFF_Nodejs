import type { UserResponseDto } from "@/modules/users/application/dto/user-response.dto";
import { UserMapper } from "@/modules/users/application/mappers/user.mapper";
import type { UsersGateway } from "@/modules/users/application/ports/outbound/users.gateway";
import type { CacheGateway } from "@/shared/cache/cache.port";
import { logger } from "@/shared/logger/logger";

export function createListUsersUseCase(
	usersGateway: UsersGateway,
	cacheGateway: CacheGateway,
) {
	return {
		async execute(): Promise<UserResponseDto[]> {
			const cacheKey = "users:all";

			const cached = await cacheGateway.get<UserResponseDto[]>(cacheKey);
			if (cached) {
				logger.info("Retrieved users list from cache");
				return cached;
			}

			logger.info("Fetching users list from microservice");
			const users = await usersGateway.listUsers();
			const mapped = UserMapper.toListDto(users);

			await cacheGateway.set(cacheKey, mapped, 60);
			return mapped;
		},
	};
}

export type ListUsersUseCase = ReturnType<typeof createListUsersUseCase>;
