import Link from "next/link";
import { Facebook, Twitter, Instagram, Linkedin, Youtube, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useI18n } from "@/contexts/I18nContext";
import { useState, useEffect } from "react";

interface FooterProps {
  className?: string;
}

export function Footer({ className }: FooterProps) {
  const { t } = useI18n();
  const [currentYear, setCurrentYear] = useState<number | null>(null);

  useEffect(() => {
    setCurrentYear(new Date().getFullYear());
  }, []);

  const footerLinks = {
    product: [
      { label: t('footer.product.transformation', "Transformation"), href: "/transformation-journeys" },
      { label: t('footer.product.pillars', "6 Pillars"), href: "/pillars" },
      { label: t('footer.product.aiCoach', "AI Coach"), href: "/ai-coach" },
      { label: t('footer.product.pricing', "Pricing"), href: "/pricing" },
    ],
    resources: [
      { label: t('footer.resources.helpCenter', "Help Center"), href: "/help" },
      { label: t('footer.resources.documentation', "Documentation"), href: "/documents" },
      { label: t('footer.resources.quickReset', "Quick Reset"), href: "/quick-reset" },
      { label: t('footer.resources.wellnessTools', "Wellness Tools"), href: "/explore" },
    ],
    company: [
      { label: t('footer.company.about', "About Us"), href: "/about" },
      { label: t('footer.company.contact', "Contact"), href: "/help" },
      { label: t('footer.company.careers', "Careers"), href: "/careers" },
      { label: t('footer.company.blog', "Blog"), href: "/blog" },
    ],
    legal: [
      { label: t('footer.legal.terms', "Terms of Service"), href: "/terms" },
      { label: t('footer.legal.privacy', "Privacy Policy"), href: "/privacy" },
      { label: t('footer.legal.cookies', "Cookie Policy"), href: "/cookies" },
      { label: t('footer.legal.legal', "Legal"), href: "/legal" },
    ],
  };

  const socialLinks = [
    { icon: Facebook, href: "https://facebook.com", label: "Facebook" },
    { icon: Twitter, href: "https://twitter.com", label: "Twitter" },
    { icon: Instagram, href: "https://instagram.com", label: "Instagram" },
    { icon: Linkedin, href: "https://linkedin.com", label: "LinkedIn" },
    { icon: Youtube, href: "https://youtube.com", label: "YouTube" },
  ];

  return (
    <footer className={cn("border-t bg-background", className)}>
      <div className="container mx-auto px-4 py-12 lg:py-16">
        {/* Main Footer Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-8 lg:gap-12">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="inline-block">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center text-white font-bold shadow-lg">
                  <span className="text-sm">TWL</span>
                </div>
                <div>
                  <h3 className="font-bold text-lg leading-none">{t('common.appName', "Thrive Wealthy Life")}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{t('footer.tagline', "Transform Your Mindset")}</p>
                </div>
              </div>
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-sm">
              {t('footer.description', "Your personal AI-powered wellness companion for mindset transformation, personal growth, and achieving the life you deserve.")}
            </p>
            
            {/* Newsletter Signup */}
            <div className="space-y-2">
              <p className="text-sm font-medium">{t('footer.newsletter.title', "Stay Updated")}</p>
              <div className="flex gap-2 max-w-sm">
                <input
                  type="email"
                  placeholder={t('footer.newsletter.placeholder', "Enter your email")}
                  className="flex-1 px-3 py-2 text-sm rounded-lg border bg-background"
                  aria-label={t('footer.newsletter.ariaLabel', "Email for newsletter")}
                />
                <Button size="sm" className="bg-gradient-to-r from-brand-primary to-brand-secondary">
                  <Mail className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Product Links */}
          <div className="space-y-4">
            <h4 className="font-semibold text-sm">{t('footer.product.title', "Product")}</h4>
            <ul className="space-y-3">
              {footerLinks.product.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground hover:text-brand-primary transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources Links */}
          <div className="space-y-4">
            <h4 className="font-semibold text-sm">{t('footer.resources.title', "Resources")}</h4>
            <ul className="space-y-3">
              {footerLinks.resources.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground hover:text-brand-primary transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company Links */}
          <div className="space-y-4">
            <h4 className="font-semibold text-sm">{t('footer.company.title', "Company")}</h4>
            <ul className="space-y-3">
              {footerLinks.company.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground hover:text-brand-primary transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal Links */}
          <div className="space-y-4">
            <h4 className="font-semibold text-sm">{t('footer.legal.title', "Legal")}</h4>
            <ul className="space-y-3">
              {footerLinks.legal.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground hover:text-brand-primary transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Divider */}
        <div className="my-8 border-t" />

        {/* Bottom Footer */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Copyright */}
          <p className="text-sm text-muted-foreground text-center md:text-left" suppressHydrationWarning>
            © {currentYear} {t('common.appName', "Thrive Wealthy Life")}. {t('footer.copyright', "All rights reserved")}
          </p>

          {/* Social Links */}
          <div className="flex items-center gap-2">
            {socialLinks.map((social) => {
              const Icon = social.icon;
              return (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className="w-9 h-9 rounded-full border bg-background hover:bg-muted flex items-center justify-center transition-colors group"
                >
                  <Icon className="w-4 h-4 text-muted-foreground group-hover:text-brand-primary transition-colors" />
                </a>
              );
            })}
          </div>
        </div>
      </div>
    </footer>
  );
}
