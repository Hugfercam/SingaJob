export const ACCESS_DAYS = 30;
const DAY_MS = 86400000;

export function resultExpiry(occurredAt: Date, days: number) {
  return new Date(occurredAt.getTime() + days * DAY_MS);
}

export function accessExpiry(resultExpiresAt?: Date, now = new Date()) {
  const cutoff = resultExpiry(now, ACCESS_DAYS);
  return resultExpiresAt && resultExpiresAt < cutoff ? resultExpiresAt : cutoff;
}
