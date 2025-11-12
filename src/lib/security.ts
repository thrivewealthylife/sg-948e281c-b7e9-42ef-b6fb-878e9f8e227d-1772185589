import type { NextApiRequest, NextApiResponse } from "next";
import { timingSafeEqual } from "crypto";

type RateLimitKey = string;

interface RateLimitRecord {
  count: number;
  resetAt: number;
}

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 60;

const rateStore = new Map<RateLimitKey, RateLimitRecord>();

export function getClientIp(req: NextApiRequest): string {
  const xfwd = (req.headers["x-forwarded-for"] as string) || "";
  const ip = xfwd.split(",")[0]?.trim() || (req.socket as any)?.remoteAddress || "unknown";
  return ip;
}

export function setSecurityHeaders(res: NextApiResponse): void {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "interest-cohort=()");
  res.setHeader("Cache-Control", "no-store");
}

export function rateLimiter(req: NextApiRequest, res: NextApiResponse, opts?: { key?: string; max?: number; windowMs?: number }): boolean {
  const windowMs = opts?.windowMs ?? RATE_LIMIT_WINDOW_MS;
  const max = opts?.max ?? RATE_LIMIT_MAX;
  const keyBase = opts?.key ?? getClientIp(req);
  const path = req.url || "";
  const key = `${keyBase}:${path}`;
  const now = Date.now();

  const existing = rateStore.get(key);
  if (!existing || existing.resetAt <= now) {
    rateStore.set(key, { count: 1, resetAt: now + windowMs });
    res.setHeader("X-RateLimit-Limit", String(max));
    res.setHeader("X-RateLimit-Remaining", String(max - 1));
    res.setHeader("X-RateLimit-Reset", String(Math.ceil((now + windowMs) / 1000)));
    return true;
  }

  existing.count += 1;
  rateStore.set(key, existing);

  const remaining = Math.max(0, max - existing.count);
  res.setHeader("X-RateLimit-Limit", String(max));
  res.setHeader("X-RateLimit-Remaining", String(remaining));
  res.setHeader("X-RateLimit-Reset", String(Math.ceil(existing.resetAt / 1000)));

  if (existing.count > max) {
    res.status(429).json({ error: "Too Many Requests" });
    return false;
  }

  return true;
}

export function requireMethod(req: NextApiRequest, res: NextApiResponse, allowed: string[]): boolean {
  if (!allowed.includes(req.method || "")) {
    res.setHeader("Allow", allowed.join(", "));
    res.status(405).json({ error: "Method Not Allowed" });
    return false;
  }
  return true;
}

export function verifySharedSecret(req: NextApiRequest, headerName = "x-webhook-secret", envKey = "NOEM_WEBHOOK_SECRET"): boolean {
  const provided = (req.headers[headerName] as string) || "";
  const expected = process.env[envKey] || "";
  if (!expected) return false;
  if (!provided) return false;
  try {
    const expectedBuf = Buffer.from(expected);
    const providedBuf = Buffer.from(provided);
    if (expectedBuf.length !== providedBuf.length) return false;
    return timingSafeEqual(expectedBuf, providedBuf);
  } catch {
    return false;
  }
}