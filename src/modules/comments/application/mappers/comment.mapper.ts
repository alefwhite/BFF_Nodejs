import type { CommentResponseDto } from "@/modules/comments/application/dto/comment-response.dto";
import type { UserInfo } from "@/modules/comments/application/ports/outbound/users.gateway";
import type { Comment } from "@/modules/comments/domain/entities/comment.entity";

export const CommentMapper = {
	toDto(comment: Comment, author: UserInfo | null): CommentResponseDto {
		return {
			id: comment.id,
			text: comment.text,
			postId: comment.postId,
			author: author
				? {
						id: author.id,
						name: author.name,
					}
				: null,
		};
	},

	toListDto(comments: Comment[], authors: UserInfo[]): CommentResponseDto[] {
		const authorMap = new Map(authors.map((a) => [a.id, a]));
		return comments.map((comment) =>
			this.toDto(comment, authorMap.get(comment.userId) || null),
		);
	},
};
