export interface UserResponseDto {
	id: number;
	name: string;
}

export interface CommentResponseDto {
	id: number;
	text: string;
	author: UserResponseDto | null;
}

export interface PostResponseDto {
	id: number;
	title: string;
	text: string;
	author: UserResponseDto | null;
	comments: CommentResponseDto[];
}
