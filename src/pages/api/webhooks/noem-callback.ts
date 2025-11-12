
    import type { NextApiRequest, NextApiResponse } from "next";
    import { buffer } from "micro";
    import { setSecurityHeaders, rateLimiter, requireMethod, verifySharedSecret } from "@/lib/security";

    export const config = {
      api: {
        bodyParser: false,
      },
    };

    async function parseJsonSafely(buf: Buffer): Promise<any> {
      try {
        return JSON.parse(buf.toString("utf8"));
      } catch {
        return null;
      }
    }

    export default async function handler(req: NextApiRequest, res: NextApiResponse) {
      setSecurityHeaders(res);

      if (!requireMethod(req, res, ["POST"])) return;
      if (!rateLimiter(req, res, { max: 30 })) return;

      if (!verifySharedSecret(req, "x-webhook-secret", "NOEM_WEBHOOK_SECRET")) {
        res.status(401).json({ error: "Unauthorized" });
        return;
      }

      let rawBody: Buffer;
      try {
        rawBody = await buffer(req, { limit: "1mb" });
      } catch {
        res.status(413).json({ error: "Payload Too Large" });
        return;
      }

      const payload = await parseJsonSafely(rawBody);
      if (!payload) {
        res.status(400).json({ error: "Invalid JSON" });
        return;
      }

      try {
        // Minimal processing passthrough: log event type without sensitive data
        const eventType = typeof payload?.event === "string" ? payload.event : "unknown";
        const action = typeof payload?.action === "string" ? payload.action : "unknown";

        // TODO: integrate with noemWebhookService if needed; ensure internal services sanitize data

        res.status(200).json({ received: true, event: eventType, action });
      } catch (e) {
        res.status(500).json({ error: "Internal Server Error" });
      }
    }
  