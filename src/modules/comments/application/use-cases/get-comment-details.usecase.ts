import type { CommentResponseDto } from "@/modules/comments/application/dto/comment-response.dto";
import { CommentMapper } from "@/modules/comments/application/mappers/comment.mapper";
import type { CommentsGateway } from "@/modules/comments/application/ports/outbound/comments.gateway";
import type {
	UserInfo,
	UsersGateway,
} from "@/modules/comments/application/ports/outbound/users.gateway";
import type { CacheGateway } from "@/shared/cache/cache.port";
import { CACHE_KEYS, CACHE_TTL } from "@/shared/constants/cache.constants";
import { NotFoundError } from "@/shared/errors/errors";
import { logger } from "@/shared/logger/logger";

export function createGetCommentDetailsUseCase(
	commentsGateway: CommentsGateway,
	usersGateway: UsersGateway,
	cacheGateway: CacheGateway,
) {
	return {
		async execute(id: number): Promise<CommentResponseDto> {
			const cacheKey = CACHE_KEYS.COMMENT_DETAILS(id);

			const cached = await cacheGateway.get<CommentResponseDto>(cacheKey);
			if (cached) {
				logger.info({ commentId: id }, "Retrieved comment details from cache");
				return cached;
			}

			logger.info(
				{ commentId: id },
				"Fetching comment details from microservices",
			);
			try {
				const comment = await commentsGateway.getComment(id);

				// Fetch author details
				let author: UserInfo | null = null;
				try {
					author = await usersGateway.getUser(comment.userId);
				} catch (err) {
					logger.warn(
						{ err, userId: comment.userId },
						"Failed to fetch comment author, continuing with null author",
					);
				}

				const mapped = CommentMapper.toDto(comment, author);

				await cacheGateway.set(cacheKey, mapped, CACHE_TTL.DEFAULT);
				return mapped;
			} catch (err: unknown) {
				const statusCode = (err as { statusCode?: number })?.statusCode;
				if (statusCode === 404) {
					throw new NotFoundError(`Comment with ID ${id} not found`);
				}
				throw err;
			}
		},
	};
}

export type GetCommentDetailsUseCase = ReturnType<
	typeof createGetCommentDetailsUseCase
>;
