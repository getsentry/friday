import { ConvexError } from 'convex/values';

export function fail(message: string): never {
  throw new ConvexError(message);
}

export function assertText(value: string, name: string, maximum = 240): string {
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > maximum) {
    fail(`${name} must be between 1 and ${maximum} characters.`);
  }
  return trimmed;
}

export function assertNonnegativeInteger(value: number, name: string, maximum: number): void {
  if (!Number.isSafeInteger(value) || value < 0 || value > maximum) {
    fail(`${name} must be a non-negative integer no greater than ${maximum}.`);
  }
}

export function normalizeCurrency(value: string): string {
  const currency = value.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) {
    fail('Currency must be a three-letter ISO code.');
  }
  return currency;
}

export function assertWebUrl(value: string, name: string): string {
  const url = assertText(value, name, 2_000);
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    fail(`${name} must be a valid URL.`);
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    fail(`${name} must use HTTP or HTTPS.`);
  }
  return parsed.toString();
}

export function normalizeEmail(value: string, name: string): string {
  const email = assertText(value, name, 320).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fail(`${name} must be a valid email address.`);
  }
  return email;
}
