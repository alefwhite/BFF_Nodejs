import type { UserResponseDto } from "@/modules/users/application/dto/user-response.dto";
import type { User } from "@/modules/users/domain/entities/user.entity";

export const UserMapper = {
	toDto(user: User): UserResponseDto {
		return {
			id: user.id,
			name: user.name,
		};
	},

	toListDto(users: User[]): UserResponseDto[] {
		return users.map((user) => this.toDto(user));
	},
};
