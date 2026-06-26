import { logger } from "@/shared/logger/logger";
import { app } from "./app";
import { env } from "./shared/config/env";

app
	.listen({
		port: env.PORT,
		host: "0.0.0.0", // listen on all interfaces for Docker compatibility
	})
	.then(() => {
		logger.info(`Server running on port ${env.PORT} in ${env.NODE_ENV} mode`);
	})
	.catch((err) => {
		logger.error({ err }, "Error starting server");
		process.exit(1);
	});
