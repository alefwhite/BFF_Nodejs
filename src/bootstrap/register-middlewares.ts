import type { FastifyInstance } from "fastify";
import { errorHandler } from "@/shared/middleware/error-handler";

export function registerMiddlewares(fastify: FastifyInstance) {
	// Register global error handler middleware
	fastify.setErrorHandler(errorHandler);
}
