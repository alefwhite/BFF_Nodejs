import type { PostResponseDto } from "@/modules/posts/application/dto/post-response.dto";
import { PostMapper } from "@/modules/posts/application/mappers/post.mapper";
import type { CommentsGateway } from "@/modules/posts/application/ports/outbound/comments.gateway";
import type { PostsGateway } from "@/modules/posts/application/ports/outbound/posts.gateway";
import type { UsersGateway } from "@/modules/posts/application/ports/outbound/users.gateway";
import type { Post } from "@/modules/posts/domain/entities/post.entity";
import type { CacheGateway } from "@/shared/cache/cache.port";
import { CACHE_KEYS, CACHE_TTL } from "@/shared/constants/cache.constants";
import { NotFoundError } from "@/shared/errors/errors";
import { logger } from "@/shared/logger/logger";

export function createGetPostDetailsUseCase(
	postsGateway: PostsGateway,
	usersGateway: UsersGateway,
	commentsGateway: CommentsGateway,
	cacheGateway: CacheGateway,
) {
	return {
		async execute(postId: number): Promise<PostResponseDto> {
			const cacheKey = CACHE_KEYS.POST_DETAILS(postId);

			const cached = await cacheGateway.get<PostResponseDto>(cacheKey);
			if (cached) {
				logger.info({ postId }, "Retrieved post details from cache");
				return cached;
			}

			logger.info({ postId }, "Executing GetPostDetailsUseCase");

			let post: Post;
			try {
				post = await postsGateway.getPost(postId);
			} catch (err: unknown) {
				logger.error({ postId, err }, "Failed to fetch post details");
				const errMsg = err instanceof Error ? err.message : "";
				if (errMsg.includes("not found") || errMsg.includes("404")) {
					throw new NotFoundError(`Post with ID ${postId} not found`);
				}
				throw err;
			}

			if (!post) {
				throw new NotFoundError(`Post with ID ${postId} not found`);
			}

			const [comments, users] = await Promise.all([
				commentsGateway.listCommentsByPostId(postId).catch((err) => {
					logger.error(
						{ postId, err },
						"Resilience fallback: failed to fetch comments, defaulting to empty list",
					);
					return [];
				}),
				usersGateway.listUsers().catch((err) => {
					logger.error(
						{ err },
						"Resilience fallback: failed to fetch users, defaulting to empty list",
					);
					return [];
				}),
			]);

			const usersMap = new Map(users.map((u) => [u.id, u]));

			const mappedComments = comments.map((comment) => ({
				comment,
				author: usersMap.get(comment.userId),
			}));

			const postAuthor = usersMap.get(post.authorId);

			const result = PostMapper.toPostDto(post, postAuthor, mappedComments);
			await cacheGateway.set(cacheKey, result, CACHE_TTL.DEFAULT);
			return result;
		},
	};
}

export type GetPostDetailsUseCase = ReturnType<
	typeof createGetPostDetailsUseCase
>;
