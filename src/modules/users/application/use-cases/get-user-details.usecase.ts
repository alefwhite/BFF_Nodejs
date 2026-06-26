import type { UserResponseDto } from "@/modules/users/application/dto/user-response.dto";
import { UserMapper } from "@/modules/users/application/mappers/user.mapper";
import type { UsersGateway } from "@/modules/users/application/ports/outbound/users.gateway";
import type { CacheGateway } from "@/shared/cache/cache.port";
import { NotFoundError } from "@/shared/errors/errors";
import { logger } from "@/shared/logger/logger";

export function createGetUserDetailsUseCase(
	usersGateway: UsersGateway,
	cacheGateway: CacheGateway,
) {
	return {
		async execute(id: number): Promise<UserResponseDto> {
			const cacheKey = `users:id:${id}`;

			const cached = await cacheGateway.get<UserResponseDto>(cacheKey);
			if (cached) {
				logger.info({ userId: id }, "Retrieved user details from cache");
				return cached;
			}

			logger.info({ userId: id }, "Fetching user details from microservice");
			try {
				const user = await usersGateway.getUser(id);
				const mapped = UserMapper.toDto(user);

				await cacheGateway.set(cacheKey, mapped, 60);
				return mapped;
			} catch (err: unknown) {
				const statusCode = (err as { statusCode?: number })?.statusCode;
				if (statusCode === 404) {
					throw new NotFoundError(`User with ID ${id} not found`);
				}
				throw err;
			}
		},
	};
}

export type GetUserDetailsUseCase = ReturnType<
	typeof createGetUserDetailsUseCase
>;
