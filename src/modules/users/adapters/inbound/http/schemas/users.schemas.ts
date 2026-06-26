import { z } from "zod";

export const getUserParamsSchema = z.object({
	id: z.coerce.number({
		error: "ID must be a number",
	}),
});

export const userResponseSchema = z.object({
	id: z.number(),
	name: z.string(),
	email: z.string(),
});

export const listUsersResponseSchema = z.object({
	data: z.array(userResponseSchema),
	total: z.number(),
});
