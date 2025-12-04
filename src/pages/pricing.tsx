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
  Loader2,
  AlertCircle,
  Brain,
  Heart,
  Target,
  TrendingUp,
  Zap,
  Infinity as InfinityIcon,
} from "lucide-react";
import { Price } from "@/components/Price";
import { billingService } from "@/services/billingService";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";
import { useRouter } from "next/router";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";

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
  const { user, profile, loading: authLoading } = useUniversalAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [starting, setStarting] = useState<"monthly" | "yearly" | null>(null);
  const [openingPortal, setOpeningPortal] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [pricingPlans, setPricingPlans] = useState<PricingPlan[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [billingInterval, setBillingInterval] = useState<"monthly" | "yearly">("yearly");
  
  // Coupon state
  const [couponCode, setCouponCode] = useState("");
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  // ✅ RESTORED: Lifetime membership detection
  const hasLifetimeMembership = useMemo(() => {
    if (!profile) return false;
    return profile.subscription_type === "lifetime" && profile.subscription_status === "active";
  }, [profile]);

  const preselectedPlan = useMemo(() => {
    const plan = typeof router.query.plan === "string" ? router.query.plan : null;
    if (plan === "premium-monthly") return "monthly";
    if (plan === "premium-yearly") return "yearly";
    if (plan === "premium") return "yearly";
    // REMOVED: lifetime plan preselection
    return null;
  }, [router.query.plan]) as "monthly" | "yearly" | null;

  // Load pricing plans from database
  useEffect(() => {
    const loadPricingPlans = async () => {
      try {
        const { data, error } = await supabase
          .from("pricing_plans")
          .select("*")
          .eq("plan_type", "premium") // REMOVED: lifetime from query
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
    // REMOVED: lifetime plan lookup

    return {
      monthly: {
        plan: monthlyPlan,
        amountUSD: monthlyPlan?.price,
      },
      yearly: {
        plan: yearlyPlan,
        amountUSD: yearlyPlan?.price,
      },
      // REMOVED: lifetime object
    };
  }, [pricingPlans]);

  // Validate and apply coupon code
  const validateCoupon = useCallback(async () => {
    if (!couponCode.trim()) {
      setCouponError(null);
      setAppliedCoupon(null);
      return;
    }

    setValidatingCoupon(true);
    setCouponError(null);

    try {
      // Validate coupon against Stripe API
      const response = await fetch("/api/billing/validate-coupon", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          couponCode: couponCode.trim(),
          testMode: false, // Use production mode
        }),
      });

      const result = await response.json();

      if (!result.ok) {
        setCouponError(result.error || "Invalid coupon code");
        setAppliedCoupon(null);
        toast({
          title: "Invalid coupon",
          description: result.error || "This coupon code is not valid",
          variant: "destructive",
        });
      } else {
        // Store the validated coupon data INCLUDING promotion code ID
        setAppliedCoupon({
          code: result.code,
          promotionCodeId: result.promotionCodeId, // Store the promotion code ID
          type: result.type,
          percentOff: result.percentOff,
          amountOff: result.amountOff,
          currency: result.currency,
        });
        setCouponError(null);
        
        // Calculate and display discount
        const currentPlan = billingInterval === "monthly" ? plans.monthly.plan : plans.yearly.plan;
        const currentPrice = currentPlan?.price || 0;
        
        let discountAmount = 0;
        if (result.type === "percent" && result.percentOff) {
          discountAmount = (currentPrice * result.percentOff) / 100;
        } else if (result.type === "amount" && result.amountOff) {
          // Convert cents to dollars if needed
          discountAmount = result.amountOff / 100;
        }
        
        toast({
          title: "Coupon applied!",
          description: `You'll save $${discountAmount.toFixed(2)} with code "${result.code}"`,
        });
      }
    } catch (error: any) {
      console.error("[Pricing] Coupon validation error:", error);
      setCouponError("Failed to validate coupon");
      setAppliedCoupon(null);
      toast({
        title: "Validation error",
        description: "Unable to validate coupon code. Please try again.",
        variant: "destructive",
      });
    } finally {
      setValidatingCoupon(false);
    }
  }, [couponCode, billingInterval, plans, toast]);

  // Calculate final price with coupon discount
  const calculateFinalPrice = useCallback((originalPrice: number | null | undefined) => {
    if (!originalPrice || !appliedCoupon) return originalPrice;

    let discount = 0;
    
    if (appliedCoupon.type === "percent" && appliedCoupon.percentOff) {
      discount = (originalPrice * appliedCoupon.percentOff) / 100;
    } else if (appliedCoupon.type === "amount" && appliedCoupon.amountOff) {
      // Convert cents to dollars
      discount = appliedCoupon.amountOff / 100;
    }
    
    return Math.max(0, originalPrice - discount);
  }, [appliedCoupon]);

  const startCheckout = useCallback(
    async (which: "monthly" | "yearly") => { // REMOVED: lifetime from type
      // CRITICAL: Check authentication first
      if (!user) {
        toast({
          title: "Sign in required",
          description: "Please sign in or create an account to subscribe.",
          variant: "destructive",
          action: (
            <Link href={`/login?redirect=/pricing?plan=${which}`}>
              <Button>Sign In</Button>
            </Link>
          ),
        });
        return;
      }

      // CRITICAL: Verify profile exists and is fully loaded
      if (!profile || authLoading) {
        console.error("[Pricing] Profile not ready:", { hasProfile: !!profile, authLoading });
        toast({
          title: "Loading profile...",
          description: "Please wait a moment for your profile to load, then try again.",
          variant: "destructive",
        });
        return;
      }

      // Verify we have the user's email from the profile
      if (!profile.email) {
        console.error("[Pricing] Profile missing email:", profile);
        toast({
          title: "Profile incomplete",
          description: "Your profile is missing required information. Please contact support.",
          variant: "destructive",
        });
        return;
      }

      setCheckoutError(null);
      setStarting(which);

      try {
        const planDetails = which === "monthly" 
          ? plans.monthly.plan
          : plans.yearly.plan; // REMOVED: lifetime condition

        if (!planDetails) {
          throw new Error("The selected plan is not currently available. Please contact support.");
        }
        
        // SIMPLIFIED: Only premium plan type now
        const planType: "premium" = "premium";
        const billingInterval = which === "monthly" ? "month" : "year";

        console.log("[Pricing] Starting checkout:", {
          which,
          planType,
          billingInterval,
          userId: user.id,
          userEmail: user.email,
          profileEmail: profile.email,
          profileLoaded: !authLoading,
          hasCoupon: !!appliedCoupon,
          couponCode: appliedCoupon?.code,
        });

        toast({
          title: "Preparing Checkout...",
          description: "Please wait while we create your secure checkout session.",
        });

        const result = await billingService.startCheckout({ 
          planType,
          billingInterval: billingInterval as "month" | "year",
          promotionCodeId: appliedCoupon?.promotionCodeId // Pass promotion code ID instead of code string
        });

        if (result.ok) {
          if (result.url) {
            console.log("[Pricing] ✅ Checkout session created, redirecting to:", result.url.substring(0, 50) + "...");
            toast({
              title: "Redirecting to checkout",
              description: "Opening secure Stripe checkout...",
            });
            window.location.href = result.url;
          } else {
             throw new Error("Checkout session created, but no URL was returned.");
          }
        } else {
          console.error("[Pricing] Checkout failed:", result);
          throw new Error(result.error || "Failed to create checkout session.");
        }
      } catch (error: any) {
        console.error("[Pricing] Checkout error:", error);
        
        const errorMsg = error.message || "An unexpected error occurred. Please try again.";
        
        setCheckoutError(errorMsg);
        toast({
          title: "Checkout error",
          description: errorMsg,
          variant: "destructive",
        });
      } finally {
        setStarting(null);
      }
    },
    [user, profile, authLoading, toast, plans, appliedCoupon]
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
      if (result.ok) {
        window.location.href = result.url;
      } else {
        toast({
          title: "Portal unavailable",
          description: result.error || "Unable to open billing portal.",
          variant: "destructive",
        });
        return;
      }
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
      <div className="min-h-screen bg-gradient-to-b from-background via-muted/30 to-background">
        {/* Hero Section */}
        <div className="relative overflow-hidden border-b bg-gradient-to-br from-brand-primary/5 via-brand-secondary/5 to-brand-primary/5">
          <div className="absolute inset-0 opacity-20 pointer-events-none">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-primary rounded-full blur-3xl"></div>
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-brand-secondary rounded-full blur-3xl"></div>
          </div>

          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 relative z-10">
            <div className="text-center space-y-6 max-w-4xl mx-auto">
              <Badge className="bg-gradient-to-r from-brand-primary to-brand-secondary text-white border-0 px-6 py-2 text-base">
                <Crown className="w-4 h-4 mr-2" />
                Transform Your Life
              </Badge>
              <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold bg-gradient-to-r from-brand-primary via-brand-secondary to-brand-primary bg-clip-text text-transparent leading-tight">
                One Membership.<br />Every Dimension Activated.
              </h1>
              <p className="text-lg sm:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                Join thousands mastering their minds, aligning with opportunity, and unlocking their full potential through our proven 6-pillar system.
              </p>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          {/* RESTORED: Lifetime member notice */}
          {hasLifetimeMembership && (
            <Card className="max-w-4xl mx-auto mb-8 border-2 border-brand-primary bg-gradient-to-r from-brand-primary/10 via-brand-secondary/10 to-brand-primary/10">
              <CardContent className="p-8">
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center">
                      <InfinityIcon className="w-8 h-8 text-white" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold flex items-center gap-2">
                        <Crown className="w-6 h-6 text-brand-primary" />
                        Lifetime Member
                      </h3>
                      <p className="text-muted-foreground">
                        You have unlimited access to all TWL features forever
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    className="gap-2"
                    onClick={openPortal}
                    disabled={openingPortal}
                  >
                    <CreditCard className="w-4 h-4" />
                    {openingPortal ? "Opening..." : "Manage Billing"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Global error alert */}
          {checkoutError && (
            <Alert variant="destructive" className="max-w-4xl mx-auto mb-8">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{checkoutError}</AlertDescription>
            </Alert>
          )}

          {/* Main Pricing Layout - SIMPLIFIED (No Lifetime Card) */}
          <div className="max-w-7xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-start">
              {/* LEFT: Features Block */}
              <div className="space-y-8">
                <div>
                  <h2 className="text-3xl font-bold mb-4">What's Included</h2>
                  <p className="text-muted-foreground text-lg">
                    Everything you need to thrive in life, work, and relationships
                  </p>
                </div>

                <div className="space-y-6">
                  {/* Feature List */}
                  <div className="flex items-start gap-4 p-4 rounded-lg bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-950/20 dark:to-cyan-950/20 border border-blue-200 dark:border-blue-800">
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                      <Brain className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg mb-1">TWL AI Coach</h3>
                      <p className="text-sm text-muted-foreground">
                        Your personal AI-powered transformation guide, available 24/7 to help you navigate life's challenges and unlock your potential
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-4 rounded-lg bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 border border-purple-200 dark:border-purple-800">
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                      <Target className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg mb-1">6 Core Pillars System</h3>
                      <p className="text-sm text-muted-foreground">
                        Master Your Mind, Align with Opportunity, Emotional Liberation, Belief System Reprogramming, Vibrational Alignment, Quantum Manifestation
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-4 rounded-lg bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20 border border-amber-200 dark:border-amber-800">
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center">
                      <Heart className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg mb-1">Daily Coaching & Rituals</h3>
                      <p className="text-sm text-muted-foreground">
                        Personalized morning routines, guided meditations, affirmations, and transformational exercises tailored to your journey
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-4 rounded-lg bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border border-green-200 dark:border-green-800">
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center">
                      <TrendingUp className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg mb-1">Progress Tracking</h3>
                      <p className="text-sm text-muted-foreground">
                        Visual insights, habit streaks, milestone celebrations, and detailed analytics to keep you motivated and on track
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-4 rounded-lg bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-950/20 dark:to-violet-950/20 border border-indigo-200 dark:border-indigo-800">
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center">
                      <Zap className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg mb-1">Premium Content Library</h3>
                      <p className="text-sm text-muted-foreground">
                        Unlimited access to guided meditations, visualizations, masterclasses, and exclusive workshops from world-renowned teachers
                      </p>
                    </div>
                  </div>
                </div>

                {/* Trust Badges */}
                <div className="grid grid-cols-2 gap-4 pt-6">
                  <div className="text-center p-4 rounded-lg bg-muted/50">
                    <p className="text-2xl font-bold text-brand-primary">10,000+</p>
                    <p className="text-sm text-muted-foreground">Active Members</p>
                  </div>
                  <div className="text-center p-4 rounded-lg bg-muted/50">
                    <p className="text-2xl font-bold text-brand-primary">4.9/5</p>
                    <p className="text-sm text-muted-foreground">Member Rating</p>
                  </div>
                </div>
              </div>

              {/* RIGHT: Pricing Options with Tabs (Monthly/Yearly Only) */}
              <div className="space-y-6">
                <Card className="border-2 border-brand-primary/30 shadow-2xl">
                  <CardHeader className="space-y-6">
                    <div className="text-center space-y-2">
                      <Badge className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 text-base">
                        Limited Time Offer
                      </Badge>
                      <CardTitle className="text-2xl sm:text-3xl">Choose Your Plan</CardTitle>
                      <CardDescription className="text-base">
                        Cancel anytime. No hidden fees.
                      </CardDescription>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-6">
                    {/* Monthly/Yearly Tabs */}
                    <Tabs value={billingInterval} onValueChange={(value) => setBillingInterval(value as "monthly" | "yearly")} className="w-full">
                      <TabsList className="grid w-full grid-cols-2 h-12">
                        <TabsTrigger value="monthly" className="text-base">
                          Monthly
                        </TabsTrigger>
                        <TabsTrigger value="yearly" className="text-base relative">
                          Yearly
                          <Badge className="ml-2 bg-green-600 text-white text-xs px-2 py-0.5">
                            Save 50%
                          </Badge>
                        </TabsTrigger>
                      </TabsList>

                      <TabsContent value="monthly" className="space-y-6 mt-6">
                        <div className="text-center space-y-4">
                          <div>
                            <div className="flex items-baseline justify-center gap-2">
                              {appliedCoupon ? (
                                <>
                                  <span className="text-3xl font-bold line-through text-muted-foreground">
                                    <PriceOrNotice amount={plans.monthly.amountUSD} />
                                  </span>
                                  <span className="text-5xl font-bold text-green-600">
                                    <PriceOrNotice amount={calculateFinalPrice(plans.monthly.amountUSD)} />
                                  </span>
                                </>
                              ) : (
                                <span className="text-5xl font-bold">
                                  <PriceOrNotice amount={plans.monthly.amountUSD} />
                                </span>
                              )}
                              <span className="text-2xl text-muted-foreground">/month</span>
                            </div>
                            <p className="text-sm text-muted-foreground mt-2">
                              Billed monthly • Cancel anytime
                            </p>
                          </div>

                          {/* Coupon Input Section */}
                          <div className="max-w-sm mx-auto space-y-3">
                            <div className="flex gap-2">
                              <Input
                                type="text"
                                placeholder="Enter coupon code"
                                value={couponCode}
                                onChange={(e) => {
                                  setCouponCode(e.target.value.toUpperCase());
                                  setCouponError(null);
                                  setAppliedCoupon(null);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    validateCoupon();
                                  }
                                }}
                                className={`flex-1 ${appliedCoupon ? "border-green-500" : couponError ? "border-destructive" : ""}`}
                                disabled={validatingCoupon}
                              />
                              <Button
                                type="button"
                                variant="outline"
                                onClick={validateCoupon}
                                disabled={!couponCode.trim() || validatingCoupon}
                                className="px-6"
                              >
                                {validatingCoupon ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  "Apply"
                                )}
                              </Button>
                            </div>
                            
                            {couponError && (
                              <p className="text-sm text-destructive flex items-center gap-2">
                                <AlertCircle className="w-4 h-4" />
                                {couponError}
                              </p>
                            )}
                            
                            {appliedCoupon && (
                              <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg">
                                <div className="flex items-center gap-2 text-sm text-green-700 dark:text-green-400">
                                  <Check className="w-4 h-4" />
                                  <span>Coupon "{appliedCoupon.code}" applied</span>
                                </div>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setAppliedCoupon(null);
                                    setCouponCode("");
                                  }}
                                  className="h-6 px-2 text-xs"
                                >
                                  Remove
                                </Button>
                              </div>
                            )}
                          </div>

                          <ul className="space-y-3 text-left max-w-sm mx-auto">
                            <li className="flex items-center gap-3">
                              <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
                              <span className="text-sm">Full access to TWL AI Coach</span>
                            </li>
                            <li className="flex items-center gap-3">
                              <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
                              <span className="text-sm">All 6 transformation pillars</span>
                            </li>
                            <li className="flex items-center gap-3">
                              <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
                              <span className="text-sm">Daily coaching & rituals</span>
                            </li>
                            <li className="flex items-center gap-3">
                              <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
                              <span className="text-sm">Premium content library</span>
                            </li>
                            <li className="flex items-center gap-3">
                              <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
                              <span className="text-sm">Progress tracking & analytics</span>
                            </li>
                          </ul>

                          <Button
                            size="lg"
                            className="w-full h-14 text-lg gap-2"
                            onClick={() => startCheckout("monthly")}
                            disabled={starting !== null || !plans.monthly.plan}
                          >
                            {starting === "monthly" ? (
                              <>
                                <Loader2 className="w-5 h-5 animate-spin" />
                                Processing...
                              </>
                            ) : !plans.monthly.plan ? (
                              "Not available"
                            ) : (
                              <>
                                Start Monthly Plan
                                <ArrowRight className="w-5 h-5" />
                              </>
                            )}
                          </Button>
                        </div>
                      </TabsContent>

                      <TabsContent value="yearly" className="space-y-6 mt-6">
                        <div className="text-center space-y-4">
                          <div>
                            <div className="flex items-baseline justify-center gap-2">
                              {appliedCoupon ? (
                                <>
                                  <span className="text-3xl font-bold line-through text-muted-foreground">
                                    <PriceOrNotice amount={plans.yearly.amountUSD} />
                                  </span>
                                  <span className="text-5xl font-bold text-green-600">
                                    <PriceOrNotice amount={calculateFinalPrice(plans.yearly.amountUSD)} />
                                  </span>
                                </>
                              ) : (
                                <span className="text-5xl font-bold">
                                  <PriceOrNotice amount={plans.yearly.amountUSD} />
                                </span>
                              )}
                              <span className="text-2xl text-muted-foreground">/year</span>
                            </div>
                            <p className="text-sm text-green-600 font-medium mt-2">
                              {plans.monthly.amountUSD && plans.yearly.amountUSD ? 
                                `Save $${((plans.monthly.amountUSD * 12) - plans.yearly.amountUSD).toFixed(0)} vs monthly`
                                : "Best Value"
                              }
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {plans.yearly.amountUSD ? 
                                `That's just ${(plans.yearly.amountUSD / 12).toFixed(2)}/month • Billed annually`
                                : "Billed annually"
                              }
                            </p>
                          </div>

                          {/* Coupon Input Section */}
                          <div className="max-w-sm mx-auto space-y-3">
                            <div className="flex gap-2">
                              <Input
                                type="text"
                                placeholder="Enter coupon code"
                                value={couponCode}
                                onChange={(e) => {
                                  setCouponCode(e.target.value.toUpperCase());
                                  setCouponError(null);
                                  setAppliedCoupon(null);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    validateCoupon();
                                  }
                                }}
                                className={`flex-1 ${appliedCoupon ? "border-green-500" : couponError ? "border-destructive" : ""}`}
                                disabled={validatingCoupon}
                              />
                              <Button
                                type="button"
                                variant="outline"
                                onClick={validateCoupon}
                                disabled={!couponCode.trim() || validatingCoupon}
                                className="px-6"
                              >
                                {validatingCoupon ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  "Apply"
                                )}
                              </Button>
                            </div>
                            
                            {couponError && (
                              <p className="text-sm text-destructive flex items-center gap-2">
                                <AlertCircle className="w-4 h-4" />
                                {couponError}
                              </p>
                            )}
                            
                            {appliedCoupon && (
                              <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg">
                                <div className="flex items-center gap-2 text-sm text-green-700 dark:text-green-400">
                                  <Check className="w-4 h-4" />
                                  <span>Coupon "{appliedCoupon.code}" applied</span>
                                </div>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setAppliedCoupon(null);
                                    setCouponCode("");
                                  }}
                                  className="h-6 px-2 text-xs"
                                >
                                  Remove
                                </Button>
                              </div>
                            )}
                          </div>

                          <ul className="space-y-3 text-left max-w-sm mx-auto">
                            <li className="flex items-center gap-3">
                              <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
                              <span className="text-sm font-medium">Everything in Monthly, plus:</span>
                            </li>
                            <li className="flex items-center gap-3">
                              <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
                              <span className="text-sm">Priority customer support</span>
                            </li>
                            <li className="flex items-center gap-3">
                              <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
                              <span className="text-sm">Exclusive quarterly workshops</span>
                            </li>
                            <li className="flex items-center gap-3">
                              <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
                              <span className="text-sm">Early access to new features</span>
                            </li>
                            <li className="flex items-center gap-3">
                              <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
                              <span className="text-sm">Best value - save 50%</span>
                            </li>
                          </ul>

                          <Button
                            size="lg"
                            className="w-full h-14 text-lg gap-2 bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90"
                            onClick={() => startCheckout("yearly")}
                            disabled={starting !== null || !plans.yearly.plan}
                          >
                            {starting === "yearly" ? (
                              <>
                                <Loader2 className="w-5 h-5 animate-spin" />
                                Processing...
                              </>
                            ) : !plans.yearly.plan ? (
                              "Not available"
                            ) : (
                              <>
                                Start Yearly Plan
                                <ArrowRight className="w-5 h-5" />
                              </>
                            )}
                          </Button>
                        </div>
                      </TabsContent>
                    </Tabs>

                    {/* Trust Badges */}
                    <div className="flex items-center justify-center gap-6 pt-4 border-t text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-green-600" />
                        <span>Secure Payment</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-brand-primary" />
                        <span>Instant Access</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* REMOVED: Lifetime Option Card - handled in Stripe now */}
              </div>
            </div>
          </div>

          {/* Bottom CTAs */}
          <div className="max-w-4xl mx-auto mt-16 space-y-6">
            <div className="grid md:grid-cols-2 gap-4">
              <Card className="border-2">
                <CardContent className="p-6 flex items-center gap-4">
                  <ShieldCheck className="w-8 h-8 text-green-600 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-lg">30-Day Guarantee</p>
                    <p className="text-sm text-muted-foreground">
                      Not satisfied? Get a full refund, no questions asked.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-2">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <CreditCard className="w-8 h-8 text-brand-primary flex-shrink-0" />
                      <div>
                        <p className="font-medium text-lg">Have a subscription?</p>
                        <p className="text-sm text-muted-foreground">
                          Manage billing and invoices
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      className="gap-2 whitespace-nowrap"
                      onClick={openPortal}
                      disabled={openingPortal}
                    >
                      {openingPortal ? "Opening..." : "Manage"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="text-center text-sm text-muted-foreground">
              <div className="flex items-center justify-center gap-2">
                <Sparkles className="w-4 h-4" />
                <span>Prices in CAD. Taxes may apply based on your location.</span>
              </div>
            </div>

            {!user && (
              <div className="text-center">
                <Link href="/login">
                  <Button variant="ghost" className="text-sm">
                    Already have an account? Sign in
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
