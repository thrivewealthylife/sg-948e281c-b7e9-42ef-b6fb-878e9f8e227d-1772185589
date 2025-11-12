
    import { AppLayout } from "@/components/AppLayout";
    import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
    import { Button } from "@/components/ui/button";
    import Link from "next/link";
    import { useRouter } from "next/router";
    import { ArrowLeft, Shield } from "lucide-react";

    export default function PrivacyPage() {
      const router = useRouter();

      return (
        <AppLayout hideTopMenu>
          <div className="p-6 pb-24 lg:pb-6 space-y-8">
            <div className="text-center space-y-4">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-primary to-brand-secondary shadow-xl">
                <Shield className="w-8 h-8 text-white" />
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
                  Privacy Policy
                </h1>
                <p className="text-muted-foreground mt-2 max-w-2xl mx-auto">
                  How we collect, use, and protect your personal information
                </p>
                <p className="text-xs text-muted-foreground mt-1">Last updated: November 12, 2025</p>
              </div>
            </div>

            <Card className="max-w-5xl mx-auto">
              <CardHeader>
                <CardTitle>Summary</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <p>We only collect data necessary to operate and improve the Service. We do not sell your data. You control your information and can request deletion at any time.</p>
              </CardContent>
            </Card>

            <Card className="max-w-5xl mx-auto">
              <CardHeader>
                <CardTitle>Table of Contents</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                <ol className="list-decimal ml-5 space-y-1">
                  <li><a className="hover:underline text-foreground" href="#info-we-collect">Information We Collect</a></li>
                  <li><a className="hover:underline text-foreground" href="#how-we-use">How We Use Information</a></li>
                  <li><a className="hover:underline text-foreground" href="#legal-bases">Legal Bases</a></li>
                  <li><a className="hover:underline text-foreground" href="#sharing">Sharing & Disclosure</a></li>
                  <li><a className="hover:underline text-foreground" href="#retention">Data Retention</a></li>
                  <li><a className="hover:underline text-foreground" href="#security">Security</a></li>
                  <li><a className="hover:underline text-foreground" href="#rights">Your Rights</a></li>
                  <li><a className="hover:underline text-foreground" href="#children">Children’s Privacy</a></li>
                  <li><a className="hover:underline text-foreground" href="#changes">Changes to Policy</a></li>
                  <li><a className="hover:underline text-foreground" href="#contact">Contact</a></li>
                </ol>
              </CardContent>
            </Card>

            <Card className="max-w-5xl mx-auto">
              <CardContent className="prose prose-sm dark:prose-invert max-w-none space-y-8 pt-6">
                <section id="info-we-collect">
                  <h2 className="text-xl font-semibold">1. Information We Collect</h2>
                  <ul className="list-disc ml-6">
                    <li>Account data: name, email, plan, preferences</li>
                    <li>Usage data: interactions with features, device info, approximate location</li>
                    <li>Content data: entries you create (e.g., journaling, goals), uploads you choose to store</li>
                    <li>Cookies and similar technologies: see Cookie Policy</li>
                  </ul>
                </section>

                <section id="how-we-use">
                  <h2 className="text-xl font-semibold">2. How We Use Information</h2>
                  <ul className="list-disc ml-6">
                    <li>Provide and maintain the Service</li>
                    <li>Personalize content and recommendations</li>
                    <li>Monitor performance, security, and analytics</li>
                    <li>Communicate updates, support, and billing (when applicable)</li>
                    <li>Comply with legal obligations</li>
                  </ul>
                </section>

                <section id="legal-bases">
                  <h2 className="text-xl font-semibold">3. Legal Bases</h2>
                  <p>Depending on your location, we rely on consent, contract performance, legitimate interests, and compliance with legal obligations as applicable legal bases for processing.</p>
                </section>

                <section id="sharing">
                  <h2 className="text-xl font-semibold">4. Sharing & Disclosure</h2>
                  <p>We may share data with trusted service providers to operate the Service (e.g., hosting, analytics, support). We require appropriate contractual safeguards. We do not sell personal information.</p>
                </section>

                <section id="retention">
                  <h2 className="text-xl font-semibold">5. Data Retention</h2>
                  <p>We retain information only as long as needed for the purposes described, or as required by law. You may request deletion of your data at any time.</p>
                </section>

                <section id="security">
                  <h2 className="text-xl font-semibold">6. Security</h2>
                  <p>We implement technical and organizational measures to protect your information, including encryption in transit and at rest, access controls, and regular reviews.</p>
                </section>

                <section id="rights">
                  <h2 className="text-xl font-semibold">7. Your Rights</h2>
                  <ul className="list-disc ml-6">
                    <li>Access, correction, deletion</li>
                    <li>Portability and restriction (where applicable)</li>
                    <li>Withdraw consent (where processing is based on consent)</li>
                    <li>Lodge a complaint with your local data protection authority</li>
                  </ul>
                </section>

                <section id="children">
                  <h2 className="text-xl font-semibold">8. Children’s Privacy</h2>
                  <p>The Service is not directed to children under the age required by local law. We do not knowingly collect personal information from children.</p>
                </section>

                <section id="changes">
                  <h2 className="text-xl font-semibold">9. Changes to Policy</h2>
                  <p>We may update this Privacy Policy. We will post updates with a revised “Last updated” date. Material changes may be communicated via the Service or email.</p>
                </section>

                <section id="contact">
                  <h2 className="text-xl font-semibold">10. Contact</h2>
                  <p>For privacy inquiries or data requests, email <a className="text-brand-primary hover:underline" href="mailto:legal@thrivewealthylife.com">legal@thrivewealthylife.com</a>.</p>
                </section>
              </CardContent>
            </Card>

            <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Link href="/terms"><Button variant="outline" className="w-full">Terms of Service</Button></Link>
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
  