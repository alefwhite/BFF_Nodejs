import pino from "pino";
import { env } from "@/shared/config/env";

const isDevelopment = env.NODE_ENV !== "production";

export const logger = pino({
	level: env.LOG_LEVEL,
	transport: isDevelopment
		? {
				target: "pino-pretty",
				options: {
					colorize: true,
					translateTime: "HH:MM:ss Z",
					ignore: "pid,hostname",
				},
			}
		: undefined,
	serializers: {
		req: pino.stdSerializers.req,
		res: pino.stdSerializers.res,
		err: pino.stdSerializers.err,
	},
});
