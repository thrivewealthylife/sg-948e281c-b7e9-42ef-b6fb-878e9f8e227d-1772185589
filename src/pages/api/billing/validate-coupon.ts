
import type { NextApiRequest, NextApiResponse } from "next";
import Stripe from "stripe";
import { setSecurityHeaders, rateLimiter, requireMethod } from "@/lib/security";
import { envStripeSecretKey } from "@/lib/env";

type SuccessResponse = {
  ok: true;
  code: string;
  promotionCodeId: string; // Add promotion code ID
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
    console.log(`[ValidateCoupon] Validating coupon: ${couponCode.trim()}`);

    const promoListPromise = stripe.promotionCodes.list(
      {
        code: couponCode.trim(),
        active: true,
        limit: 1,
      },
      { timeout: 8000 }
    );

    const promoList = await Promise.race([
      promoListPromise,
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Stripe API timeout")), 10000)
      ),
    ]);

    const promo = promoList.data[0];

    if (!promo?.id || !promo.coupon) {
      console.log(`[ValidateCoupon] Invalid coupon: ${couponCode.trim()}`);
      res.status(400).json({
        ok: false,
        error: "Invalid or inactive coupon code.",
        code: "invalid_coupon",
      });
      return;
    }

    const coupon = promo.coupon;
    console.log(`[ValidateCoupon] Valid coupon found: ${promo.id}`);

    if (coupon.percent_off != null) {
      res.status(200).json({
        ok: true,
        code: couponCode.trim(),
        promotionCodeId: promo.id, // Return the promotion code ID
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
        promotionCodeId: promo.id, // Return the promotion code ID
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
      promotionCodeId: promo.id, // Return the promotion code ID
      type: "percent",
      percentOff: null,
      amountOff: null,
      currency: null,
    });
  } catch (error: any) {
    console.error("[ValidateCoupon] Error details:", {
      message: error?.message,
      type: error?.type,
      code: error?.code,
      statusCode: error?.statusCode,
    });

    let errorMessage = "Unable to validate coupon code at this time.";
    let errorCode = "coupon_lookup_failed";

    if (error?.message === "Stripe API timeout") {
      errorMessage = "Coupon validation timed out. Please try again.";
      errorCode = "timeout";
    } else if (error?.type === "StripeInvalidRequestError") {
      errorMessage = "Invalid coupon code format.";
      errorCode = "invalid_format";
    } else if (error?.statusCode === 401 || error?.statusCode === 403) {
      errorMessage = "Stripe authentication error. Please contact support.";
      errorCode = "stripe_auth_error";
    }

    res.status(400).json({
      ok: false,
      error: errorMessage,
      code: errorCode,
    });
  }
}
 