import { useEffect, useMemo, useState, useCallback } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Check,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  CreditCard,
  Crown,
  Calendar,
  Infinity as InfinityIcon,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { Price } from "@/components/Price";
import { billingService } from "@/services/billingService";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { useRouter } from "next/router";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { supabase } from "@/integrations/supabase/client";

interface ValidateCouponSuccess {
  ok: true;
  code: string;
  type: "percent" | "amount";
  percentOff?: number | null;
  amountOff?: number | null;
  currency?: string | null;
}

interface ValidateCouponError {
  ok: false;
  error: string;
  code?: string;
}

type ValidateCouponResponse = ValidateCouponSuccess | ValidateCouponError;

interface PricingPlan {
  id: string;
  plan_type: string;
  billing_interval: string;
  price: number;
  stripe_price_id: string | null;
  payment_link_url: string | null;
  created_at?: string | null;
  currency?: string | null;
  features?: any;
  is_active?: boolean | null;
  updated_at?: string | null;
}

export default function PricingPage() {
  const { user } = useUniversalAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [starting, setStarting] = useState<"monthly" | "yearly" | "lifetime" | null>(null);
  const [openingPortal, setOpeningPortal] = useState(false);
  const [couponCode, setCouponCode] = useState<string>("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState<boolean>(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [pricingPlans, setPricingPlans] = useState<PricingPlan[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(true);

  const preselectedPlan = useMemo(() => {
    const plan = typeof router.query.plan === "string" ? router.query.plan : null;
    if (plan === "premium-monthly") return "monthly";
    if (plan === "premium-yearly") return "yearly";
    if (plan === "premium") return "yearly";
    if (plan === "lifetime") return "lifetime";
    return null;
  }, [router.query.plan]) as "monthly" | "yearly" | "lifetime" | null;

  // Load pricing plans from database
  useEffect(() => {
    const loadPricingPlans = async () => {
      try {
        const { data, error } = await supabase
          .from("pricing_plans")
          .select("*")
          .in("plan_type", ["premium", "lifetime"])
          .order("price", { ascending: true });

        if (error) {
          console.error("[Pricing] Error loading plans:", error);
          toast({
            title: "Error loading pricing",
            description: "Unable to load pricing information. Please refresh the page.",
            variant: "destructive",
          });
          return;
        }

        if (data) {
          setPricingPlans(data as PricingPlan[]);
          console.log("[Pricing] ✅ Loaded plans from database:", {
            count: data.length,
            plans: data.map(p => ({
              type: p.plan_type,
              interval: p.billing_interval,
              hasPaymentLink: !!p.payment_link_url,
              hasPriceId: !!p.stripe_price_id,
              paymentLinkUrl: p.payment_link_url?.substring(0, 40) + "..."
            }))
          });
        }
      } catch (error) {
        console.error("[Pricing] Unexpected error:", error);
      } finally {
        setLoadingPlans(false);
      }
    };

    loadPricingPlans();
  }, [toast]);

  useEffect(() => {
    if (preselectedPlan) {
      const elId = `plan-${preselectedPlan}`;
      const el = document.getElementById(elId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }, [preselectedPlan]);

  // Get plan details from database
  const plans = useMemo(() => {
    const monthlyPlan = pricingPlans.find(
      (p) => p.plan_type === "premium" && p.billing_interval === "month"
    );
    const yearlyPlan = pricingPlans.find(
      (p) => p.plan_type === "premium" && p.billing_interval === "year"
    );
    const lifetimePlan = pricingPlans.find(
      (p) => p.plan_type === "premium" && p.billing_interval === "one_time"
    ) || pricingPlans.find(
      (p) => p.plan_type === "lifetime" && p.billing_interval === "one_time"
    );

    const result = {
      monthly: {
        amountUSD: monthlyPlan?.price || 29,
        stripePriceId: monthlyPlan?.stripe_price_id || null,
        paymentLinkUrl: monthlyPlan?.payment_link_url || null,
      },
      yearly: {
        amountUSD: yearlyPlan?.price || 199,
        stripePriceId: yearlyPlan?.stripe_price_id || null,
        paymentLinkUrl: yearlyPlan?.payment_link_url || null,
      },
      lifetime: {
        amountUSD: lifetimePlan?.price || 399,
        stripePriceId: lifetimePlan?.stripe_price_id || null,
        paymentLinkUrl: lifetimePlan?.payment_link_url || null,
      },
    };

    console.log("[Pricing] 📊 Plans state:", {
      loadingPlans,
      pricingPlansCount: pricingPlans.length,
      monthly: {
        found: !!monthlyPlan,
        hasPaymentLink: !!result.monthly.paymentLinkUrl,
        hasPriceId: !!result.monthly.stripePriceId,
        configured: !!(result.monthly.paymentLinkUrl || result.monthly.stripePriceId)
      },
      yearly: {
        found: !!yearlyPlan,
        hasPaymentLink: !!result.yearly.paymentLinkUrl,
        hasPriceId: !!result.yearly.stripePriceId,
        configured: !!(result.yearly.paymentLinkUrl || result.yearly.stripePriceId)
      },
      lifetime: {
        found: !!lifetimePlan,
        hasPaymentLink: !!result.lifetime.paymentLinkUrl,
        hasPriceId: !!result.lifetime.stripePriceId,
        configured: !!(result.lifetime.paymentLinkUrl || result.lifetime.stripePriceId)
      }
    });

    return result;
  }, [pricingPlans, loadingPlans]);

  const handleApplyCoupon = useCallback(async () => {
    const code = couponCode.trim();
    if (!code) {
      toast({
        title: "Enter a coupon",
        description: "Please type a coupon code before applying.",
        variant: "destructive",
      });
      return;
    }

    setApplyingCoupon(true);
    setCheckoutError(null);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);

      const res = await fetch("/api/billing/validate-coupon", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ couponCode: code }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data = (await res.json().catch(() => ({}))) as ValidateCouponResponse;

      if (!res.ok || !data.ok) {
        const message =
          !res.ok && "error" in data
            ? data.error
            : !res.ok
            ? "Failed to validate coupon."
            : (data as ValidateCouponError).error || "Invalid coupon.";
        
        toast({
          title: "Coupon not applied",
          description: message,
          variant: "destructive",
        });
        setAppliedCoupon(null);
        return;
      }

      setAppliedCoupon(code);
      toast({
        title: "Coupon applied",
        description: `Coupon "${code}" will be applied at checkout.`,
      });
    } catch (error: any) {
      console.error("[ApplyCoupon] Error:", error);
      
      if (error.name === "AbortError") {
        toast({
          title: "Coupon validation timeout",
          description: "Please try again or proceed without a coupon.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Coupon error",
          description: "Could not validate coupon. Please try again or proceed without it.",
          variant: "destructive",
        });
      }
      setAppliedCoupon(null);
    } finally {
      setApplyingCoupon(false);
    }
  }, [couponCode, toast]);

  const startCheckout = useCallback(
    async (which: "monthly" | "yearly" | "lifetime") => {
      if (!user) {
        toast({
          title: "Sign in required",
          description: "Please sign in to continue to checkout.",
          variant: "destructive",
        });
        return;
      }

      setCheckoutError(null);
      const trimmedCoupon = couponCode.trim();

      // Only enforce coupon application if user typed a coupon
      if (trimmedCoupon && trimmedCoupon !== appliedCoupon) {
        toast({
          title: "Apply your coupon first",
          description: "Click the Apply button next to the coupon field, or clear it to proceed without a coupon.",
          variant: "destructive",
        });
        return;
      }

      setStarting(which);

      try {
        const plan = which === "monthly" 
          ? plans.monthly 
          : which === "yearly" 
          ? plans.yearly 
          : plans.lifetime;

        // PRIORITY 1: Use Payment Link if available (simplest approach)
        if (plan.paymentLinkUrl) {
          console.log("[Checkout] Using Payment Link:", plan.paymentLinkUrl);
          
          toast({
            title: "Redirecting to checkout",
            description: "Opening secure Stripe checkout...",
          });

          // Small delay to ensure toast shows
          setTimeout(() => {
            window.location.href = plan.paymentLinkUrl!;
          }, 500);
          return;
        }

        // FALLBACK: Use checkout session with Price ID
        const priceId = plan.stripePriceId;

        if (!priceId) {
          setCheckoutError("This plan is not configured yet. Please contact support.");
          toast({
            title: "Billing not configured",
            description: "This plan is not configured yet. Please add either a Payment Link or Stripe Price ID in the admin dashboard.",
            variant: "destructive",
          });
          setStarting(null);
          return;
        }

        console.log("[Checkout] Using checkout session with Price ID:", priceId);

        // Add timeout to prevent indefinite hanging
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);

        const checkoutPromise = billingService.startCheckout({
          priceId,
          couponCode: appliedCoupon || undefined,
        });

        const result = await Promise.race([
          checkoutPromise,
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error("Checkout timeout")), 15000)
          ),
        ]);

        clearTimeout(timeoutId);

        if (!result.ok || !result.url) {
          console.error("[Checkout] Failed:", result);
          const errorMsg = result.error || "Unable to start checkout. Please try again.";
          setCheckoutError(errorMsg);
          toast({
            title: "Checkout failed",
            description: errorMsg,
            variant: "destructive",
          });
          setStarting(null);
          return;
        }

        console.log("[Checkout] Redirecting to:", result.url);
        
        toast({
          title: "Redirecting to Stripe",
          description: "Please wait while we redirect you to secure checkout...",
        });

        setTimeout(() => {
          window.location.href = result.url!;
        }, 500);
      } catch (error: any) {
        console.error("[Checkout] Error:", error);
        
        let errorMsg = "An unexpected error occurred. Please try again.";
        if (error.message === "Checkout timeout") {
          errorMsg = "Checkout request timed out. Please check your internet connection and try again.";
        }
        
        setCheckoutError(errorMsg);
        toast({
          title: "Checkout error",
          description: errorMsg,
          variant: "destructive",
        });
        setStarting(null);
      }
    },
    [user, toast, plans, couponCode, appliedCoupon]
  );

  const openPortal = useCallback(async () => {
    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please sign in to manage billing.",
        variant: "destructive",
      });
      return;
    }
    try {
      setOpeningPortal(true);
      const result = await billingService.openCustomerPortal();
      if (!result.ok || !result.url) {
        toast({
          title: "Portal unavailable",
          description: result.error || "Unable to open billing portal.",
          variant: "destructive",
        });
        return;
      }
      window.location.href = result.url;
    } finally {
      setOpeningPortal(false);
    }
  }, [user, toast]);

  const PriceOrNotice = ({ amount }: { amount: number | null | undefined }) => {
    if (typeof amount === "number" && Number.isFinite(amount)) {
      return <Price amountUSD={amount} />;
    }
    return <span className="text-sm text-muted-foreground">Configure in Admin</span>;
  };

  if (loadingPlans) {
    return (
      <AppLayout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center space-y-4">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-brand-primary" />
            <p className="text-muted-foreground">Loading pricing plans...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="min-h-screen">
        <div className="relative h-[42vh] md:h-[48vh] overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-brand-primary/90 via-brand-secondary/70 to-brand-primary/90 dark:from-brand-primary/70 dark:via-brand-secondary/50 dark:to-brand-primary/70"></div>
          <div className="absolute inset-0 opacity-20 pointer-events-none">
            <div className="absolute -top-16 -left-16 w-96 h-96 bg-white/20 rounded-full blur-3xl"></div>
            <div className="absolute -bottom-10 right-10 w-[28rem] h-[28rem] bg-white/10 rounded-full blur-3xl"></div>
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-black/5 via-transparent to-black/20"></div>

          <div className="relative h-full flex items-center justify-center px-4 sm:px-6 lg:px-8">
            <div className="text-center space-y-4 sm:space-y-6 max-w-3xl mx-auto z-10">
              <Badge className="bg-white/25 text-white border-0 backdrop-blur-md hover:bg-white/35 transition-all text-xs sm:text-sm px-3 sm:px-4 py-1 sm:py-1.5 shadow-lg gap-1.5">
                <Crown className="w-3 h-3 sm:w-4 sm:h-4" />
                Thrive Wealthy Life Membership
              </Badge>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white leading-tight drop-shadow-lg">
                Choose the plan that fits your transformation
              </h1>
              <p className="text-base sm:text-lg text-white/95 leading-relaxed px-4 drop-shadow">
                Unlock premium guidance, rituals, and AI-supported growth. Cancel anytime for subscriptions.
              </p>
            </div>
          </div>

          <div className="absolute bottom-0 left-0 right-0">
            <svg
              viewBox="0 0 1440 100"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full h-auto"
            >
              <path
                d="M0 100L60 90C120 80 240 60 360 50C480 40 600 40 720 45C840 50 960 60 1080 65C1200 70 1320 70 1380 70L1440 70V100H1380C1320 100 1200 100 1080 100C960 100 840 100 720 100C600 100 480 100 360 100C240 100 120 100 60 100H0Z"
                fill="currentColor"
                className="text-background"
              />
            </svg>
          </div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 -mt-10 sm:-mt-14 relative z-10 pb-16">
          {/* Global error alert */}
          {checkoutError && (
            <Alert variant="destructive" className="max-w-2xl mx-auto mb-6">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{checkoutError}</AlertDescription>
            </Alert>
          )}

          {/* Database configuration notice - FIXED validation logic */}
          {!loadingPlans && pricingPlans.length > 0 && (
            (() => {
              // Check if ALL plans are missing BOTH payment methods
              const allPlansMissingPayment = 
                (!plans.monthly.paymentLinkUrl && !plans.monthly.stripePriceId) &&
                (!plans.yearly.paymentLinkUrl && !plans.yearly.stripePriceId) &&
                (!plans.lifetime.paymentLinkUrl && !plans.lifetime.stripePriceId);
              
              // Only show alert if all plans are truly unconfigured
              return allPlansMissingPayment ? (
                <Alert className="max-w-2xl mx-auto mb-6 border-amber-500 bg-amber-50 dark:bg-amber-950">
                  <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <AlertDescription className="text-amber-800 dark:text-amber-200">
                    <strong>Admin Notice:</strong> All plans are missing payment configuration.
                    Please add Payment Links or Price IDs in the admin dashboard (Billing tab → Membership Pricing).
                  </AlertDescription>
                </Alert>
              ) : null;
            })()
          )}

          {/* Coupon input */}
          <div className="max-w-md mx-auto mb-8">
            <label className="block text-sm font-medium mb-1 text-foreground">
              Coupon code (optional)
            </label>
            <div className="flex gap-2">
              <Input
                placeholder="Enter coupon"
                value={couponCode}
                onChange={(e) => {
                  setCouponCode(e.target.value);
                  if (appliedCoupon && e.target.value.trim() !== appliedCoupon) {
                    setAppliedCoupon(null);
                  }
                  setCheckoutError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && couponCode.trim()) {
                    e.preventDefault();
                    handleApplyCoupon();
                  }
                }}
                disabled={starting !== null}
                className="flex-1"
              />
              <Button
                type="button"
                onClick={handleApplyCoupon}
                disabled={applyingCoupon || !couponCode.trim() || starting !== null}
                variant={appliedCoupon ? "outline" : "default"}
              >
                {applyingCoupon ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Applying
                  </>
                ) : appliedCoupon ? (
                  "Applied ✓"
                ) : (
                  "Apply"
                )}
              </Button>
            </div>
            {!appliedCoupon && !couponCode.trim() && (
              <p className="text-xs text-muted-foreground mt-1">
                Enter a coupon code and click Apply, or proceed without one.
              </p>
            )}
            {couponCode.trim() && !appliedCoupon && !applyingCoupon && (
              <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                Click <span className="font-semibold">Apply</span> to validate your coupon, or clear it to continue without.
              </p>
            )}
            {appliedCoupon && (
              <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">
                ✓ Coupon <span className="font-mono font-semibold">{appliedCoupon}</span> will be applied at checkout.
              </p>
            )}
          </div>

          <div className="grid gap-6 md:gap-8 grid-cols-1 md:grid-cols-3 mt-16 sm:mt-20 md:mt-24">
            {/* Monthly */}
            <Card
              id="plan-monthly"
              className="border-2 hover:shadow-2xl transition-all group"
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" className="gap-1.5">
                    <Calendar className="w-3.5 h-3.5" /> Monthly
                  </Badge>
                </div>
                <CardTitle className="text-2xl">Starter Focus</CardTitle>
                <CardDescription>Flexible access, billed monthly</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex items-end gap-1">
                  <span className="text-4xl font-extrabold tracking-tight">
                    <PriceOrNotice amount={plans.monthly.amountUSD} />
                  </span>
                  <span className="text-muted-foreground mb-1">/month</span>
                </div>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-600" /> Core libraries & daily rituals
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-600" /> Personalized recommendations
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-600" /> Progress tracking
                  </li>
                </ul>
                <Button
                  className="w-full gap-2"
                  onClick={() => startCheckout("monthly")}
                  disabled={starting !== null || (!plans.monthly.stripePriceId && !plans.monthly.paymentLinkUrl)}
                >
                  {starting === "monthly" ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Processing...
                    </>
                  ) : (!plans.monthly.stripePriceId && !plans.monthly.paymentLinkUrl) ? (
                    "Not configured"
                  ) : (
                    <>
                      Get Monthly
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Yearly */}
            <Card
              id="plan-yearly"
              className="border-2 border-brand-primary/40 shadow-xl ring-1 ring-brand-primary/20 relative overflow-visible"
            >
              <div className="absolute -top-3 right-4">
                <Badge className="bg-green-600 hover:bg-green-700 text-white shadow-lg">
                  Save vs. monthly
                </Badge>
              </div>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" className="gap-1.5">
                    <Calendar className="w-3.5 h-3.5" /> Yearly
                  </Badge>
                  <Badge className="bg-brand-primary text-white">Most Popular</Badge>
                </div>
                <CardTitle className="text-2xl">Deep Transformation</CardTitle>
                <CardDescription>Commit and save with annual billing</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex items-end gap-1">
                  <span className="text-4xl font-extrabold tracking-tight">
                    <PriceOrNotice amount={plans.yearly.amountUSD} />
                  </span>
                  <span className="text-muted-foreground mb-1">/year</span>
                </div>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-600" /> Everything in Monthly
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-600" /> Priority updates and content drops
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-600" /> Exclusive seasonal programs
                  </li>
                </ul>
                <Button
                  className="w-full gap-2 bg-gradient-to-r from-brand-primary to-brand-secondary text-white"
                  onClick={() => startCheckout("yearly")}
                  disabled={starting !== null || (!plans.yearly.stripePriceId && !plans.yearly.paymentLinkUrl)}
                >
                  {starting === "yearly" ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Processing...
                    </>
                  ) : (!plans.yearly.stripePriceId && !plans.yearly.paymentLinkUrl) ? (
                    "Not configured"
                  ) : (
                    <>
                      Get Yearly
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Lifetime */}
            <Card
              id="plan-lifetime"
              className="border-2 hover:shadow-2xl transition-all group"
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" className="gap-1.5">
                    <InfinityIcon className="w-3.5 h-3.5" /> Lifetime
                  </Badge>
                </div>
                <CardTitle className="text-2xl">Lifetime Access</CardTitle>
                <CardDescription>One-time payment, future updates included</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex items-end gap-1">
                  <span className="text-4xl font-extrabold tracking-tight">
                    <PriceOrNotice amount={plans.lifetime.amountUSD} />
                  </span>
                </div>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-600" /> All current & future content
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-600" /> No recurring fees
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-600" /> Best long-term value
                  </li>
                </ul>
                <Button
                  className="w-full gap-2"
                  onClick={() => startCheckout("lifetime")}
                  disabled={starting !== null || (!plans.lifetime.stripePriceId && !plans.lifetime.paymentLinkUrl)}
                >
                  {starting === "lifetime" ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Processing...
                    </>
                  ) : (!plans.lifetime.stripePriceId && !plans.lifetime.paymentLinkUrl) ? (
                    "Not configured"
                  ) : (
                    <>
                      Get Lifetime
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-2">
            <Card className="border-2">
              <CardContent className="p-5 flex items-center gap-3">
                <ShieldCheck className="w-6 h-6 text-green-600" />
                <div>
                  <p className="font-medium">30-day satisfaction promise</p>
                  <p className="text-sm text-muted-foreground">
                    If it's not a fit, cancel your subscription anytime.
                  </p>
                </div>
              </CardContent>
            </Card>
            <Card className="border-2">
              <CardContent className="p-5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <CreditCard className="w-6 h-6 text-brand-primary" />
                  <div>
                    <p className="font-medium">Already a customer?</p>
                    <p className="text-sm text-muted-foreground">
                      Manage payment method, invoices, and plan.
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  className="gap-2"
                  onClick={openPortal}
                  disabled={openingPortal}
                >
                  {openingPortal ? "Opening..." : "Manage billing"}
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="mt-8 text-center text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="w-4 h-4" /> Prices in CAD. Taxes may apply.
            </span>
          </div>

          {!user && (
            <div className="mt-6 text-center">
              <Link href="/login">
                <Button variant="ghost" className="text-sm">
                  Sign in to purchase
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
