/**
 * Normalizes a US phone number into +1XXXXXXXXXX format.
 * Returns null if the input does not contain a valid 10-digit US number.
 */
export function normalizeUSPhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  if (digits.length === 10) {
    return `+1${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("1")) {
    return `+${digits}`;
  }
  return null;
}

/**
 * Validates whether the input can be normalized as a US phone number.
 */
export function isValidUSPhone(input: string): boolean {
  return normalizeUSPhone(input) !== null;
}

/**
 * Formats a normalized +1XXXXXXXXXX phone number for display: +1 (XXX) XXX-XXXX.
 */
export function formatUSPhone(phone: string): string {
  const normalized = normalizeUSPhone(phone);
  if (!normalized) return phone;
  const digits = normalized.slice(2);
  return `+1 (${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}
