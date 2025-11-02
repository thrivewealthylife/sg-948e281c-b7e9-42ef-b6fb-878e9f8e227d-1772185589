
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Navigation } from "@/components/Navigation";
import { 
  Settings as SettingsIcon, 
  Bell,
  Globe,
  Lock,
  CreditCard,
  Sparkles,
  Check
} from "lucide-react";

export default function SettingsPage() {
  const [notifications, setNotifications] = useState({
    affirmations: true,
    meditation: true,
    gratitude: true,
    habits: true
  });

  const [apiKey, setApiKey] = useState("");

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-gray-50 to-zinc-50 dark:from-slate-950 dark:via-gray-950 dark:to-slate-900">
      <Navigation 
        title="Settings" 
        icon={<div className="w-8 h-8 rounded-xl bg-gradient-to-br from-slate-400 to-gray-500 flex items-center justify-center shadow-lg">
          <SettingsIcon className="w-5 h-5 text-white" />
        </div>}
      />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
              App Settings
            </h2>
            <p className="text-slate-600 dark:text-slate-300">
              Customize your Thrive Wealthy Life experience
            </p>
          </div>

          <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5" />
                Notifications
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between py-3 border-b border-slate-100 dark:border-slate-800">
                <div className="space-y-1">
                  <Label className="text-base">Daily Affirmations</Label>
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
              <div className="flex items-center justify-between py-3 border-b border-slate-100 dark:border-slate-800">
                <div className="space-y-1">
                  <Label className="text-base">Meditation Reminders</Label>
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
              <div className="flex items-center justify-between py-3 border-b border-slate-100 dark:border-slate-800">
                <div className="space-y-1">
                  <Label className="text-base">Gratitude Prompts</Label>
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
              <div className="flex items-center justify-between py-3">
                <div className="space-y-1">
                  <Label className="text-base">Habit Tracking</Label>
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

          <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="w-5 h-5" />
                Language & Region
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Language</Label>
                <select className="w-full px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white">
                  <option>English (EN)</option>
                  <option>Français (FR)</option>
                  <option>العربية (AR)</option>
                </select>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Select your preferred language for the app interface
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5" />
                AI Integration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>OpenAI API Key</Label>
                <div className="flex gap-2">
                  <Input 
                    type="password" 
                    placeholder="sk-..." 
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                  />
                  <Button className="bg-indigo-600 hover:bg-indigo-700">
                    Save
                  </Button>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Required for AI-generated affirmations, meditation scripts, and journal insights. Get your API key from <a href="https://platform.openai.com" target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline">OpenAI Platform</a>
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Subscription Plans
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 rounded-lg bg-slate-100 dark:bg-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-slate-900 dark:text-white">Current Plan: Free</p>
                  <Badge variant="outline">Active</Badge>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Basic features with localStorage data storage
                </p>
              </div>
              
              <div className="grid md:grid-cols-2 gap-4">
                <div className="p-5 rounded-lg border-2 border-indigo-200 dark:border-indigo-800 space-y-3 bg-white dark:bg-slate-800">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-lg text-slate-900 dark:text-white">Premium</p>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-indigo-600">$9.99</p>
                      <p className="text-xs text-slate-500">per month</p>
                    </div>
                  </div>
                  <ul className="text-sm text-slate-600 dark:text-slate-400 space-y-2">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-green-500" />
                      Cloud sync across devices
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-green-500" />
                      Unlimited AI generations
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-green-500" />
                      Advanced analytics dashboard
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-green-500" />
                      Premium meditation content
                    </li>
                  </ul>
                  <Button className="w-full bg-indigo-600 hover:bg-indigo-700 shadow-lg">
                    Upgrade to Premium
                  </Button>
                </div>

                <div className="p-5 rounded-lg border-2 border-amber-200 dark:border-amber-800 space-y-3 bg-gradient-to-br from-amber-50 to-yellow-50 dark:from-amber-950/20 dark:to-yellow-950/20">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="font-semibold text-lg text-slate-900 dark:text-white">Lifetime</p>
                      <Badge className="bg-amber-600">Best Value</Badge>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-amber-600">$199</p>
                      <p className="text-xs text-slate-500">one-time</p>
                    </div>
                  </div>
                  <ul className="text-sm text-slate-600 dark:text-slate-400 space-y-2">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-green-500" />
                      All Premium features
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-green-500" />
                      One-time payment forever
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-green-500" />
                      Priority support
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-green-500" />
                      Early access to features
                    </li>
                  </ul>
                  <Button className="w-full bg-amber-600 hover:bg-amber-700 shadow-lg">
                    Get Lifetime Access
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="w-5 h-5" />
                Privacy & Security
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Your data is currently stored locally on your device. To enable cloud sync, collaboration features, and end-to-end encryption, connect a backend service.
              </p>
              <div className="grid md:grid-cols-2 gap-3">
                <Button variant="outline" className="w-full hover:bg-purple-50 dark:hover:bg-purple-950/20">
                  <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 0C5.373 0 0 5.373 0 12c0 5.302 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.605-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.295 24 12c0-6.627-5.373-12-12-12"/>
                  </svg>
                  Connect Supabase
                </Button>
                <Button variant="outline" className="w-full hover:bg-orange-50 dark:hover:bg-orange-950/20">
                  <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M3.89 15.673L6.255.461A.542.542 0 017.27.288l2.543 4.771zm16.794 3.692l-2.25-14.203-5.511 10.346a.545.545 0 01-.487.296H7.414zm-6.423-1.635L8.712 5.577 6.816 2.119 12 12.155z"/>
                  </svg>
                  Connect Firebase
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
