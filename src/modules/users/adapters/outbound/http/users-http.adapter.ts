import type { UsersGateway } from "@/modules/users/application/ports/outbound/users.gateway";
import type { UsersBreaker } from "@/modules/users/infrastructure/breaker/users.breaker";

export function createUsersHttpAdapter(
	usersBreaker: UsersBreaker,
): UsersGateway {
	return {
		listUsers: () => usersBreaker.listUsers(),
		getUser: (id: number) => usersBreaker.getUser(id),
	};
}
