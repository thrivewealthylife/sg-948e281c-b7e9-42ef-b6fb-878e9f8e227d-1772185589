import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  HelpCircle, 
  Search,
  MessageCircle,
  BookOpen,
  Video,
  Mail,
  Phone,
  ChevronRight,
  ExternalLink,
  ArrowLeft
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";

const faqCategories = [
  {
    title: "Getting Started",
    icon: BookOpen,
    questions: [
      {
        question: "How do I create my first program?",
        answer: "Navigate to the Explore page, browse available programs, and click 'Start Program' on any program that interests you. Free programs are immediately accessible."
      },
      {
        question: "What's included in the free plan?",
        answer: "The free plan includes unlimited access to affirmations, basic meditation sessions, gratitude journaling, and the TWL AI Coach with limited queries per day."
      },
      {
        question: "How do I upgrade to Premium?",
        answer: "Go to Settings > Billing and select the Premium plan. You'll get access to all advanced programs, unlimited AI coach access, vision boards, and habit tracking."
      }
    ]
  },
  {
    title: "Using Features",
    icon: Video,
    questions: [
      {
        question: "How does the AI Coach work?",
        answer: "The TWL AI Coach is powered by OpenAI's advanced language models and has full context of your progress, goals, and current programs. Ask it anything about your transformation journey and get personalized guidance."
      },
      {
        question: "Can I track multiple habits at once?",
        answer: "Yes! Premium members can track unlimited habits with streak tracking, progress visualization, and AI-powered insights."
      },
      {
        question: "How do Quick Resets help?",
        answer: "Quick Resets are 2-5 minute guided practices to instantly shift your state. Perfect for stress relief, energy boosts, or mental clarity between tasks."
      }
    ]
  },
  {
    title: "Account & Billing",
    icon: HelpCircle,
    questions: [
      {
        question: "How do I cancel my subscription?",
        answer: "Go to Settings > Billing and click 'Cancel Subscription'. You'll retain access until the end of your billing period."
      },
      {
        question: "Can I change my plan later?",
        answer: "Absolutely! You can upgrade or downgrade your plan at any time from Settings > Billing. Changes take effect at the start of your next billing cycle."
      },
      {
        question: "Is my data secure?",
        answer: "Yes, we use industry-standard encryption for all data. Your personal information and journaling entries are private and never shared."
      }
    ]
  }
];

const supportChannels = [
  {
    icon: MessageCircle,
    title: "Live Chat",
    description: "Chat with our support team",
    availability: "24/7",
    action: "Start Chat"
  },
  {
    icon: Mail,
    title: "Email Support",
    description: "support@thrivewealthylife.com",
    availability: "Response in 24h",
    action: "Send Email"
  },
  {
    icon: Video,
    title: "Video Tutorials",
    description: "Watch our how-to guides",
    availability: "On-demand",
    action: "Watch Now"
  }
];

export default function HelpPage() {
  const router = useRouter();

  return (
    <AppLayout hideTopMenu>
      <div className="p-6 pb-24 lg:pb-6 space-y-8">
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-primary to-brand-secondary shadow-xl">
            <HelpCircle className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-4xl font-bold text-foreground flex items-center justify-center gap-2">
              <button
                onClick={() => router.back()}
                className="hover:bg-muted rounded-lg p-1 -ml-1 transition-colors"
              >
                <ArrowLeft className="w-6 h-6 text-muted-foreground hover:text-foreground transition-colors" />
              </button>
              How Can We Help?
            </h1>
            <p className="text-muted-foreground mt-2 max-w-2xl mx-auto">
              Find answers to common questions or reach out to our support team
            </p>
          </div>
        </div>

        <div className="max-w-2xl mx-auto">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder="Search for help articles..."
              className="pl-12 h-14 text-lg bg-background shadow-lg"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {supportChannels.map((channel, index) => {
            const Icon = channel.icon;
            return (
              <Card key={index} className="hover:shadow-lg transition-shadow">
                <CardContent className="p-6 text-center space-y-4">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20">
                    <Icon className="w-6 h-6 text-brand-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-1">{channel.title}</h3>
                    <p className="text-sm text-muted-foreground mb-1">{channel.description}</p>
                    <p className="text-xs text-muted-foreground">{channel.availability}</p>
                  </div>
                  <Button variant="outline" className="w-full">
                    {channel.action}
                    <ExternalLink className="w-4 h-4 ml-2" />
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="max-w-5xl mx-auto space-y-8">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-foreground">Frequently Asked Questions</h2>
            <p className="text-muted-foreground mt-2">Quick answers to common questions</p>
          </div>

          {faqCategories.map((category, categoryIndex) => {
            const Icon = category.icon;
            return (
              <div key={categoryIndex}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 flex items-center justify-center">
                    <Icon className="w-5 h-5 text-brand-primary" />
                  </div>
                  <h3 className="text-xl font-bold text-foreground">{category.title}</h3>
                </div>
                <div className="space-y-3">
                  {category.questions.map((faq, faqIndex) => (
                    <Card key={faqIndex} className="hover:shadow-md transition-shadow">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center justify-between">
                          <span>{faq.question}</span>
                          <ChevronRight className="w-5 h-5 text-muted-foreground" />
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {faq.answer}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <Card className="max-w-3xl mx-auto border-2 border-brand-primary/30 bg-gradient-to-br from-brand-primary/5 to-brand-secondary/5">
          <CardContent className="p-8 text-center space-y-4">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-brand-primary to-brand-secondary">
              <MessageCircle className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-foreground mb-2">Still Need Help?</h3>
              <p className="text-muted-foreground">
                Our support team is here to help you succeed on your transformation journey
              </p>
            </div>
            <Button size="lg" className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg">
              Contact Support
              <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
