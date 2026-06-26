import type { User } from "@/modules/posts/domain/entities/post.entity";
import { createCircuitBreaker } from "@/shared/breaker/breaker.factory";
import type { HttpClient } from "@/shared/http/http-client";

export function createUsersBreaker(httpClient: HttpClient) {
	const getUserBreaker = createCircuitBreaker(
		(id: number) => httpClient.get<User>(`/users/${id}`),
		"UsersService.getUser",
	);

	const listUsersBreaker = createCircuitBreaker(
		() => httpClient.get<User[]>("/users"),
		"UsersService.listUsers",
	);

	return {
		getUser: (id: number) => getUserBreaker.fire(id),
		listUsers: () => listUsersBreaker.fire(),
	};
}

export type UsersBreaker = ReturnType<typeof createUsersBreaker>;
