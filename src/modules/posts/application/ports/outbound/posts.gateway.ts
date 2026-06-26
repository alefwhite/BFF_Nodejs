import type { Post } from "@/modules/posts/domain/entities/post.entity";

export interface PostsGateway {
	listPosts(): Promise<Post[]>;
	getPost(id: number): Promise<Post>;
}
