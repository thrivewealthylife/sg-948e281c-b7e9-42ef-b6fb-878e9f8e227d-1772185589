
import type { NextApiRequest, NextApiResponse } from "next";

type CheckResult = {
  name: string;
  status: "pass" | "fail" | "warn";
  detail?: string;
};

type VerifyResponse = {
  ok: boolean;
  checks: CheckResult[];
  timestamp: string;
};

export default async function handler(req: NextApiRequest, res: NextApiResponse<VerifyResponse>) {
  if (req.method !== "GET") {
    return res.status(405).json({
      ok: false,
      checks: [{ name: "method", status: "fail", detail: "Method not allowed" }],
      timestamp: new Date().toISOString(),
    });
  }

  const checks: CheckResult[] = [];

  const openaiKey = process.env.OPENAI_API_KEY || "";
  const openaiPublic = process.env.NEXT_PUBLIC_OPENAI_API_KEY || "";
  if (!openaiKey || openaiKey.includes("your-actual")) {
    checks.push({ name: "OpenAI API key", status: "fail", detail: "OPENAI_API_KEY not configured" });
  } else {
    checks.push({ name: "OpenAI API key", status: "pass" });
  }
  if (!openaiPublic) {
    checks.push({ name: "OpenAI public key", status: "warn", detail: "NEXT_PUBLIC_OPENAI_API_KEY not set (optional)" });
  } else {
    checks.push({ name: "OpenAI public key", status: "pass" });
  }

  const noemKey = process.env.NOEM_API_KEY || "";
  if (!noemKey) {
    checks.push({ name: "Noem API key", status: "fail", detail: "NOEM_API_KEY not configured" });
  } else {
    checks.push({ name: "Noem API key", status: "pass" });
  }

  const noemAgent = process.env.NEXT_PUBLIC_NOEM_AI_AGENT_ID || "";
  if (!noemAgent || noemAgent === "REPLACE_WITH_ACTUAL_BOT_ID_FROM_NOEM_DASHBOARD") {
    checks.push({ name: "Noem Agent ID", status: "fail", detail: "NEXT_PUBLIC_NOEM_AI_AGENT_ID is a placeholder" });
  } else {
    checks.push({ name: "Noem Agent ID", status: "pass" });
  }

  const webhookSecret = process.env.NOEM_WEBHOOK_SECRET || "";
  if (!webhookSecret || webhookSecret === "your-webhook-secret-here") {
    checks.push({ name: "Webhook secret", status: "fail", detail: "NOEM_WEBHOOK_SECRET is missing or default" });
  } else {
    checks.push({ name: "Webhook secret", status: "pass" });
  }

  // Verify webhook endpoints respond and enforce secret
  try {
    const badSecretResp = await fetch(getLocalUrl("/api/webhooks/noem-callback"), {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-webhook-secret": "invalid" },
      body: JSON.stringify({ ping: true }),
    });
    if (badSecretResp.status === 401) {
      checks.push({ name: "noem-callback secret enforcement", status: "pass" });
    } else {
      checks.push({ name: "noem-callback secret enforcement", status: "fail", detail: `Expected 401, got ${badSecretResp.status}` });
    }
  } catch (e) {
    checks.push({ name: "noem-callback endpoint", status: "fail", detail: "Endpoint not reachable" });
  }

  try {
    const badSecretResp2 = await fetch(getLocalUrl("/api/webhooks/noem-module-complete"), {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-webhook-secret": "invalid" },
      body: JSON.stringify({ ping: true }),
    });
    if (badSecretResp2.status === 401) {
      checks.push({ name: "noem-module-complete secret enforcement", status: "pass" });
    } else {
      checks.push({ name: "noem-module-complete secret enforcement", status: "fail", detail: `Expected 401, got ${badSecretResp2.status}` });
    }
  } catch (e) {
    checks.push({ name: "noem-module-complete endpoint", status: "fail", detail: "Endpoint not reachable" });
  }

  // Lightweight OpenAI connectivity probe: create a minimal request if key present, but avoid quota burn by skipping actual API call
  // We only report config presence here to be safe.

  const ok = checks.every((c) => c.status !== "fail");
  res.status(ok ? 200 : 200).json({ ok, checks, timestamp: new Date().toISOString() });
}

function getLocalUrl(path: string): string {
  // Works in dev/preview; production will hit the same host
  return `${process.env.NEXT_PUBLIC_SITE_URL || ""}${path}` || path;
}
  