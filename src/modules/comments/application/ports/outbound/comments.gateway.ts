import type { Comment } from "@/modules/comments/domain/entities/comment.entity";

export interface CommentsGateway {
	listComments(): Promise<Comment[]>;
	listCommentsByPostId(postId: number): Promise<Comment[]>;
	getComment(id: number): Promise<Comment>;
}
