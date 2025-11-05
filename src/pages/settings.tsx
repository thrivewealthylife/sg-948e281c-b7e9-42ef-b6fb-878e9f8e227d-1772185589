import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { 
  Bell,
  Globe,
  Sparkles,
  Check,
  Crown,
  Zap,
  Shield,
  CloudIcon,
  ArrowLeft,
  Settings as SettingsIcon
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/router";

export default function SettingsPage() {
  const { user, profile } = useAuth();
  const router = useRouter();
  const [notifications, setNotifications] = useState({
    affirmations: true,
    meditation: true,
    gratitude: true,
    habits: true
  });

  const [apiKey, setApiKey] = useState("");

  const plans = [
    {
      id: "free",
      name: "Free Plan",
      price: "$0",
      period: "forever",
      description: "Essential tools for your mindset journey",
      features: [
        "Daily Affirmations Library",
        "Guided Meditations (5-20min)",
        "Gratitude Journaling",
        "Progress Tracking Dashboard",
        "Community Support"
      ],
      color: "from-slate-500 to-gray-600",
      buttonText: "Current Plan",
      disabled: true
    },
    {
      id: "premium",
      name: "Premium Plan",
      price: "$9.99",
      period: "per month",
      description: "Unlock advanced features and AI-powered insights",
      badge: "Most Popular",
      badgeColor: "bg-brand-primary",
      features: [
        "Everything in Free Plan",
        "Advanced Visualization Sessions",
        "AI Journaling Insights",
        "Vision Board Creator",
        "Habit Tracker with Streaks",
        "Priority Support",
        "Ad-Free Experience",
        "Cloud Sync Across Devices"
      ],
      color: "from-brand-primary to-brand-secondary",
      buttonText: "Upgrade to Premium",
      disabled: false
    },
    {
      id: "lifetime",
      name: "Lifetime Access",
      price: "$199",
      period: "one-time payment",
      description: "Invest once, access forever",
      badge: "Best Value",
      badgeColor: "bg-amber-600",
      features: [
        "Everything in Premium",
        "Lifetime Access Forever",
        "All Future Updates Included",
        "Exclusive Content Library",
        "Early Access to New Features",
        "1-on-1 Coaching Session",
        "VIP Support Channel",
        "Unlimited Everything"
      ],
      color: "from-amber-500 to-orange-600",
      buttonText: "Get Lifetime Access",
      disabled: false
    }
  ];

  const isAdmin = profile?.role === "admin";

  return (
    <AppLayout hideTopMenu>
      <div className="p-6 pb-24 lg:pb-6 space-y-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="hover:bg-muted rounded-lg p-1 -ml-1 transition-colors"
          >
            <ArrowLeft className="w-6 h-6 text-muted-foreground hover:text-foreground transition-colors" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Settings</h1>
            <p className="text-muted-foreground text-sm mt-1">Manage your account and preferences</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {isAdmin && (
            <Card className="shadow-lg border-2 border-brand-primary/30 bg-gradient-to-br from-brand-primary/5 to-brand-secondary/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <SettingsIcon className="w-5 h-5 text-brand-primary" />
                  Admin Tools
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Manage app content, user data, and administrative settings
                </p>
                <Button
                  onClick={() => router.push("/admin/content-library")}
                  className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  Content Library Management
                </Button>
              </CardContent>
            </Card>
          )}

          <div className="lg:col-span-2 space-y-6">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="w-5 h-5" />
                  Notification Preferences
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {[
                  { key: "affirmations" as const, label: "Daily Affirmations", description: "Receive daily affirmation reminders" },
                  { key: "meditation" as const, label: "Meditation Reminders", description: "Get reminded to meditate" },
                  { key: "gratitude" as const, label: "Gratitude Prompts", description: "Evening gratitude reminders" },
                  { key: "habits" as const, label: "Habit Tracking", description: "Daily habit completion reminders" }
                ].map((item, index, array) => (
                  <div 
                    key={item.key}
                    className={`flex items-center justify-between py-3 ${
                      index < array.length - 1 ? "border-b border-border" : ""
                    }`}
                  >
                    <div className="space-y-0.5">
                      <Label className="text-base font-medium">{item.label}</Label>
                      <p className="text-sm text-muted-foreground">
                        {item.description}
                      </p>
                    </div>
                    <Switch
                      checked={notifications[item.key]}
                      onCheckedChange={(checked) =>
                        setNotifications({ ...notifications, [item.key]: checked })
                      }
                    />
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="w-5 h-5" />
                  Language & Region
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <Label>Language</Label>
                  <select className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-colors">
                    <option>English (EN)</option>
                    <option>Français (FR)</option>
                    <option>العربية (AR)</option>
                  </select>
                  <p className="text-xs text-muted-foreground">
                    Select your preferred language for the app interface
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-lg border-2 border-brand-primary/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-brand-primary" />
                  AI Integration
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <Label>OpenAI API Key (Optional)</Label>
                  <div className="flex gap-2">
                    <Input 
                      type="password" 
                      placeholder="sk-..." 
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      className="flex-1"
                    />
                    <Button className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white">
                      Save
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Enable AI-generated affirmations, meditation scripts, and journal insights. Get your API key from{" "}
                    <a 
                      href="https://platform.openai.com" 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="text-brand-primary hover:underline font-medium"
                    >
                      OpenAI Platform
                    </a>
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CloudIcon className="w-5 h-5" />
                  Backend Integration
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Your data is currently stored locally on your device. Connect a backend service to enable cloud sync, collaboration features, and secure end-to-end encryption.
                </p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <Button variant="outline" className="w-full gap-2 hover:border-brand-primary hover:text-brand-primary">
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M11.9 1.036c-4.656 0-8.102 3.988-7.543 8.656.217 1.865 1.012 3.575 2.187 4.913.366-1.115 1.028-2.08 1.912-2.798-.471-2.047-.012-4.49 1.605-6.107 1.617-1.617 4.06-2.076 6.107-1.605.718-.884 1.683-1.546 2.798-1.912C17.6 1.048 15.89.253 14.025.036c-.703-.072-1.408-.108-2.125-.108zm4.637 3.331c-1.446 0-2.917.557-4.012 1.652-2.19 2.19-2.19 5.835 0 8.024 2.19 2.19 5.835 2.19 8.024 0 2.19-2.19 2.19-5.835 0-8.024-1.095-1.095-2.566-1.652-4.012-1.652zm-12.28 3.47c-1.446 0-2.917.557-4.012 1.652-2.19 2.19-2.19 5.835 0 8.024 2.19 2.19 5.835 2.19 8.024 0 2.19-2.19 2.19-5.835 0-8.024-1.095-1.095-2.566-1.652-4.012-1.652zm16.28 7.806c-1.175 1.375-2.885 2.17-4.75 2.388-.703.072-1.408.108-2.125.108-4.656 0-8.102-3.988-7.543-8.656-.884.718-1.546 1.683-1.912 2.798 1.115.366 2.08 1.028 2.798 1.912 2.047-.471 4.49-.012 6.107 1.605 1.617 1.617 2.076 4.06 1.605 6.107.884.718 1.849 1.38 2.964 1.746.217-1.865 1.012-3.575 2.187-4.913zm-4.637 8.357c-1.446 0-2.917.557-4.012 1.652-2.19 2.19-2.19 5.835 0 8.024 2.19 2.19 5.835 2.19 8.024 0 2.19-2.19 2.19-5.835 0-8.024-1.095-1.095-2.566-1.652-4.012-1.652z"/>
                    </svg>
                    Connect Supabase
                  </Button>
                  <Button variant="outline" className="w-full gap-2 hover:border-slate-500 hover:text-slate-500">
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M3.89 15.673L6.255.461A.542.542 0 017.27.288l2.543 4.771zm16.794 3.692l-2.25-14.203-5.511 10.346a.545.545 0 01-.487.296H7.414zm-6.423-1.635L8.712 5.577 6.816 2.119 12 12.155z"/>
                    </svg>
                    Connect Firebase
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="shadow-lg border-2 border-brand-primary/30">
              <CardHeader>
                <div className="space-y-2">
                  <CardTitle>Current Plan</CardTitle>
                  <Badge className="bg-gradient-to-r from-brand-primary to-brand-secondary text-white gap-1">
                    {profile?.plan !== "free" && <Crown className="w-3 h-3" />}
                    <span className="capitalize">{profile?.plan || 'free'}</span>
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {profile?.plan === "free" ? (
                  <>
                    <p className="text-sm text-muted-foreground">
                      You're currently using the free plan with essential mindset tools.
                    </p>
                    <div className="p-3 rounded-lg bg-brand-primary/10 border border-brand-primary/20">
                      <p className="text-sm text-foreground font-medium">
                        Upgrade to unlock advanced features like AI insights, vision boards, and habit tracking.
                      </p>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    You have access to all {profile?.plan} features. Thank you for supporting Thrive Wealthy Life!
                  </p>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-lg bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border-2 border-green-200 dark:border-green-800">
              <CardContent className="p-6 space-y-3">
                <div className="flex items-start gap-3">
                  <Shield className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="font-semibold text-foreground">Your Data is Safe</h4>
                    <p className="text-xs text-muted-foreground">
                      All your personal data is stored securely on your device. Connect a backend for cloud sync and enhanced security features.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-foreground">Subscription Plans</h3>
            <Badge variant="outline" className="gap-2">
              <Zap className="w-3 h-3" />
              Compare Plans
            </Badge>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {plans.map((plan) => (
              <Card 
                key={plan.id}
                className={`shadow-lg hover:shadow-xl transition-all ${
                  (profile?.plan || 'free') === plan.id ? "ring-2 ring-brand-primary" : ""
                }`}
              >
                <CardContent className="p-6 space-y-4">
                  {plan.badge && (
                    <Badge className={`${plan.badgeColor} text-white`}>
                      {plan.badge}
                    </Badge>
                  )}
                  <div className="space-y-2">
                    <h4 className="text-xl font-bold text-foreground">{plan.name}</h4>
                    <div>
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-bold text-foreground">{plan.price}</span>
                        <span className="text-sm text-muted-foreground">/ {plan.period}</span>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">{plan.description}</p>
                  </div>

                  <ul className="space-y-2">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-start gap-2 text-sm">
                        <Check className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                        <span className="text-foreground">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <Button 
                    className={`w-full ${
                      plan.disabled 
                        ? "bg-muted text-muted-foreground cursor-not-allowed" 
                        : `bg-gradient-to-r ${plan.color} hover:opacity-90 text-white shadow-lg`
                    }`}
                    disabled={(profile?.plan || 'free') === plan.id || plan.disabled}
                  >
                    {(profile?.plan || 'free') === plan.id ? "Current Plan" : plan.buttonText}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
