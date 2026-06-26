export class InvalidEmailException extends Error {
	constructor(public readonly email: string) {
		super(`The email address '${email}' is invalid.`);
		this.name = "InvalidEmailException";
	}
}
