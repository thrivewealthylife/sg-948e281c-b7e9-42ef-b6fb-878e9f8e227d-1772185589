import type { NextApiRequest, NextApiResponse } from "next";
import { setSecurityHeaders, rateLimiter, requireMethod } from "@/lib/security";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  setSecurityHeaders(res);
  if (!requireMethod(req, res, ["GET"])) return;
  if (!rateLimiter(req, res, { max: 60 })) return;

  res.status(200).json({ name: "Thrive Wealthy Life API" });
}
