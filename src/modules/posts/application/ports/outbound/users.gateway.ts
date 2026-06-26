import type { User } from "@/modules/posts/domain/entities/post.entity";

export interface UsersGateway {
	getUser(id: number): Promise<User>;
	listUsers(): Promise<User[]>;
}
