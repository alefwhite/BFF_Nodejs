import type { UserInfo } from "@/modules/comments/application/ports/outbound/users.gateway";
import { createCircuitBreaker } from "@/shared/breaker/breaker.factory";
import type { HttpClient } from "@/shared/http/http-client";

export function createUsersBreaker(httpClient: HttpClient) {
	const listUsersBreaker = createCircuitBreaker(
		() => httpClient.get<UserInfo[]>("/users"),
		"UsersService.listUsers",
	);

	const getUserBreaker = createCircuitBreaker(
		(id: number) => httpClient.get<UserInfo>(`/users/${id}`),
		"UsersService.getUser",
	);

	return {
		listUsers: () => listUsersBreaker.fire(),
		getUser: (id: number) => getUserBreaker.fire(id),
	};
}

export type UsersBreaker = ReturnType<typeof createUsersBreaker>;
