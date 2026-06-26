import type { CommentResponseDto } from "@/modules/comments/application/dto/comment-response.dto";
import { CommentMapper } from "@/modules/comments/application/mappers/comment.mapper";
import type { CommentsGateway } from "@/modules/comments/application/ports/outbound/comments.gateway";
import type {
	UserInfo,
	UsersGateway,
} from "@/modules/comments/application/ports/outbound/users.gateway";
import type { CacheGateway } from "@/shared/cache/cache.port";
import { CACHE_KEYS, CACHE_TTL } from "@/shared/constants/cache.constants";
import { logger } from "@/shared/logger/logger";

export function createListCommentsUseCase(
	commentsGateway: CommentsGateway,
	usersGateway: UsersGateway,
	cacheGateway: CacheGateway,
) {
	return {
		async execute(postId?: number): Promise<CommentResponseDto[]> {
			const cacheKey = postId
				? `comments:post:${postId}`
				: CACHE_KEYS.COMMENTS_LIST;

			const cached = await cacheGateway.get<CommentResponseDto[]>(cacheKey);
			if (cached) {
				logger.info({ postId }, "Retrieved comments list from cache");
				return cached;
			}

			logger.info({ postId }, "Fetching comments and users from microservices");
			const comments = postId
				? await commentsGateway.listCommentsByPostId(postId)
				: await commentsGateway.listComments();

			// Fetch users in parallel to populate authors
			let users: UserInfo[] = [];
			try {
				users = await usersGateway.listUsers();
			} catch (err) {
				logger.warn(
					{ err },
					"Failed to fetch users to populate comment authors, continuing with null authors",
				);
			}

			const mapped = CommentMapper.toListDto(comments, users);

			await cacheGateway.set(cacheKey, mapped, CACHE_TTL.DEFAULT);
			return mapped;
		},
	};
}

export type ListCommentsUseCase = ReturnType<typeof createListCommentsUseCase>;
