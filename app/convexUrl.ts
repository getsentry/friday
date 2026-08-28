function isLoopbackHostname(hostname: string) {
  const normalized = hostname
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .replace(/\.$/, '');

  return (
    normalized === 'localhost' ||
    normalized.endsWith('.localhost') ||
    /^127(?:\.\d{1,3}){3}$/.test(normalized) ||
    normalized === '::1' ||
    /^::(?:ffff:)?7f[\da-f]{2}:/.test(normalized)
  );
}

export function validateConvexUrl(value: string | undefined, environment: string | undefined) {
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value);
    const isHttp = url.protocol === 'http:' || url.protocol === 'https:';
    const invalidProductionUrl =
      environment === 'production' &&
      (url.protocol !== 'https:' || isLoopbackHostname(url.hostname));

    return isHttp && !invalidProductionUrl ? value : null;
  } catch {
    return null;
  }
}
