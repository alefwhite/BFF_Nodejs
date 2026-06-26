import fastifyCors from "@fastify/cors";
import type { FastifyInstance } from "fastify";

export async function registerCorsPlugin(fastify: FastifyInstance) {
	await fastify.register(fastifyCors, {
		origin: ["http://localhost:3000"],
		credentials: true,
	});
}
