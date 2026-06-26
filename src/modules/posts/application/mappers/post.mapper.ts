import type {
	CommentResponseDto,
	PostResponseDto,
	UserResponseDto,
} from "@/modules/posts/application/dto/post-response.dto";
import type {
	Comment,
	Post,
	User,
} from "@/modules/posts/domain/entities/post.entity";

export const PostMapper = {
	toUserDto(user: User | null | undefined): UserResponseDto | null {
		if (!user) return null;
		return {
			id: user.id,
			name: user.name,
		};
	},

	toCommentDto(
		comment: Comment,
		author: User | null | undefined,
	): CommentResponseDto {
		return {
			id: comment.id,
			text: comment.text,
			author: this.toUserDto(author),
		};
	},

	toPostDto(
		post: Post,
		author: User | null | undefined,
		comments: { comment: Comment; author: User | null | undefined }[],
	): PostResponseDto {
		return {
			id: post.id,
			title: post.title,
			text: post.text,
			author: this.toUserDto(author),
			comments: comments.map(({ comment, author: commentAuthor }) =>
				this.toCommentDto(comment, commentAuthor),
			),
		};
	},
};
