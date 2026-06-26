import type { FastifyInstance } from "fastify";
import { correlationIdHook } from "@/shared/hooks/correlation-id.hook";

export function registerHooks(fastify: FastifyInstance) {
	fastify.addHook("onRequest", correlationIdHook);
}
