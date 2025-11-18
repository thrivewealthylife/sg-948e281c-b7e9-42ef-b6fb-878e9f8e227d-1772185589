export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
  idempotencyKey?: string;
}

function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit && explicit.startsWith("http")) return explicit.replace(/\/$/, "");
  const vercelUrl = process.env.NEXT_PUBLIC_VERCEL_URL || process.env.VERCEL_URL;
  if (vercelUrl) return `https://${vercelUrl.replace(/\/$/, "")}`;
  return "http://localhost:3000";
}

function resolveEmailProvider(): "resend" | "sendgrid" | "unconfigured" {
  const provider = (process.env.EMAIL_PROVIDER || "").toLowerCase();
  const hasResend = !!process.env.RESEND_API_KEY;
  const hasSendgrid = !!process.env.SENDGRID_API_KEY;

  if (provider === "resend") return hasResend ? "resend" : "unconfigured";
  if (provider === "sendgrid") return hasSendgrid ? "sendgrid" : "unconfigured";
  if (hasResend) return "resend";
  if (hasSendgrid) return "sendgrid";
  return "unconfigured";
}

async function sendViaResend(opts: SendEmailOptions): Promise<Response> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "Thrive Wealthy Life <no-reply@thrivewealthylife.com>";
  if (!apiKey) {
    return new Response(JSON.stringify({ error: "Missing RESEND_API_KEY" }), { status: 500 });
  }
  const headers: Record<string, string> = {
    "Authorization": `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };
  if (opts.idempotencyKey) headers["Idempotency-Key"] = opts.idempotencyKey;

  const body = {
    from,
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
    reply_to: opts.replyTo || process.env.EMAIL_REPLY_TO || undefined,
  };

  return fetch("https://api.resend.com/emails", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

async function sendViaSendgrid(opts: SendEmailOptions): Promise<Response> {
  const apiKey = process.env.SENDGRID_API_KEY;
  const fromValue = process.env.EMAIL_FROM || "no-reply@thrivewealthylife.com";
  if (!apiKey) {
    return new Response(JSON.stringify({ error: "Missing SENDGRID_API_KEY" }), { status: 500 });
  }
  const headers: Record<string, string> = {
    "Authorization": `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };

  const body = {
    personalizations: [
      {
        to: [{ email: opts.to }],
      },
    ],
    from: { email: fromValue },
    reply_to: process.env.EMAIL_REPLY_TO ? { email: process.env.EMAIL_REPLY_TO } : undefined,
    subject: opts.subject,
    content: [{ type: "text/html", value: opts.html }],
  };

  return fetch("https://api.sendgrid.com/v3/mail/send", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

export async function sendEmail(opts: SendEmailOptions): Promise<{ ok: boolean; status: number; error?: string }> {
  const provider = resolveEmailProvider();
  if (provider === "unconfigured") {
    return { ok: false, status: 503, error: "Email provider not configured" };
  }

  let res: Response;
  if (provider === "sendgrid") {
    res = await sendViaSendgrid(opts);
  } else {
    res = await sendViaResend(opts);
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    return { ok: false, status: res.status, error: text || "Email provider error" };
  }
  return { ok: true, status: res.status };
}

export async function sendWelcomeEmail(to: string, name?: string, idempotencyKey?: string): Promise<{ ok: boolean; status: number; error?: string }> {
  const { welcomeTemplate } = await import("./emailTemplates");
  const siteUrl = getSiteUrl();
  const tpl = welcomeTemplate({
    name,
    ctaUrl: `${siteUrl}/today`,
  });

  return sendEmail({
    to,
    subject: tpl.subject,
    html: tpl.html,
    replyTo: process.env.EMAIL_REPLY_TO,
    idempotencyKey,
  });
}

export async function sendSubscriptionConfirmationEmail(
  to: string,
  planName: string,
  manageUrl?: string,
  idempotencyKey?: string
): Promise<{ ok: boolean; status: number; error?: string }> {
  const { subscriptionConfirmationTemplate } = await import("./emailTemplates");
  const siteUrl = getSiteUrl();
  const tpl = subscriptionConfirmationTemplate({
    planName,
    manageUrl: manageUrl || `${siteUrl}/settings?tab=billing`,
  });

  return sendEmail({
    to,
    subject: tpl.subject,
    html: tpl.html,
    replyTo: process.env.EMAIL_REPLY_TO,
    idempotencyKey,
  });
}

export async function sendPaymentReceiptEmail(
  to: string,
  params: {
    amount: string;
    currency?: string;
    invoiceNumber?: string;
    paidAtIso?: string;
    planName?: string;
  },
  idempotencyKey?: string
): Promise<{ ok: boolean; status: number; error?: string }> {
  const { paymentReceiptTemplate } = await import("./emailTemplates");
  const tpl = paymentReceiptTemplate({
    amount: params.amount,
    currency: params.currency || "USD",
    invoiceNumber: params.invoiceNumber,
    paidAtIso: params.paidAtIso,
    planName: params.planName,
  });

  return sendEmail({
    to,
    subject: tpl.subject,
    html: tpl.html,
    replyTo: process.env.EMAIL_REPLY_TO,
    idempotencyKey,
  });
}

export async function sendReengagementEmail(
  to: string,
  name?: string,
  tips?: string[],
  idempotencyKey?: string
): Promise<{ ok: boolean; status: number; error?: string }> {
  const { reengagementTemplate } = await import("./emailTemplates");
  const siteUrl = getSiteUrl();
  const tpl = reengagementTemplate({
    name,
    tips,
    ctaUrl: `${siteUrl}/today`,
  });

  return sendEmail({
    to,
    subject: tpl.subject,
    html: tpl.html,
    replyTo: process.env.EMAIL_REPLY_TO,
    idempotencyKey,
  });
}

export const emailService = {
  sendEmail,
  sendWelcomeEmail,
  sendSubscriptionConfirmationEmail,
  sendPaymentReceiptEmail,
  sendReengagementEmail,
};