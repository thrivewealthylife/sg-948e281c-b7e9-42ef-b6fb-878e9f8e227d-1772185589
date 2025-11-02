
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { 
  Settings as SettingsIcon, 
  Home,
  Bell,
  Globe,
  Lock,
  CreditCard,
  Sparkles
} from "lucide-react";

export default function SettingsPage() {
  const [notifications, setNotifications] = useState({
    affirmations: true,
    meditation: true,
    gratitude: true,
    habits: true
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-gray-50 to-zinc-50 dark:from-slate-950 dark:via-gray-950 dark:to-slate-900">
      <header className="border-b border-white/20 bg-white/50 dark:bg-slate-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon">
                <Home className="w-5 h-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <SettingsIcon className="w-6 h-6 text-slate-600" />
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">Settings</h1>
            </div>
          </div>
          <ThemeSwitch />
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5" />
                Notifications
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label>Daily Affirmations</Label>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Receive daily affirmation reminders
                  </p>
                </div>
                <Switch
                  checked={notifications.affirmations}
                  onCheckedChange={(checked) =>
                    setNotifications({ ...notifications, affirmations: checked })
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label>Meditation Reminders</Label>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Get reminded to meditate
                  </p>
                </div>
                <Switch
                  checked={notifications.meditation}
                  onCheckedChange={(checked) =>
                    setNotifications({ ...notifications, meditation: checked })
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label>Gratitude Prompts</Label>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Evening gratitude reminders
                  </p>
                </div>
                <Switch
                  checked={notifications.gratitude}
                  onCheckedChange={(checked) =>
                    setNotifications({ ...notifications, gratitude: checked })
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label>Habit Tracking</Label>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Daily habit completion reminders
                  </p>
                </div>
                <Switch
                  checked={notifications.habits}
                  onCheckedChange={(checked) =>
                    setNotifications({ ...notifications, habits: checked })
                  }
                />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="w-5 h-5" />
                Language & Region
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Language</Label>
                <select className="w-full px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                  <option>English</option>
                  <option>Français</option>
                  <option>العربية</option>
                </select>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5" />
                AI Integration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>OpenAI API Key</Label>
                <Input type="password" placeholder="sk-..." />
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Required for AI-generated affirmations, meditation scripts, and journal insights
                </p>
              </div>
              <Button className="w-full">
                Save API Key
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Subscription
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 rounded-lg bg-slate-100 dark:bg-slate-800 space-y-2">
                <p className="font-semibold text-slate-900 dark:text-white">Free Plan</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Basic features with localStorage data storage
                </p>
              </div>
              <div className="space-y-3">
                <div className="p-4 rounded-lg border-2 border-indigo-200 dark:border-indigo-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-slate-900 dark:text-white">Premium Plan</p>
                    <p className="text-lg font-bold text-indigo-600">$9.99/mo</p>
                  </div>
                  <ul className="text-sm text-slate-600 dark:text-slate-400 space-y-1">
                    <li>✓ Cloud sync across devices</li>
                    <li>✓ Unlimited AI generations</li>
                    <li>✓ Advanced analytics</li>
                    <li>✓ Premium meditation content</li>
                  </ul>
                  <Button className="w-full bg-indigo-600 hover:bg-indigo-700">
                    Upgrade to Premium
                  </Button>
                </div>
                <div className="p-4 rounded-lg border-2 border-amber-200 dark:border-amber-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-slate-900 dark:text-white">Lifetime Access</p>
                    <p className="text-lg font-bold text-amber-600">$199</p>
                  </div>
                  <ul className="text-sm text-slate-600 dark:text-slate-400 space-y-1">
                    <li>✓ All Premium features</li>
                    <li>✓ One-time payment</li>
                    <li>✓ Priority support</li>
                    <li>✓ Early access to new features</li>
                  </ul>
                  <Button className="w-full bg-amber-600 hover:bg-amber-700">
                    Get Lifetime Access
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="w-5 h-5" />
                Privacy & Security
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Your data is stored locally on your device. Connect a backend service (Supabase or Firebase) for cloud sync and end-to-end encryption.
              </p>
              <Button variant="outline" className="w-full">
                Connect Backend
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
