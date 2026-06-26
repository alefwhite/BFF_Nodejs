import fastifySwagger from "@fastify/swagger";
import type { FastifyInstance } from "fastify";
import { jsonSchemaTransform } from "fastify-type-provider-zod";

export async function registerSwaggerPlugin(fastify: FastifyInstance) {
	await fastify.register(fastifySwagger, {
		openapi: {
			info: {
				title: "BFF API",
				description: "API para o BFF",
				version: "1.0.0",
			},
			servers: [
				{
					description: "Localhost",
					url: "http://localhost:8080",
				},
			],
		},
		transform: jsonSchemaTransform,
	});
}
