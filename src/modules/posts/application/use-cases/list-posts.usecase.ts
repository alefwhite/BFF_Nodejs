import type { PostResponseDto } from "@/modules/posts/application/dto/post-response.dto";
import { PostMapper } from "@/modules/posts/application/mappers/post.mapper";
import type { CommentsGateway } from "@/modules/posts/application/ports/outbound/comments.gateway";
import type { PostsGateway } from "@/modules/posts/application/ports/outbound/posts.gateway";
import type { UsersGateway } from "@/modules/posts/application/ports/outbound/users.gateway";
import type { CacheGateway } from "@/shared/cache/cache.port";
import { CACHE_KEYS, CACHE_TTL } from "@/shared/constants/cache.constants";
import { logger } from "@/shared/logger/logger";

export function createListPostsUseCase(
	postsGateway: PostsGateway,
	usersGateway: UsersGateway,
	commentsGateway: CommentsGateway,
	cacheGateway: CacheGateway,
) {
	return {
		async execute(): Promise<PostResponseDto[]> {
			const cacheKey = CACHE_KEYS.POSTS_LIST;

			const cached = await cacheGateway.get<PostResponseDto[]>(cacheKey);
			if (cached) {
				logger.info("Retrieved posts list from cache");
				return cached;
			}

			logger.info("Executing ListPostsUseCase");

			// 1. Fetch posts (critical dependency, if this fails we cannot return the list of posts)
			const posts = await postsGateway.listPosts();

			// 2. Fetch users and comments in parallel with resilience (non-critical)
			const [users, comments] = await Promise.all([
				usersGateway.listUsers().catch((err) => {
					logger.error(
						{ err },
						"Resilience fallback: failed to fetch users, defaulting to empty list",
					);
					return [];
				}),
				commentsGateway.listComments().catch((err) => {
					logger.error(
						{ err },
						"Resilience fallback: failed to fetch comments, defaulting to empty list",
					);
					return [];
				}),
			]);

			const usersMap = new Map(users.map((u) => [u.id, u]));

			const commentsByPostMap = new Map<number, typeof comments>();
			for (const comment of comments) {
				const list = commentsByPostMap.get(comment.postId) || [];
				list.push(comment);
				commentsByPostMap.set(comment.postId, list);
			}

			// 3. Map everything to DTOs
			const result = posts.map((post) => {
				const postAuthor = usersMap.get(post.authorId);
				const postComments = commentsByPostMap.get(post.id) || [];
				const mappedComments = postComments.map((comment) => ({
					comment,
					author: usersMap.get(comment.userId),
				}));

				return PostMapper.toPostDto(post, postAuthor, mappedComments);
			});

			await cacheGateway.set(cacheKey, result, CACHE_TTL.DEFAULT);
			return result;
		},
	};
}

export type ListPostsUseCase = ReturnType<typeof createListPostsUseCase>;
