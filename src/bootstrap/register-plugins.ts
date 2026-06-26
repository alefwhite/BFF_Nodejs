import type { FastifyInstance } from "fastify";
import { registerCorsPlugin } from "@/shared/plugins/cors";
import { registerHelmetPlugin } from "@/shared/plugins/helmet";
import { registerSwaggerPlugin } from "@/shared/plugins/swagger";

export async function registerPlugins(fastify: FastifyInstance) {
	await registerSwaggerPlugin(fastify);
	await registerCorsPlugin(fastify);
	await registerHelmetPlugin(fastify);
}
