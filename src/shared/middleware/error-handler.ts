import type { FastifyReply, FastifyRequest } from "fastify";
import { hasZodFastifySchemaValidationErrors } from "fastify-type-provider-zod";
import { AppError } from "@/shared/errors/errors";
import { logger } from "@/shared/logger/logger";

export function errorHandler(
	error: Error,
	request: FastifyRequest,
	reply: FastifyReply,
) {
	logger.error(
		{ err: error, url: request.url, method: request.method },
		"Global error handler caught exception",
	);

	// Custom Domain/Infrastructure errors
	if (error instanceof AppError) {
		return reply.status(error.statusCode).send({
			error: error.name,
			code: error.code,
			message: error.message,
		});
	}

	// Fastify / Zod validation errors
	if (hasZodFastifySchemaValidationErrors(error)) {
		return reply.status(400).send({
			error: "ValidationError",
			code: "VALIDATION_ERROR",
			message: "Validation failed for request inputs",
			details: error.validation,
		});
	}

	// Generic internal server errors
	return reply.status(500).send({
		error: "InternalServerError",
		code: "INTERNAL_SERVER_ERROR",
		message: "An unexpected error occurred in the BFF server",
	});
}
