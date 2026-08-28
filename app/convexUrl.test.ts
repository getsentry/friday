import { describe, expect, test } from 'vitest';
import { validateConvexUrl } from './convexUrl';

describe('Convex URL validation', () => {
  test.each([
    'http://127.0.0.1:3210',
    'https://127.9.8.7:3210',
    'https://localhost:3210',
    'https://localhost.:3210',
    'https://all-gas.localhost:3210',
    'https://all-gas.localhost.:3210',
    'https://[::1]:3210',
    'https://[::127.0.0.1]:3210',
    'https://[::ffff:127.0.0.1]:3210',
    'https://[::ffff:7f00:1]:3210',
  ])('rejects %s in production', (url) => {
    expect(validateConvexUrl(url, 'production')).toBeNull();
  });

  test('requires HTTPS in production', () => {
    expect(validateConvexUrl('http://example.convex.cloud', 'production')).toBeNull();
    expect(validateConvexUrl('https://example.convex.cloud', 'production')).toBe(
      'https://example.convex.cloud',
    );
  });

  test('accepts the local Convex URL during development', () => {
    expect(validateConvexUrl('http://127.0.0.1:3210', 'development')).toBe('http://127.0.0.1:3210');
    expect(validateConvexUrl('https://127.0.0.1:3210', 'development')).toBe(
      'https://127.0.0.1:3210',
    );
  });

  test('rejects missing, malformed, and unsupported URLs', () => {
    expect(validateConvexUrl(undefined, 'development')).toBeNull();
    expect(validateConvexUrl('not a URL', 'development')).toBeNull();
    expect(validateConvexUrl('ftp://example.com', 'development')).toBeNull();
  });
});
