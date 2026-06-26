import { z } from "zod";

export const getPostParamsSchema = z.object({
	id: z.coerce.number({
		error: "ID must be a number",
	}),
});

const userSchema = z.object({
	id: z.number(),
	name: z.string(),
});

const commentSchema = z.object({
	id: z.number(),
	text: z.string(),
	author: userSchema.nullable(),
});

export const postResponseSchema = z.object({
	id: z.number(),
	title: z.string(),
	text: z.string(),
	author: userSchema.nullable(),
	comments: z.array(commentSchema),
});

export const listPostsResponseSchema = z.array(postResponseSchema);
