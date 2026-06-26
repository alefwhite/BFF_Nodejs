import { z } from "zod";
import { createZodValidator } from "@/shared/validation/zod-validator.adapter";
import { InvalidEmailException } from "../exceptions/invalid-email.exception";

const emailSchema = z.string().email();
const emailValidator = createZodValidator(emailSchema);

export class Email {
	private readonly value: string;

	private constructor(value: string) {
		this.value = value;
	}

	public static create(value: string): Email {
		try {
			const cleaned = value?.trim().toLowerCase();
			const validated = emailValidator.validate(cleaned);
			return new Email(validated);
		} catch (_error) {
			throw new InvalidEmailException(value);
		}
	}

	public getValue(): string {
		return this.value;
	}

	public equals(other: Email): boolean {
		return this.value === other.getValue();
	}
}
