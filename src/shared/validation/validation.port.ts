export interface SchemaValidator<T = unknown> {
	validate(data: unknown): T;
}
