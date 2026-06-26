import type { CacheGateway } from "@/shared/cache/cache.port";

export function createInMemoryCacheAdapter(): CacheGateway {
	const cache = new Map<string, { value: string; expiry?: number }>();

	return {
		async get<T>(key: string): Promise<T | null> {
			const entry = cache.get(key);
			if (!entry) return null;
			if (entry.expiry && Date.now() > entry.expiry) {
				cache.delete(key);
				return null;
			}
			return JSON.parse(entry.value) as T;
		},

		async set<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
			const expiry = ttlSeconds ? Date.now() + ttlSeconds * 1000 : undefined;
			cache.set(key, { value: JSON.stringify(value), expiry });
		},

		async del(key: string): Promise<void> {
			cache.delete(key);
		},
	};
}
