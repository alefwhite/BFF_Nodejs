import type { UserResponseDto } from "@/modules/users/application/dto/user-response.dto";
import { UserMapper } from "@/modules/users/application/mappers/user.mapper";
import type { UsersGateway } from "@/modules/users/application/ports/outbound/users.gateway";
import type { CacheGateway } from "@/shared/cache/cache.port";
import { CACHE_KEYS, CACHE_TTL } from "@/shared/constants/cache.constants";
import { logger } from "@/shared/logger/logger";
import type { PaginatedResult } from "@/shared/types";

export function createListUsersUseCase(
	usersGateway: UsersGateway,
	cacheGateway: CacheGateway,
) {
	return {
		async execute(): Promise<PaginatedResult<UserResponseDto>> {
			const cacheKey = CACHE_KEYS.USERS_LIST;

			const cached =
				await cacheGateway.get<PaginatedResult<UserResponseDto>>(cacheKey);
			if (cached) {
				logger.info("Retrieved users list from cache");
				return cached;
			}

			logger.info("Fetching users list from microservice");
			const users = await usersGateway.listUsers();
			const mapped = UserMapper.toListDto(users);

			const result: PaginatedResult<UserResponseDto> = {
				data: mapped,
				total: mapped.length,
			};

			await cacheGateway.set(cacheKey, result, CACHE_TTL.DEFAULT);
			return result;
		},
	};
}

export type ListUsersUseCase = ReturnType<typeof createListUsersUseCase>;
