/**
 * Utility to mask sensitive data like email addresses or phone numbers.
 */
export function maskEmail(email: string): string {
	if (!email?.includes("@")) {
		return email;
	}
	const [local, domain] = email.split("@");
	if (local.length <= 2) {
		return `${local[0]}***@${domain}`;
	}
	return `${local[0]}${"*".repeat(local.length - 2)}${local[local.length - 1]}@${domain}`;
}

export function maskPhone(phone: string): string {
	if (!phone || phone.length < 4) {
		return phone;
	}
	return `${phone.slice(0, 2)}*****${phone.slice(-2)}`;
}
