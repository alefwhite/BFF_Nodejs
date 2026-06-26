import { randomUUID } from "node:crypto";
import type { FastifyReply, FastifyRequest } from "fastify";

export function correlationIdHook(
	request: FastifyRequest,
	reply: FastifyReply,
	done: () => void,
) {
	const correlationId =
		(request.headers["x-correlation-id"] as string) || randomUUID();
	request.headers["x-correlation-id"] = correlationId;

	// Expose correlation ID in response headers for debugging
	reply.header("x-correlation-id", correlationId);
	done();
}
