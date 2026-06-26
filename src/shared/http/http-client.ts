import { Pool } from "undici";
import {
	IntegrationError,
	IntegrationTimeoutError,
} from "@/shared/errors/errors";
import { logger } from "@/shared/logger/logger";

export interface HttpClientOptions {
	headers?: Record<string, string>;
	query?: Record<string, string | number | boolean | undefined>;
	timeout?: number;
}

export type HttpClient = ReturnType<typeof createHttpClient>;

export function createHttpClient(baseUrl: string) {
	const pool = new Pool(baseUrl, {
		connections: 10,
		pipelining: 1,
	});

	async function request<T>(
		method: "GET" | "POST" | "PUT" | "DELETE",
		path: string,
		body?: unknown,
		options?: HttpClientOptions,
	): Promise<T> {
		const start = Date.now();

		// Clean and build query string
		let queryStr = "";
		if (options?.query) {
			const params = new URLSearchParams();
			for (const [key, value] of Object.entries(options.query)) {
				if (value !== undefined) {
					params.append(key, String(value));
				}
			}
			const serialized = params.toString();
			if (serialized) {
				queryStr = `?${serialized}`;
			}
		}

		const fullPath = `${path}${queryStr}`;

		const headers: Record<string, string> = {
			"content-type": "application/json",
			...options?.headers,
		};

		const requestBody = body ? JSON.stringify(body) : undefined;
		const timeout = options?.timeout ?? 3000;

		logger.info(
			{ method, url: `${baseUrl}${fullPath}` },
			"HttpClient Request starting",
		);

		try {
			const response = await pool.request({
				method,
				path: fullPath,
				headers,
				body: requestBody,
				headersTimeout: timeout,
				bodyTimeout: timeout,
			});

			const duration = Date.now() - start;
			logger.info(
				{
					method,
					url: `${baseUrl}${fullPath}`,
					statusCode: response.statusCode,
					duration,
				},
				"HttpClient Request completed",
			);

			if (response.statusCode === 404) {
				// We will throw a clean integration-specific or not found error, but let's read the body
				const text = await response.body.text();
				throw new IntegrationError(
					`Resource at ${baseUrl}${fullPath} not found: ${text}`,
				);
			}

			if (response.statusCode >= 400) {
				const text = await response.body.text();
				logger.error(
					{
						method,
						url: `${baseUrl}${fullPath}`,
						statusCode: response.statusCode,
						response: text,
					},
					"HttpClient request failed",
				);
				throw new IntegrationError(
					`Request to ${baseUrl}${fullPath} failed with status ${response.statusCode}: ${text}`,
				);
			}

			// Check if response has content
			const text = await response.body.text();
			if (!text) {
				return {} as T;
			}
			return JSON.parse(text) as T;
		} catch (error: unknown) {
			const duration = Date.now() - start;
			logger.error(
				{ method, url: `${baseUrl}${fullPath}`, duration, err: error },
				"HttpClient Request errored",
			);

			if (error instanceof IntegrationError) {
				throw error;
			}

			const errObj = error as Record<string, unknown> | null;
			const errCode = errObj?.code;
			const errMsg = errObj?.message || "";

			if (
				errCode === "UND_ERR_HEADERS_TIMEOUT" ||
				errCode === "UND_ERR_BODY_TIMEOUT" ||
				String(errMsg).toLowerCase().includes("timeout")
			) {
				throw new IntegrationTimeoutError(
					`Request to ${baseUrl}${fullPath} timed out after ${timeout}ms`,
				);
			}

			throw new IntegrationError(
				`Request to ${baseUrl}${fullPath} failed: ${errMsg}`,
			);
		}
	}

	return {
		get: <T>(path: string, options?: HttpClientOptions) =>
			request<T>("GET", path, undefined, options),
		post: <T>(path: string, body?: unknown, options?: HttpClientOptions) =>
			request<T>("POST", path, body, options),
		put: <T>(path: string, body?: unknown, options?: HttpClientOptions) =>
			request<T>("PUT", path, body, options),
		delete: <T>(path: string, options?: HttpClientOptions) =>
			request<T>("DELETE", path, undefined, options),
		close: () => pool.close(),
	};
}
