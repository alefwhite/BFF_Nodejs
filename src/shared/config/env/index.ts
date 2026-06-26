import path from "node:path";
import dotenv from "dotenv";

dotenv.config();
dotenv.config({ path: path.join(process.cwd(), "src", ".env") });

import { z } from "zod";

const envSchema = z.object({
	NODE_ENV: z
		.enum(["development", "test", "production"])
		.default("development"),
	PORT: z.coerce.number().default(8080),
	POSTS_API_URL: z.url().default("http://localhost:3001"),
	COMMENTS_API_URL: z.url().default("http://localhost:3002"),
	USERS_API_URL: z.url().default("http://localhost:3003"),
	REDIS_URL: z.url().default("redis://localhost:6379"),
	LOG_LEVEL: z.string().default("info"),
});

const _env = envSchema.safeParse(process.env);

if (!_env.success) {
	console.error("❌ Invalid environment variables", _env.error.format());

	throw new Error("Invalid environment variables.");
}

export const env = _env.data;
