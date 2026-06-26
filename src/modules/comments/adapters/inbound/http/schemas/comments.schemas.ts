import { z } from "zod";

export const getCommentParamsSchema = z.object({
	id: z.coerce.number({
		error: "ID must be a number",
	}),
});

export const listCommentsQuerySchema = z.object({
	postId: z.coerce.number().optional(),
});

export const commentUserSchema = z.object({
	id: z.number(),
	name: z.string(),
});

export const commentResponseSchema = z.object({
	id: z.number(),
	text: z.string(),
	postId: z.number(),
	author: commentUserSchema.nullable(),
});

export const listCommentsResponseSchema = z.array(commentResponseSchema);
