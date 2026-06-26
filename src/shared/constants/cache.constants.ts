export const CACHE_KEYS = {
	POSTS_LIST: "posts:list",
	POST_DETAILS: (id: number) => `posts:details:${id}`,
	USERS_LIST: "users:list",
	USER_DETAILS: (id: number) => `users:details:${id}`,
	COMMENTS_LIST: "comments:list",
	COMMENT_DETAILS: (id: number) => `comments:details:${id}`,
};

export const CACHE_TTL = {
	DEFAULT: 60, // 60 seconds
	SHORT: 10, // 10 seconds
	LONG: 300, // 5 minutes
};
