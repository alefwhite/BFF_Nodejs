import type { ZodType } from "zod";
import { ValidationError } from "@/shared/errors/errors";
import type { SchemaValidator } from "./validation.port";

export function createZodValidator<T>(
	schema: ZodType<T>,
): SchemaValidator<T> {
	return {
		validate(data: unknown): T {
			const result = schema.safeParse(data);
			if (!result.success) {
				throw new ValidationError("Validation failed", result.error.issues);
			}
			return result.data;
		},
	};
}
