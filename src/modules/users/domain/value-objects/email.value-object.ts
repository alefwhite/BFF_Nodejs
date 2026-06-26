import { InvalidEmailException } from "../exceptions/invalid-email.exception";

export class Email {
	private readonly value: string;

	private constructor(value: string) {
		this.value = value;
	}

	public static create(value: string): Email {
		// Simple didactic validation logic
		if (!value?.includes("@") || value.length < 5) {
			throw new InvalidEmailException(value);
		}
		return new Email(value.toLowerCase().trim());
	}

	public getValue(): string {
		return this.value;
	}

	public equals(other: Email): boolean {
		return this.value === other.getValue();
	}
}
