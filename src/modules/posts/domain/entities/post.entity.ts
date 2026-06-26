export interface User {
	id: number;
	name: string;
}

export interface Comment {
	id: number;
	text: string;
	userId: number;
	postId: number;
}

export interface Post {
	id: number;
	title: string;
	authorId: number;
	text: string;
}
