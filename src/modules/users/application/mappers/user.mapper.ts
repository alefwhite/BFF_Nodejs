import type { UserResponseDto } from "@/modules/users/application/dto/user-response.dto";
import type { User } from "@/modules/users/domain/entities/user.entity";
import { Email } from "@/modules/users/domain/value-objects/email.value-object";
import { maskEmail } from "@/shared/utils/mask";

export const UserMapper = {
	toDto(user: User): UserResponseDto {
		const emailVal = Email.create(user.email || "placeholder@example.com");
		return {
			id: user.id,
			name: user.name,
			email: maskEmail(emailVal.getValue()),
		};
	},

	toListDto(users: User[]): UserResponseDto[] {
		return users.map((user) => this.toDto(user));
	},
};
