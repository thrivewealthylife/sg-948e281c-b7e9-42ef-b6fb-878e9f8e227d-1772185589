
    import { AppLayout } from "@/components/AppLayout";
    import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
    import { Button } from "@/components/ui/button";
    import Link from "next/link";
    import { useRouter } from "next/router";
    import { ArrowLeft, FileText } from "lucide-react";

    export default function TermsPage() {
      const router = useRouter();

      return (
        <AppLayout hideTopMenu>
          <div className="p-6 pb-24 lg:pb-6 space-y-8">
            <div className="text-center space-y-4">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-primary to-brand-secondary shadow-xl">
                <FileText className="w-8 h-8 text-white" />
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
                  Terms of Service
                </h1>
                <p className="text-muted-foreground mt-2 max-w-2xl mx-auto">
                  Please read these terms carefully before using Thrive Wealthy Life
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
                  <li><a className="hover:underline text-foreground" href="#acceptance">Acceptance of Terms</a></li>
                  <li><a className="hover:underline text-foreground" href="#accounts">Accounts & Eligibility</a></li>
                  <li><a className="hover:underline text-foreground" href="#subscriptions">Subscriptions & Billing</a></li>
                  <li><a className="hover:underline text-foreground" href="#ip">Intellectual Property</a></li>
                  <li><a className="hover:underline text-foreground" href="#user-content">User Content</a></li>
                  <li><a className="hover:underline text-foreground" href="#acceptable-use">Acceptable Use</a></li>
                  <li><a className="hover:underline text-foreground" href="#disclaimers">Disclaimers</a></li>
                  <li><a className="hover:underline text-foreground" href="#liability">Limitation of Liability</a></li>
                  <li><a className="hover:underline text-foreground" href="#termination">Termination</a></li>
                  <li><a className="hover:underline text-foreground" href="#law">Governing Law</a></li>
                  <li><a className="hover:underline text-foreground" href="#changes">Changes to Terms</a></li>
                  <li><a className="hover:underline text-foreground" href="#contact">Contact</a></li>
                </ol>
              </CardContent>
            </Card>

            <Card className="max-w-5xl mx-auto">
              <CardContent className="prose prose-sm dark:prose-invert max-w-none space-y-8 pt-6">
                <section id="acceptance">
                  <h2 className="text-xl font-semibold">1. Acceptance of Terms</h2>
                  <p>By accessing or using Thrive Wealthy Life (“Service”), you agree to be bound by these Terms of Service (“Terms”). If you do not agree, you may not use the Service.</p>
                </section>

                <section id="accounts">
                  <h2 className="text-xl font-semibold">2. Accounts & Eligibility</h2>
                  <p>You must be at least 16 years old (or the minimum age required in your jurisdiction) to use the Service. You are responsible for maintaining the confidentiality of your account credentials and for all activities under your account.</p>
                </section>

                <section id="subscriptions">
                  <h2 className="text-xl font-semibold">3. Subscriptions & Billing</h2>
                  <p>Paid plans auto-renew unless canceled. You authorize us (and our payment processor) to charge your chosen payment method. Prices may change with notice as required by law. Refunds are handled in accordance with applicable consumer protection laws and our policies.</p>
                </section>

                <section id="ip">
                  <h2 className="text-xl font-semibold">4. Intellectual Property</h2>
                  <p>All content, features, and functionality (including text, graphics, logos, and software) are owned by Thrive Wealthy Life or our licensors and are protected by intellectual property laws. You may not copy, modify, distribute, or create derivative works without permission.</p>
                </section>

                <section id="user-content">
                  <h2 className="text-xl font-semibold">5. User Content</h2>
                  <p>You retain ownership of content you submit to the Service. You grant us a limited, non-exclusive, worldwide, royalty-free license to host and display such content as necessary to operate the Service.</p>
                </section>

                <section id="acceptable-use">
                  <h2 className="text-xl font-semibold">6. Acceptable Use</h2>
                  <p>You agree not to misuse the Service, including by attempting unauthorized access, interfering with other users, or violating applicable laws. We may suspend or terminate accounts for violations.</p>
                </section>

                <section id="disclaimers">
                  <h2 className="text-xl font-semibold">7. Disclaimers</h2>
                  <p>The Service is provided “as is” without warranties of any kind. Thrive Wealthy Life does not provide medical, psychological, legal, or financial advice. The content is for educational and wellness purposes only.</p>
                </section>

                <section id="liability">
                  <h2 className="text-xl font-semibold">8. Limitation of Liability</h2>
                  <p>To the fullest extent permitted by law, Thrive Wealthy Life shall not be liable for indirect, incidental, special, consequential, or punitive damages, or any loss of profits or revenues.</p>
                </section>

                <section id="termination">
                  <h2 className="text-xl font-semibold">9. Termination</h2>
                  <p>We may suspend or terminate your access to the Service at any time for conduct that we believe violates these Terms or is harmful to other users or the Service.</p>
                </section>

                <section id="law">
                  <h2 className="text-xl font-semibold">10. Governing Law</h2>
                  <p>These Terms are governed by the laws of your applicable jurisdiction, without regard to conflict of law principles.</p>
                </section>

                <section id="changes">
                  <h2 className="text-xl font-semibold">11. Changes to Terms</h2>
                  <p>We may update these Terms from time to time. We will post the updated version with a new “Last updated” date. Continued use of the Service constitutes acceptance of the changes.</p>
                </section>

                <section id="contact">
                  <h2 className="text-xl font-semibold">12. Contact</h2>
                  <p>Questions about these Terms? Email us at <a className="text-brand-primary hover:underline" href="mailto:legal@thrivewealthylife.com">legal@thrivewealthylife.com</a>.</p>
                </section>
              </CardContent>
            </Card>

            <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Link href="/privacy"><Button variant="outline" className="w-full">Privacy Policy</Button></Link>
              <Link href="/cookies"><Button variant="outline" className="w-full">Cookie Policy</Button></Link>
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
  