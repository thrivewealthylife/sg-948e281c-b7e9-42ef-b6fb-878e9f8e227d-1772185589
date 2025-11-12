
    import type { NextApiRequest, NextApiResponse } from "next";
    import { setSecurityHeaders, rateLimiter, requireMethod } from "@/lib/security";
    import { createCsrfToken, buildCsrfCookie } from "@/lib/csrf";

    export default function handler(req: NextApiRequest, res: NextApiResponse) {
      setSecurityHeaders(res);

      if (!requireMethod(req, res, ["GET"])) return;
      if (!rateLimiter(req, res, { max: 30 })) return;

      const token = createCsrfToken();
      res.setHeader("Set-Cookie", buildCsrfCookie(token));
      res.status(200).json({ csrfToken: token });
    }
  