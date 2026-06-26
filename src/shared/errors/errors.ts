export class AppError extends Error {
	constructor(
		public readonly message: string,
		public readonly statusCode: number = 500,
		public readonly code: string = "INTERNAL_SERVER_ERROR",
	) {
		super(message);
		this.name = this.constructor.name;
		Error.captureStackTrace(this, this.constructor);
	}
}

export class NotFoundError extends AppError {
	constructor(message: string, code = "NOT_FOUND") {
		super(message, 404, code);
	}
}

export class ValidationError extends AppError {
	constructor(
		message: string,
		public readonly details?: unknown,
		code = "VALIDATION_ERROR",
	) {
		super(message, 400, code);
	}
}

export class IntegrationError extends AppError {
	constructor(message: string, code = "INTEGRATION_ERROR") {
		super(message, 502, code);
	}
}

export class IntegrationTimeoutError extends AppError {
	constructor(message: string, code = "INTEGRATION_TIMEOUT") {
		super(message, 504, code);
	}
}

export class CircuitOpenError extends AppError {
	constructor(message: string, code = "CIRCUIT_OPEN") {
		super(message, 503, code);
	}
}
