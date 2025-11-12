import type { NextApiRequest } from "next";
import { randomBytes, timingSafeEqual } from "crypto";

const CSRF_COOKIE_NAME = "csrfToken";
const CSRF_HEADER_NAME = "x-csrf-token";

function getSecureFlag(): boolean {
  return process.env.NODE_ENV === "production";
}

export function createCsrfToken(): string {
  return randomBytes(32).toString("hex");
}

export function buildCsrfCookie(token: string): string {
  const parts = [
    `${CSRF_COOKIE_NAME}=${token}`,
    "Path=/",
    "SameSite=Strict",
    "Max-Age=1800"
  ];
  if (getSecureFlag()) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export function getCookie(req: NextApiRequest, name: string): string | undefined {
  const cookieHeader = req.headers.cookie || "";
  const cookies = cookieHeader.split(";").map(c => c.trim());
  for (const c of cookies) {
    const [k, ...v] = c.split("=");
    if (k === name) return v.join("=");
  }
  return undefined;
}

export function validateCsrf(req: NextApiRequest): boolean {
  const headerToken = (req.headers[CSRF_HEADER_NAME] as string) || "";
  const cookieToken = getCookie(req, CSRF_COOKIE_NAME) || "";
  if (!headerToken || !cookieToken) return false;
  try {
    const a = Buffer.from(headerToken);
    const b = Buffer.from(cookieToken);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export const CSRF = {
  COOKIE_NAME: CSRF_COOKIE_NAME,
  HEADER_NAME: CSRF_HEADER_NAME
};