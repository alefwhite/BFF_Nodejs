import "dotenv/config";

import Fastify from "fastify";
import {
	serializerCompiler,
	validatorCompiler,
	type ZodTypeProvider,
} from "fastify-type-provider-zod";
import z from "zod";
import { registerHooks } from "@/bootstrap/register-hooks";
import { registerMiddlewares } from "@/bootstrap/register-middlewares";
import { registerModules } from "@/bootstrap/register-modules";
import { registerPlugins } from "@/bootstrap/register-plugins";

export const app = Fastify({
	logger: false, // Using custom pino logger instead of default
});

app.setValidatorCompiler(validatorCompiler);
app.setSerializerCompiler(serializerCompiler);

// Register bootstrap plugins, hooks, middlewares, and business modules
await registerPlugins(app);
registerHooks(app);
registerMiddlewares(app);
registerModules(app);

app.withTypeProvider<ZodTypeProvider>().route({
	method: "GET",
	url: "/swagger.json",
	schema: {
		hide: true,
	},
	handler: async () => {
		return app.swagger();
	},
});

app.withTypeProvider<ZodTypeProvider>().route({
	method: "GET",
	url: "/",
	schema: {
		description: "Health Check",
		tags: ["Health Check"],
		response: {
			200: z.object({
				message: z.string(),
			}),
		},
	},
	handler: () => {
		return {
			message: "BFF is running!",
		};
	},
});
