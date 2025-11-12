import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Shield, Lock, Eye, Download, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";

const legalDocuments = [
  {
    icon: FileText,
    title: "Terms of Service",
    description: "Understand your rights and responsibilities when using Thrive Wealthy Life",
    lastUpdated: "November 12, 2025",
    href: "/terms",
    sections: [
      "Account Terms",
      "Acceptable Use",
      "Payment Terms",
      "Intellectual Property",
      "Disclaimers",
      "Limitation of Liability"
    ]
  },
  {
    icon: Shield,
    title: "Privacy Policy",
    description: "Learn how we collect, use, and protect your personal information",
    lastUpdated: "November 12, 2025",
    href: "/privacy",
    sections: [
      "Information We Collect",
      "How We Use Your Data",
      "Data Security",
      "Third-Party Services",
      "Your Rights",
      "Contact Us"
    ]
  },
  {
    icon: Lock,
    title: "Cookie Policy",
    description: "Details about how we use cookies and similar technologies",
    lastUpdated: "November 12, 2025",
    href: "/cookies",
    sections: [
      "What Are Cookies",
      "Types of Cookies We Use",
      "Managing Cookies",
      "Third-Party Cookies"
    ]
  },
  {
    icon: Eye,
    title: "Community Guidelines",
    description: "Rules and expectations for interacting within our community",
    lastUpdated: "November 1, 2025",
    sections: [
      "Respectful Behavior",
      "Content Standards",
      "Prohibited Activities",
      "Reporting Violations"
    ]
  }
];

export default function LegalPage() {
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
              >
                <ArrowLeft className="w-6 h-6 text-muted-foreground hover:text-foreground transition-colors" />
              </button>
              Legal & Privacy
            </h1>
            <p className="text-muted-foreground mt-2 max-w-2xl mx-auto">
              Transparency and trust are fundamental to our mission
            </p>
          </div>
        </div>

        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
          {legalDocuments.map((doc, index) => {
            const Icon = doc.icon;
            return (
              <Card key={index} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 flex items-center justify-center flex-shrink-0">
                      <Icon className="w-6 h-6 text-brand-primary" />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="mb-2">{doc.title}</CardTitle>
                      <p className="text-sm text-muted-foreground">{doc.description}</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-xs text-muted-foreground">
                    Last updated: {doc.lastUpdated}
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-foreground">Key Sections:</p>
                    <ul className="space-y-1">
                      {doc.sections.map((section, sectionIndex) => (
                        <li key={sectionIndex} className="text-sm text-muted-foreground flex items-center gap-2">
                          <div className="w-1 h-1 rounded-full bg-brand-primary"></div>
                          {section}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex gap-2 pt-2">
                    {doc.href ? (
                      <Link href={doc.href} className="flex-1">
                        <Button variant="outline" className="w-full">
                          Read Full Document
                        </Button>
                      </Link>
                    ) : (
                      <Button variant="outline" className="flex-1" disabled>
                        Read Full Document
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" aria-label="Download">
                      <Download className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card className="max-w-3xl mx-auto border-2 border-brand-primary/30 bg-gradient-to-br from-brand-primary/5 to-brand-secondary/5">
          <CardContent className="p-8">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center flex-shrink-0 shadow-xl">
                <Shield className="w-8 h-8 text-white" />
              </div>
              <div className="flex-1 text-center md:text-left">
                <h3 className="text-xl font-bold text-foreground mb-2">Your Privacy Matters</h3>
                <p className="text-muted-foreground">
                  We are committed to protecting your personal information and being transparent about our data practices. Your trust is our priority.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="max-w-5xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle>Data Protection & Security</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 flex items-center justify-center">
                    <Lock className="w-5 h-5 text-brand-primary" />
                  </div>
                  <h4 className="font-semibold text-foreground">Encrypted Storage</h4>
                  <p className="text-sm text-muted-foreground">
                    All your data is encrypted at rest and in transit using industry-standard protocols
                  </p>
                </div>
                <div className="space-y-2">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 flex items-center justify-center">
                    <Shield className="w-5 h-5 text-brand-primary" />
                  </div>
                  <h4 className="font-semibold text-foreground">GDPR Compliant</h4>
                  <p className="text-sm text-muted-foreground">
                    Full compliance with GDPR and international data protection regulations
                  </p>
                </div>
                <div className="space-y-2">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 flex items-center justify-center">
                    <Eye className="w-5 h-5 text-brand-primary" />
                  </div>
                  <h4 className="font-semibold text-foreground">No Data Selling</h4>
                  <p className="text-sm text-muted-foreground">
                    We never sell your personal data to third parties. Your information stays private
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t">
                <p className="text-sm text-muted-foreground mb-4">
                  Questions about our legal policies or data practices? Our team is here to help.
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Link href="/help">
                    <Button variant="outline">Contact Support</Button>
                  </Link>
                  <Button variant="outline">Request Data Export</Button>
                  <Button variant="outline">Delete My Account</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="max-w-3xl mx-auto text-center">
          <p className="text-sm text-muted-foreground">
            © 2025 Thrive Wealthy Life. All rights reserved.
            <br />
            Questions? Email us at{" "}
            <a href="mailto:legal@thrivewealthylife.com" className="text-brand-primary hover:underline">
              legal@thrivewealthylife.com
            </a>
          </p>
        </div>
      </div>
    </AppLayout>
  );
}
