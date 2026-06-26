import type { UsersGateway } from "@/modules/comments/application/ports/outbound/users.gateway";
import type { UsersBreaker } from "@/modules/comments/infrastructure/breaker/users.breaker";

export function createUsersHttpAdapter(
	usersBreaker: UsersBreaker,
): UsersGateway {
	return {
		getUser: (id: number) => usersBreaker.getUser(id),
		listUsers: () => usersBreaker.listUsers(),
	};
}
