import type { Comment } from "@/modules/posts/domain/entities/post.entity";

export interface CommentsGateway {
	listCommentsByPostId(postId: number): Promise<Comment[]>;
	listComments(): Promise<Comment[]>;
}
