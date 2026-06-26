import type { User } from "@/modules/users/domain/entities/user.entity";

export interface UsersGateway {
	listUsers(): Promise<User[]>;
	getUser(id: number): Promise<User>;
}
