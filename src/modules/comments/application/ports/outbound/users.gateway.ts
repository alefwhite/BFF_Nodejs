export interface UserInfo {
	id: number;
	name: string;
}

export interface UsersGateway {
	getUser(id: number): Promise<UserInfo>;
	listUsers(): Promise<UserInfo[]>;
}
