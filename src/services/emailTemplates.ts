export interface TemplateData {
  name?: string;
  headline?: string;
  body?: string;
  ctaText?: string;
  ctaUrl?: string;
  footerNote?: string;

  // Subscription-related
  planName?: string;
  manageUrl?: string;

  // Payment-related
  amount?: string;
  currency?: string;
  invoiceNumber?: string;
  paidAtIso?: string;

  // Re-engagement
  tips?: string[];
}

const brandStyles = {
  gradientFrom: "#6D28D9",
  gradientTo: "#DB2777",
  textDark: "#0f172a",
  textMuted: "#475569",
  bgLight: "#f8fafc",
  border: "#e2e8f0",
};

export function baseEmailHtml(title: string, contentHtml: string): string {
  return `
  <!doctype html>
  <html lang="en">
    <head>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width,initial-scale=1" />
      <title>${title}</title>
      <style>
        body { margin:0; background:${brandStyles.bgLight}; font-family: -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif; color:${brandStyles.textDark}; }
        .container { max-width: 640px; margin: 0 auto; padding: 24px; }
        .card { background:#ffffff; border:1px solid ${brandStyles.border}; border-radius: 16px; overflow: hidden; }
        .header { background: linear-gradient(135deg, ${brandStyles.gradientFrom}, ${brandStyles.gradientTo}); color:#fff; padding: 28px 24px; }
        .brand { font-size:20px; font-weight:800; letter-spacing: 0.4px; }
        .content { padding: 24px; }
        .title { font-size: 20px; font-weight: 700; margin: 0 0 8px 0; }
        .muted { color: ${brandStyles.textMuted}; font-size:14px; line-height: 1.6; }
        .btn { display:inline-block; background: ${brandStyles.textDark}; color:#fff; padding: 12px 16px; border-radius: 10px; text-decoration: none; font-weight: 600; }
        .footer { padding: 16px 24px; border-top:1px solid ${brandStyles.border}; color:${brandStyles.textMuted}; font-size:12px; }
        .badge { display:inline-block; padding: 6px 10px; border-radius: 999px; background: ${brandStyles.bgLight}; border: 1px solid ${brandStyles.border}; font-size: 12px; color:${brandStyles.textMuted}; }
        .row { display:flex; gap:12px; align-items:center; }
        .pill { display:inline-block; padding: 10px 12px; border:1px solid ${brandStyles.border}; border-radius: 12px; }
        .hr { height:1px; background:${brandStyles.border}; margin:16px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="card">
          <div class="header">
            <div class="brand">Thrive Wealthy Life</div>
          </div>
          <div class="content">
            ${contentHtml}
          </div>
          <div class="footer">
            © 2025 Thrive Wealthy Life · You received this email because you’re a registered user.
          </div>
        </div>
      </div>
    </body>
  </html>
  `;
}

export function welcomeTemplate(data: TemplateData): { subject: string; html: string } {
  const name = data.name || "there";
  const content = `
    <h1 class="title">Welcome, ${name} 👋</h1>
    <p class="muted">We’re excited to support your transformation journey. Start with a short daily practice and feel the shift build momentum.</p>
    <p style="margin:16px 0;">
      <a class="btn" href="${data.ctaUrl || "https://thrivewealthylife.com"}">Open Your Dashboard</a>
    </p>
    <p class="muted">Tip: Pin 2–3 tools you’ll use daily (Gratitude, Affirmations, Visualization) for quick access.</p>
  `;
  return {
    subject: "Welcome to Thrive Wealthy Life",
    html: baseEmailHtml("Welcome to Thrive Wealthy Life", content),
  };
}

export function subscriptionConfirmationTemplate(data: TemplateData): { subject: string; html: string } {
  const plan = data.planName || "Premium";
  const content = `
    <h1 class="title">You’re In! 🎉</h1>
    <p class="muted">Thanks for subscribing to the <span class="badge">${plan}</span> plan. You now have access to premium tools and content.</p>
    <div class="hr"></div>
    <p class="muted">Manage your subscription anytime:</p>
    <p style="margin:16px 0;">
      <a class="btn" href="${data.manageUrl || data.ctaUrl || "https://thrivewealthylife.com/settings?tab=billing"}">Manage Subscription</a>
    </p>
    <p class="muted">We’re honored to be part of your journey. Let’s build your daily practice.</p>
  `;
  return {
    subject: `Subscription Confirmed — ${plan} Plan`,
    html: baseEmailHtml("Subscription Confirmed", content),
  };
}

export function paymentReceiptTemplate(data: TemplateData): { subject: string; html: string } {
  const amount = data.amount || "0.00";
  const currency = (data.currency || "USD").toUpperCase();
  const invoice = data.invoiceNumber || "N/A";
  const paidAt = data.paidAtIso || "";
  const plan = data.planName || "Premium";
  const content = `
    <h1 class="title">Payment Receipt</h1>
    <div class="pill" style="margin: 8px 0 16px 0;">${plan} Plan</div>
    <p class="muted">Thank you for your payment. Your transaction was successful.</p>
    <div class="hr"></div>
    <div class="muted">
      <div class="row"><strong style="min-width:140px;">Amount:</strong> <span>${amount} ${currency}</span></div>
      <div class="row"><strong style="min-width:140px;">Invoice #:</strong> <span>${invoice}</span></div>
      <div class="row"><strong style="min-width:140px;">Date:</strong> <span>${paidAt || "—"}</span></div>
    </div>
    <div class="hr"></div>
    <p class="muted">If you have any questions, reply to this email and our team will help.</p>
  `;
  return {
    subject: `Receipt — ${amount} ${currency}`,
    html: baseEmailHtml("Payment Receipt", content),
  };
}

export function reengagementTemplate(data: TemplateData): { subject: string; html: string } {
  const name = data.name || "there";
  const tips = Array.isArray(data.tips) && data.tips.length > 0
    ? data.tips
    : [
        "Spend 3 minutes on Gratitude",
        "Read 5 affirmations out loud",
        "Do a 5-minute breathing reset",
      ];
  const tipsList = tips.map(t => `<li class="muted">${t}</li>`).join("");

  const content = `
    <h1 class="title">We Miss You, ${name} 💫</h1>
    <p class="muted">Small actions compound. Here are quick wins to get you back on track:</p>
    <ul style="margin: 12px 0 16px 16px;">${tipsList}</ul>
    <p style="margin:16px 0;">
      <a class="btn" href="${data.ctaUrl || "https://thrivewealthylife.com/today"}">Resume Your Practice</a>
    </p>
  `;
  return {
    subject: "A gentle nudge to continue your journey",
    html: baseEmailHtml("We Miss You", content),
  };
}