import { useMemo } from "react";
import { useRouter } from "next/router";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Calendar,
  Infinity as InfinityIcon,
  Heart,
  Star,
  Trophy,
  Target } from
"lucide-react";
import Link from "next/link";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { useEffect, useState, useRef } from "react";

export default function ThankYouPage() {
  const router = useRouter();
  const { user, profile, loading: isAuthLoading, refreshProfile } = useUniversalAuth();
  // State to track if we are polling for updates
  const [isCheckingSubscription, setIsCheckingSubscription] = useState(false);
  const attemptsRef = useRef(0);
  const maxAttempts = 15; // Check for 30 seconds (15 * 2s)

  // 🔥 CRITICAL: Poll for profile updates after checkout
  // The webhook might take a few seconds to process, so we poll until we see the plan update
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    const pollForProfileUpdate = async () => {
      if (!user || isAuthLoading) return;
      
      // If we already have a paid plan, stop polling
      if (profile?.plan === "premium" || profile?.plan === "lifetime") {
        console.log("[Thank You] ✅ User has paid plan:", profile.plan);
        setIsCheckingSubscription(false);
        return;
      }

      // Stop if we exceeded max attempts
      if (attemptsRef.current >= maxAttempts) {
        console.log("[Thank You] 🛑 Max polling attempts reached");
        setIsCheckingSubscription(false);
        return;
      }

      setIsCheckingSubscription(true);
      attemptsRef.current++;
      console.log(`[Thank You] 🔄 Polling for subscription update... (Attempt ${attemptsRef.current}/${maxAttempts})`);

      try {
        await refreshProfile();
      } catch (error) {
        console.error("[Thank You] Failed to refresh profile:", error);
      }

      // Schedule next check
      timeoutId = setTimeout(pollForProfileUpdate, 2000);
    };

    // Start polling if user is logged in and still on free plan
    if (user && !isAuthLoading && profile?.plan !== "premium" && profile?.plan !== "lifetime") {
      pollForProfileUpdate();
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [user, isAuthLoading, profile?.plan, refreshProfile]);

  const planDetails = useMemo(() => {
    const plan = profile?.plan;
    if (plan === "premium") {
      return {
        name: "Premium Membership",
        icon: Calendar,
        color: "text-purple-600",
        bgColor: "bg-purple-50 dark:bg-purple-950/30",
        description: "Recurring access to all premium features"
      };
    } else if (plan === "lifetime") {
      return {
        name: "Lifetime Access",
        icon: InfinityIcon,
        color: "text-amber-600",
        bgColor: "bg-amber-50 dark:bg-amber-950/30",
        description: "Unlimited access forever"
      };
    }
    return null;
  }, [profile?.plan]);

  const nextSteps = [
  {
    icon: Target,
    title: "Complete Your Onboarding",
    description: "Set your intentions and personalize your journey",
    action: "Start Onboarding",
    href: "/onboarding",
    color: "text-blue-600",
    bgColor: "bg-blue-50 dark:bg-blue-950/30"
  },
  {
    icon: Star,
    title: "Explore the 6 Pillars",
    description: "Discover transformative practices across all dimensions",
    action: "View Pillars",
    href: "/pillars",
    color: "text-green-600",
    bgColor: "bg-green-50 dark:bg-green-950/30"
  },
  {
    icon: Heart,
    title: "Start Your Daily Practice",
    description: "Begin with today's personalized recommendations",
    action: "Go to Today",
    href: "/today",
    color: "text-rose-600",
    bgColor: "bg-rose-50 dark:bg-rose-950/30"
  },
  {
    icon: Trophy,
    title: "Meet Your AI Coach",
    description: "Get personalized guidance and support anytime",
    action: "Chat with Coach",
    href: "/ai-coach",
    color: "text-indigo-600",
    bgColor: "bg-indigo-50 dark:bg-indigo-950/30"
  }];


  if (!user && !isAuthLoading) {
    return (
      <AppLayout>
        <div className="min-h-screen flex items-center justify-center px-4">
          <Card className="max-w-md w-full">
            <CardContent className="pt-6 text-center space-y-4">
              <p className="text-muted-foreground">Please sign in to view your subscription details.</p>
              <Link href="/login">
                <Button>Sign In</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </AppLayout>);
  }

  if (isAuthLoading || !profile) {
    return (
      <AppLayout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-primary"></div>
        </div>
      </AppLayout>);
  }

  return (
    <AppLayout>
      <div className="min-h-screen">
        <div className="relative h-[50vh] overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/90 via-teal-400/80 to-cyan-500/90 dark:from-emerald-600/70 dark:via-teal-500/60 dark:to-cyan-600/70"></div>
          <div className="absolute inset-0 opacity-25 pointer-events-none">
            <div className="absolute top-0 left-1/4 w-96 h-96 bg-white/30 rounded-full blur-3xl animate-pulse"></div>
            <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-white/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "1s" }}></div>
          </div>
          
          <div className="relative h-full flex items-center justify-center px-4 sm:px-6 lg:px-8">
            <div className="text-center space-y-6 max-w-3xl mx-auto z-10">
              <div className="flex justify-center">
                <div className="relative">
                  <div className="absolute inset-0 bg-white/30 rounded-full blur-xl animate-pulse"></div>
                  <CheckCircle2 className="w-20 h-20 text-white relative z-10 drop-shadow-lg" />
                </div>
              </div>
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-white leading-tight drop-shadow-lg">
                Welcome to Your<br />Transformation Journey
              </h1>
            </div>
          </div>

          <div className="absolute bottom-0 left-0 right-0">
            <svg viewBox="0 0 1440 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto">
              <path d="M0 100L60 85C120 70 240 40 360 30C480 20 600 30 720 40C840 50 960 60 1080 65C1200 70 1320 70 1380 70L1440 70V100H1380C1320 100 1200 100 1080 100C960 100 840 100 720 100C600 100 480 100 360 100C240 100 120 100 60 100H0Z" fill="currentColor" className="text-background" />
            </svg>
          </div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-16 relative z-10">
          <div className="max-w-2xl mx-auto text-center mb-12">
            <p className="text-xl sm:text-2xl font-semibold text-foreground leading-relaxed">
              Thank you for subscribing! Your journey to a thriving, wealthy life begins now.
            </p>
            {isCheckingSubscription && (
              <div className="mt-4 flex items-center justify-center gap-2 text-muted-foreground animate-pulse">
                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                <span className="text-sm">Verifying subscription status...</span>
              </div>
            )}
          </div>

          {planDetails &&
          <Card className="max-w-2xl mx-auto mb-12 border-2 shadow-xl">
              <CardContent className="p-8">
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-xl ${planDetails.bgColor}`}>
                    <planDetails.icon className={`w-8 h-8 ${planDetails.color}`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h2 className="text-2xl font-bold">{planDetails.name}</h2>
                      <Badge className="bg-green-600 text-white">Active</Badge>
                    </div>
                    <p className="text-muted-foreground mb-4">{planDetails.description}</p>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Sparkles className="w-4 h-4" />
                      <span>Full access to all premium features and content</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          }

          <div className="max-w-4xl mx-auto mb-12 text-center">
            <h2 className="text-3xl font-bold mb-4">What Happens Next?</h2>
            <p className="text-lg text-muted-foreground">
              Let's get you started on your transformation journey with these essential steps
            </p>
          </div>

          <div className="max-w-4xl mx-auto grid gap-6 md:grid-cols-2 mb-12">
            {nextSteps.map((step, index) =>
            <Card key={index} className="border-2 hover:shadow-lg transition-all group">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4 mb-4">
                    <div className={`p-3 rounded-xl ${step.bgColor} group-hover:scale-110 transition-transform`}>
                      <step.icon className={`w-6 h-6 ${step.color}`} />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-bold mb-2">{step.title}</h3>
                      <p className="text-sm text-muted-foreground mb-4">{step.description}</p>
                      <Link href={step.href}>
                        <Button className="gap-2 w-full sm:w-auto">
                          {step.action}
                          <ArrowRight className="w-4 h-4" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          <Card className="max-w-2xl mx-auto border-2 bg-gradient-to-br from-brand-primary/5 to-brand-secondary/5 dark:from-brand-primary/10 dark:to-brand-secondary/10">
            <CardContent className="p-8 text-center">
              <div className="flex justify-center mb-4">
                <Heart className="w-12 h-12 text-rose-500" />
              </div>
              <h3 className="text-2xl font-bold mb-3">A Heartfelt Thank You</h3>
              <p className="text-muted-foreground mb-6 leading-relaxed">
                We're honored to be part of your journey. Every step you take here is a step toward the life you deserve. 
                Our entire team is dedicated to supporting your growth and transformation.
              </p>
              <p className="text-sm text-muted-foreground italic">
                "The journey of a thousand miles begins with a single step." - Lao Tzu
              </p>
            </CardContent>
          </Card>

          <div className="max-w-2xl mx-auto mt-8 text-center">
            <p className="text-sm text-muted-foreground mb-4">
              Need help getting started? Visit our{" "}
              <Link href="/help" className="text-brand-primary hover:underline">
                Help Center
              </Link>{" "}
              or contact support anytime.
            </p>
          </div>
        </div>
      </div>
    </AppLayout>);

}
