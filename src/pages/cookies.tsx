
    import { AppLayout } from "@/components/AppLayout";
    import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
    import { Button } from "@/components/ui/button";
    import Link from "next/link";
    import { useRouter } from "next/router";
    import { ArrowLeft, Lock } from "lucide-react";

    export default function CookiesPage() {
      const router = useRouter();

      return (
        <AppLayout hideTopMenu>
          <div className="p-6 pb-24 lg:pb-6 space-y-8">
            <div className="text-center space-y-4">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-primary to-brand-secondary shadow-xl">
                <Lock className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold text-foreground flex items-center justify-center gap-2">
                  <button
                    onClick={() => router.back()}
                    className="hover:bg-muted rounded-lg p-1 -ml-1 transition-colors"
                    aria-label="Go back"
                  >
                    <ArrowLeft className="w-6 h-6 text-muted-foreground hover:text-foreground transition-colors" />
                  </button>
                  Cookie Policy
                </h1>
                <p className="text-muted-foreground mt-2 max-w-2xl mx-auto">
                  How we use cookies and similar technologies
                </p>
                <p className="text-xs text-muted-foreground mt-1">Last updated: November 12, 2025</p>
              </div>
            </div>

            <Card className="max-w-5xl mx-auto">
              <CardHeader>
                <CardTitle>Table of Contents</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                <ol className="list-decimal ml-5 space-y-1">
                  <li><a className="hover:underline text-foreground" href="#what-are-cookies">What Are Cookies?</a></li>
                  <li><a className="hover:underline text-foreground" href="#types">Types of Cookies We Use</a></li>
                  <li><a className="hover:underline text-foreground" href="#usage">How We Use Cookies</a></li>
                  <li><a className="hover:underline text-foreground" href="#manage">Managing Cookies</a></li>
                  <li><a className="hover:underline text-foreground" href="#changes">Changes to This Policy</a></li>
                  <li><a className="hover:underline text-foreground" href="#contact">Contact</a></li>
                </ol>
              </CardContent>
            </Card>

            <Card className="max-w-5xl mx-auto">
              <CardContent className="prose prose-sm dark:prose-invert max-w-none space-y-8 pt-6">
                <section id="what-are-cookies">
                  <h2 className="text-xl font-semibold">1. What Are Cookies?</h2>
                  <p>Cookies are small text files stored on your device when you visit a website. They help the website remember your actions and preferences, enabling a better user experience.</p>
                </section>

                <section id="types">
                  <h2 className="text-xl font-semibold">2. Types of Cookies We Use</h2>
                  <ul className="list-disc ml-6">
                    <li>Essential cookies: required for core functionality (authentication, security)</li>
                    <li>Preference cookies: remember your settings (language, theme)</li>
                    <li>Performance cookies: help us understand usage to improve the Service</li>
                    <li>Functional cookies: enhance features and personalization</li>
                  </ul>
                </section>

                <section id="usage">
                  <h2 className="text-xl font-semibold">3. How We Use Cookies</h2>
                  <p>We use cookies to keep you signed in, protect your account, remember preferences, and analyze how features are used. Some cookies are set by third-party providers that we trust to operate the Service.</p>
                </section>

                <section id="manage">
                  <h2 className="text-xl font-semibold">4. Managing Cookies</h2>
                  <ul className="list-disc ml-6">
                    <li>Browser controls: you can block or delete cookies via your browser settings</li>
                    <li>Consent tools: where required, we provide controls to accept or reject non-essential cookies</li>
                    <li>Note: disabling certain cookies may impact functionality</li>
                  </ul>
                </section>

                <section id="changes">
                  <h2 className="text-xl font-semibold">5. Changes to This Policy</h2>
                  <p>We may update this Cookie Policy. We will post updates with a revised “Last updated” date.</p>
                </section>

                <section id="contact">
                  <h2 className="text-xl font-semibold">6. Contact</h2>
                  <p>Questions about this Cookie Policy? Email <a className="text-brand-primary hover:underline" href="mailto:legal@thrivewealthylife.com">legal@thrivewealthylife.com</a>.</p>
                </section>
              </CardContent>
            </Card>

            <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Link href="/privacy"><Button variant="outline" className="w-full">Privacy Policy</Button></Link>
              <Link href="/terms"><Button variant="outline" className="w-full">Terms of Service</Button></Link>
              <Link href="/legal"><Button variant="ghost" className="w-full">Legal Hub</Button></Link>
            </div>

            <div className="max-w-5xl mx-auto text-center">
              <p className="text-sm text-muted-foreground">
                © 2025 Thrive Wealthy Life. All rights reserved.
              </p>
            </div>
          </div>
        </AppLayout>
      );
    }
  