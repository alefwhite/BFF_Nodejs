export interface CommentUserDto {
	id: number;
	name: string;
}

export interface CommentResponseDto {
	id: number;
	text: string;
	postId: number;
	author: CommentUserDto | null;
}
