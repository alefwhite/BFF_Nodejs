import type { FastifyReply, FastifyRequest } from "fastify";
import type { GetUserDetailsUseCase } from "@/modules/users/application/use-cases/get-user-details.usecase";
import type { ListUsersUseCase } from "@/modules/users/application/use-cases/list-users.usecase";

export function createUsersController(
	listUsersUseCase: ListUsersUseCase,
	getUserDetailsUseCase: GetUserDetailsUseCase,
) {
	return {
		async handleListUsers(_request: FastifyRequest, reply: FastifyReply) {
			const users = await listUsersUseCase.execute();
			return reply.status(200).send(users);
		},

		async handleGetUser(
			request: FastifyRequest<{ Params: { id: number } }>,
			reply: FastifyReply,
		) {
			const { id } = request.params;
			const user = await getUserDetailsUseCase.execute(id);
			return reply.status(200).send(user);
		},
	};
}

export type UsersController = ReturnType<typeof createUsersController>;
