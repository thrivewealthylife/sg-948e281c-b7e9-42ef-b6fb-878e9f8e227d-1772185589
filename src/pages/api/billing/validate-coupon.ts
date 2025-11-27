
import type { NextApiRequest, NextApiResponse } from "next";
import Stripe from "stripe";
import { setSecurityHeaders, rateLimiter, requireMethod } from "@/lib/security";
import { envStripeSecretKey } from "@/lib/env";

type SuccessResponse = {
  ok: true;
  code: string;
  type: "percent" | "amount";
  percentOff?: number | null;
  amountOff?: number | null;
  currency?: string | null;
};

type ErrorResponse = {
  ok: false;
  error: string;
  code?: string;
};

type ApiResponse = SuccessResponse | ErrorResponse;

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ApiResponse>
) {
  setSecurityHeaders(res);
  if (!requireMethod(req, res, ["POST"])) return;
  if (!rateLimiter(req, res, { max: 30, windowMs: 60_000 })) return;

  const { couponCode, testMode }: { couponCode?: string; testMode?: boolean } = req.body ?? {};

  if (!couponCode || typeof couponCode !== "string" || !couponCode.trim()) {
    res.status(400).json({
      ok: false,
      error: "Coupon code is required.",
      code: "missing_coupon",
    });
    return;
  }

  const useTestMode = testMode === true;
  const secretKey = useTestMode
    ? process.env.STRIPE_TEST_SECRET_KEY
    : envStripeSecretKey();

  if (!secretKey) {
    res.status(501).json({
      ok: false,
      error: `Stripe ${useTestMode ? "Test" : "Live"} Mode is not configured.`,
      code: "stripe_not_configured",
    });
    return;
  }

  const stripe = new Stripe(secretKey, {
    apiVersion: "2024-11-20.acacia" as any,
  });

  try {
    const promoList = await stripe.promotionCodes.list(
      {
        code: couponCode.trim(),
        active: true,
        limit: 1,
      },
      { timeout: 5000 }
    );

    const promo = promoList.data[0];

    if (!promo?.id || !promo.coupon) {
      res.status(400).json({
        ok: false,
        error: "Invalid or inactive coupon code.",
        code: "invalid_coupon",
      });
      return;
    }

    const coupon = promo.coupon;

    if (coupon.percent_off != null) {
      res.status(200).json({
        ok: true,
        code: couponCode.trim(),
        type: "percent",
        percentOff: coupon.percent_off,
        amountOff: null,
        currency: null,
      });
      return;
    }

    if (coupon.amount_off != null) {
      res.status(200).json({
        ok: true,
        code: couponCode.trim(),
        type: "amount",
        amountOff: coupon.amount_off,
        currency: coupon.currency ?? null,
        percentOff: null,
      });
      return;
    }

    res.status(200).json({
      ok: true,
      code: couponCode.trim(),
      type: "percent",
      percentOff: null,
      amountOff: null,
      currency: null,
    });
  } catch (error: any) {
    console.error("[ValidateCoupon] Stripe error:", error);
    res.status(400).json({
      ok: false,
      error:
        "Unable to validate coupon code at this time. Please try again or proceed without it.",
      code: "coupon_lookup_failed",
    });
  }
}
  