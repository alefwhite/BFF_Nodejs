import Opossum from "opossum";
import { breakerConfig } from "@/shared/breaker/breaker.config";
import { CircuitOpenError } from "@/shared/errors/errors";
import { logger } from "@/shared/logger/logger";

export interface CircuitBreakerWrapper<TI extends unknown[], TO> {
	fire: (...args: TI) => Promise<TO>;
	breaker: Opossum<TI, TO>;
}

export function createCircuitBreaker<TI extends unknown[], TO>(
	action: (...args: TI) => Promise<TO>,
	name: string,
	options: Opossum.Options = {},
): CircuitBreakerWrapper<TI, TO> {
	const breaker = new Opossum(action, {
		...breakerConfig,
		...options,
	});

	breaker.on("open", () => {
		logger.warn({ breaker: name }, `Circuit breaker [${name}] opened`);
	});

	breaker.on("close", () => {
		logger.info({ breaker: name }, `Circuit breaker [${name}] closed`);
	});

	breaker.on("halfOpen", () => {
		logger.info({ breaker: name }, `Circuit breaker [${name}] is half-open`);
	});

	breaker.on("fallback", (_result, err) => {
		logger.warn(
			{ breaker: name, err },
			`Circuit breaker [${name}] fallback triggered`,
		);
	});

	const fireWrapper = async (...args: TI): Promise<TO> => {
		if (breaker.opened) {
			throw new CircuitOpenError(`Circuit breaker [${name}] is currently open`);
		}

		try {
			return await breaker.fire(...args);
		} catch (error: unknown) {
			const errObj = error as Record<string, unknown> | null;
			if (errObj && errObj.code === "EOPENBREAKER") {
				throw new CircuitOpenError(
					`Circuit breaker [${name}] is currently open`,
				);
			}
			throw error;
		}
	};

	return {
		fire: fireWrapper,
		breaker,
	};
}
