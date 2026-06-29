import { createHash } from 'node:crypto';

import type { Request } from 'express';

/**
 * Normalize an IP address for fingerprinting.
 * IPv4: use full address.
 * IPv6: use /64 prefix (first 4 groups) to tolerate Privacy Extensions rotation (RFC 4941)
 * while still binding the session to the originating network.
 */
function normalizeIp(ip: string): string {
  const trimmed = (ip ?? '').trim();
  const groups = trimmed.split(':');
  if (groups.length >= 4) {
    return groups.slice(0, 4).join(':');
  }
  return trimmed;
}

/**
 * Compute a stable device fingerprint from a User-Agent and an IP address.
 * The value is opaque to the client and used only server-side to bind a
 * refresh token to the device that originally obtained it.
 */
export function computeDeviceFingerprint(userAgent: string, ipAddress: string): string {
  const normalized = `${(userAgent ?? '').trim()}|${normalizeIp(ipAddress)}`;
  return createHash('sha256').update(normalized).digest('hex');
}

/**
 * Extract the fingerprint from an incoming Express request.
 * Falls back gracefully when headers or IP are missing.
 */
export function extractFingerprintFromRequest(request: Request): string {
  const ua = request.headers['user-agent'] ?? '';
  const ip = request.ip ?? 'unknown';
  return computeDeviceFingerprint(ua, ip);
}
