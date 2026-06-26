import type { User } from "@/modules/users/domain/entities/user.entity";
import { createCircuitBreaker } from "@/shared/breaker/breaker.factory";
import type { HttpClient } from "@/shared/http/http-client";

export function createUsersBreaker(httpClient: HttpClient) {
	const listUsersBreaker = createCircuitBreaker(
		() => httpClient.get<User[]>("/users"),
		"UsersService.listUsers",
	);

	const getUserBreaker = createCircuitBreaker(
		(id: number) => httpClient.get<User>(`/users/${id}`),
		"UsersService.getUser",
	);

	return {
		listUsers: () => listUsersBreaker.fire(),
		getUser: (id: number) => getUserBreaker.fire(id),
	};
}

export type UsersBreaker = ReturnType<typeof createUsersBreaker>;
