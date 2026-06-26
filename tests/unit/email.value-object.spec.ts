import { describe, expect, it } from "vitest";
import { InvalidEmailException } from "@/modules/users/domain/exceptions/invalid-email.exception";
import { Email } from "@/modules/users/domain/value-objects/email.value-object";

describe("Email Value Object", () => {
	it("should create a valid Email object and normalize value", () => {
		const email = Email.create("  TEST@domain.COM ");
		expect(email.getValue()).toBe("test@domain.com");
	});

	it("should throw an InvalidEmailException if email format is invalid", () => {
		expect(() => Email.create("invalid-email")).toThrow(InvalidEmailException);
	});

	it("should throw an InvalidEmailException if email is too short", () => {
		expect(() => Email.create("a@b")).toThrow(InvalidEmailException);
	});

	it("should compare two Email objects for equality", () => {
		const email1 = Email.create("test@domain.com");
		const email2 = Email.create("test@domain.com");
		const email3 = Email.create("other@domain.com");

		expect(email1.equals(email2)).toBe(true);
		expect(email1.equals(email3)).toBe(false);
	});
});
