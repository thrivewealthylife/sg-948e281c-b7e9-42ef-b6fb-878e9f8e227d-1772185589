/**
 * Professional Email Templates for Thrive Wealthy Life
 * All templates use inline CSS for maximum email client compatibility
 */

const BRAND_COLOR = '#2563eb'; // Professional Blue
const BRAND_SECONDARY = '#0f172a'; // Deep Slate

interface EmailTemplate {
  subject: string;
  html: string;
}

/**
 * Base email wrapper with consistent branding
 */
function emailWrapper(content: string): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Thrive Wealthy Life</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f3f4f6;">
  <table role="presentation" style="width: 100%; border-collapse: collapse;">
    <tr>
      <td align="center" style="padding: 40px 0;">
        <table role="presentation" style="width: 600px; max-width: 100%; border-collapse: collapse; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, ${BRAND_COLOR} 0%, ${BRAND_SECONDARY} 100%); padding: 40px 20px; text-align: center;">
              <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700;">
                ✨ Thrive Wealthy Life
              </h1>
              <p style="margin: 8px 0 0 0; color: rgba(255, 255, 255, 0.9); font-size: 14px;">
                Transform Your Mind, Transform Your Life
              </p>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 40px 30px;">
              ${content}
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f9fafb; padding: 30px; text-align: center; border-top: 1px solid #e5e7eb;">
              <p style="margin: 0 0 10px 0; color: #6b7280; font-size: 14px;">
                Follow your journey with Thrive Wealthy Life
              </p>
              <p style="margin: 0 0 15px 0; font-size: 12px;">
                <a href="https://app.thrivewealthylife.com" style="color: ${BRAND_COLOR}; text-decoration: none; margin: 0 10px;">Dashboard</a>
                <span style="color: #d1d5db;">|</span>
                <a href="https://app.thrivewealthylife.com/settings" style="color: ${BRAND_COLOR}; text-decoration: none; margin: 0 10px;">Settings</a>
                <span style="color: #d1d5db;">|</span>
                <a href="https://app.thrivewealthylife.com/help" style="color: ${BRAND_COLOR}; text-decoration: none; margin: 0 10px;">Help</a>
              </p>
              <p style="margin: 15px 0 0 0; color: #9ca3af; font-size: 12px;">
                © ${new Date().getFullYear()} Thrive Wealthy Life. All rights reserved.<br>
                <a href="https://app.thrivewealthylife.com/privacy" style="color: #9ca3af; text-decoration: none;">Privacy Policy</a> | 
                <a href="https://app.thrivewealthylife.com/terms" style="color: #9ca3af; text-decoration: none;">Terms of Service</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

/**
 * CTA Button component
 */
function ctaButton(text: string, url: string): string {
  return `
<table role="presentation" style="margin: 30px auto;">
  <tr>
    <td style="border-radius: 6px; background-color: ${BRAND_COLOR};">
      <a href="${url}" style="display: inline-block; padding: 16px 32px; font-size: 16px; font-weight: 600; color: #ffffff; text-decoration: none; border-radius: 6px;">
        ${text}
      </a>
    </td>
  </tr>
</table>
  `.trim();
}

/**
 * Welcome Email Template
 */
export function welcomeTemplate(params: {
  name?: string;
  ctaUrl: string;
}): EmailTemplate {
  const displayName = params.name || 'Friend';
  
  const content = `
<h2 style="margin: 0 0 20px 0; color: #111827; font-size: 24px; font-weight: 700;">
  Welcome to Your Transformation Journey, ${displayName}! 🎉
</h2>

<p style="margin: 0 0 16px 0; color: #374151; font-size: 16px; line-height: 1.6;">
  We're thrilled to have you join our community of mindful practitioners committed to personal growth and transformation.
</p>

<p style="margin: 0 0 16px 0; color: #374151; font-size: 16px; line-height: 1.6;">
  Your journey to a thriving, wealthy life starts now. Here's what you can explore:
</p>

<table role="presentation" style="width: 100%; margin: 20px 0;">
  <tr>
    <td style="padding: 15px; background-color: #f3f4f6; border-radius: 6px; margin-bottom: 10px;">
      <strong style="color: ${BRAND_COLOR};">🧘 Guided Meditations</strong><br>
      <span style="color: #6b7280; font-size: 14px;">Transform your mind with expertly crafted meditation sessions</span>
    </td>
  </tr>
  <tr>
    <td style="padding: 15px; background-color: #f3f4f6; border-radius: 6px; margin-bottom: 10px;">
      <strong style="color: ${BRAND_COLOR};">💭 Daily Affirmations</strong><br>
      <span style="color: #6b7280; font-size: 14px;">Reprogram your beliefs with powerful affirmations</span>
    </td>
  </tr>
  <tr>
    <td style="padding: 15px; background-color: #f3f4f6; border-radius: 6px; margin-bottom: 10px;">
      <strong style="color: ${BRAND_COLOR};">📊 Progress Tracking</strong><br>
      <span style="color: #6b7280; font-size: 14px;">Watch your transformation unfold with detailed analytics</span>
    </td>
  </tr>
  <tr>
    <td style="padding: 15px; background-color: #f3f4f6; border-radius: 6px;">
      <strong style="color: ${BRAND_COLOR};">🤖 AI Voice Coach</strong><br>
      <span style="color: #6b7280; font-size: 14px;">Get personalized guidance with our intelligent AI coach</span>
    </td>
  </tr>
</table>

${ctaButton('Start Your Journey', params.ctaUrl)}

<p style="margin: 20px 0 0 0; color: #6b7280; font-size: 14px; line-height: 1.6;">
  Need help getting started? Reply to this email or visit our <a href="https://app.thrivewealthylife.com/help" style="color: ${BRAND_COLOR}; text-decoration: none;">Help Center</a>.
</p>
  `.trim();

  return {
    subject: '🎉 Welcome to Thrive Wealthy Life - Your Journey Begins!',
    html: emailWrapper(content)
  };
}

/**
 * Password Reset Email Template
 */
export function passwordResetTemplate(params: {
  resetUrl: string;
  expiresIn?: string;
}): EmailTemplate {
  const expiryTime = params.expiresIn || '1 hour';
  
  const content = `
<h2 style="margin: 0 0 20px 0; color: #111827; font-size: 24px; font-weight: 700;">
  Reset Your Password 🔐
</h2>

<p style="margin: 0 0 16px 0; color: #374151; font-size: 16px; line-height: 1.6;">
  We received a request to reset your password for your Thrive Wealthy Life account.
</p>

<p style="margin: 0 0 16px 0; color: #374151; font-size: 16px; line-height: 1.6;">
  Click the button below to create a new password:
</p>

${ctaButton('Reset Password', params.resetUrl)}

<div style="margin: 30px 0; padding: 15px; background-color: #fef3c7; border-left: 4px solid #f59e0b; border-radius: 4px;">
  <p style="margin: 0; color: #92400e; font-size: 14px; line-height: 1.6;">
    ⚠️ <strong>Security Notice:</strong> This link expires in ${expiryTime}. If you didn't request this reset, please ignore this email or contact support if you have concerns.
  </p>
</div>

<p style="margin: 20px 0 0 0; color: #6b7280; font-size: 14px; line-height: 1.6;">
  For security reasons, this link can only be used once and will expire soon.
</p>
  `.trim();

  return {
    subject: '🔐 Reset Your Thrive Wealthy Life Password',
    html: emailWrapper(content)
  };
}

/**
 * Subscription Confirmation Email Template
 */
export function subscriptionConfirmationTemplate(params: {
  planName: string;
  manageUrl: string;
}): EmailTemplate {
  const content = `
<h2 style="margin: 0 0 20px 0; color: #111827; font-size: 24px; font-weight: 700;">
  Subscription Activated! 🎊
</h2>

<p style="margin: 0 0 16px 0; color: #374151; font-size: 16px; line-height: 1.6;">
  Thank you for subscribing to <strong>${params.planName}</strong>! Your subscription is now active.
</p>

<div style="margin: 25px 0; padding: 20px; background-color: #f0fdf4; border-radius: 8px; border: 2px solid #86efac;">
  <p style="margin: 0 0 10px 0; color: #166534; font-size: 18px; font-weight: 600;">
    ✨ Premium Benefits Now Unlocked:
  </p>
  <ul style="margin: 0; padding-left: 20px; color: #166534;">
    <li style="margin: 8px 0;">Unlimited access to all meditations & exercises</li>
    <li style="margin: 8px 0;">AI Voice Coach with unlimited conversations</li>
    <li style="margin: 8px 0;">Complete 6 Pillars transformation course</li>
    <li style="margin: 8px 0;">Advanced progress tracking & analytics</li>
    <li style="margin: 8px 0;">Priority customer support</li>
  </ul>
</div>

${ctaButton('Access Your Dashboard', 'https://app.thrivewealthylife.com/today')}

<p style="margin: 25px 0 16px 0; color: #374151; font-size: 16px; line-height: 1.6;">
  <strong>Manage Your Subscription:</strong><br>
  You can update your payment method, change plans, or cancel anytime from your account settings.
</p>

${ctaButton('Manage Subscription', params.manageUrl)}

<p style="margin: 20px 0 0 0; color: #6b7280; font-size: 14px; line-height: 1.6;">
  Questions about your subscription? We're here to help! Reply to this email or visit our support center.
</p>
  `.trim();

  return {
    subject: '🎊 Your Thrive Wealthy Life Subscription is Active!',
    html: emailWrapper(content)
  };
}

/**
 * Payment Receipt Email Template
 */
export function paymentReceiptTemplate(params: {
  amount: string;
  currency?: string;
  invoiceNumber?: string;
  paidAtIso?: string;
  planName?: string;
}): EmailTemplate {
  const currency = params.currency?.toUpperCase() || 'USD';
  const currencySymbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency;
  const date = params.paidAtIso ? new Date(params.paidAtIso).toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  }) : new Date().toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  const content = `
<h2 style="margin: 0 0 20px 0; color: #111827; font-size: 24px; font-weight: 700;">
  Payment Receipt 📧
</h2>

<p style="margin: 0 0 16px 0; color: #374151; font-size: 16px; line-height: 1.6;">
  Thank you for your payment! Here's your receipt for your records.
</p>

<table role="presentation" style="width: 100%; margin: 25px 0; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
  <tr style="background-color: #f9fafb;">
    <td style="padding: 15px; border-bottom: 1px solid #e5e7eb;">
      <strong style="color: #374151;">Amount Paid:</strong>
    </td>
    <td style="padding: 15px; border-bottom: 1px solid #e5e7eb; text-align: right;">
      <strong style="color: #111827; font-size: 18px;">${currencySymbol}${params.amount}</strong>
    </td>
  </tr>
  ${params.planName ? `
  <tr>
    <td style="padding: 15px; border-bottom: 1px solid #e5e7eb;">
      <strong style="color: #374151;">Plan:</strong>
    </td>
    <td style="padding: 15px; border-bottom: 1px solid #e5e7eb; text-align: right;">
      ${params.planName}
    </td>
  </tr>
  ` : ''}
  <tr style="background-color: #f9fafb;">
    <td style="padding: 15px; border-bottom: 1px solid #e5e7eb;">
      <strong style="color: #374151;">Date:</strong>
    </td>
    <td style="padding: 15px; border-bottom: 1px solid #e5e7eb; text-align: right;">
      ${date}
    </td>
  </tr>
  ${params.invoiceNumber ? `
  <tr>
    <td style="padding: 15px;">
      <strong style="color: #374151;">Invoice #:</strong>
    </td>
    <td style="padding: 15px; text-align: right;">
      ${params.invoiceNumber}
    </td>
  </tr>
  ` : ''}
</table>

<p style="margin: 20px 0 0 0; color: #6b7280; font-size: 14px; line-height: 1.6;">
  This is an automated receipt. For billing questions, please contact support or visit your account settings.
</p>
  `.trim();

  return {
    subject: `📧 Payment Receipt - ${currencySymbol}${params.amount} ${currency}`,
    html: emailWrapper(content)
  };
}

/**
 * Re-engagement Email Template (for inactive users)
 */
export function reengagementTemplate(params: {
  name?: string;
  tips?: string[];
  ctaUrl: string;
}): EmailTemplate {
  const displayName = params.name || 'Friend';
  const tips = params.tips || [
    'Start with just 5 minutes of meditation daily',
    'Use morning affirmations to set your day',
    'Track your mood to see patterns',
    'Try the AI Voice Coach for personalized guidance'
  ];

  const content = `
<h2 style="margin: 0 0 20px 0; color: #111827; font-size: 24px; font-weight: 700;">
  We Miss You, ${displayName}! 💙
</h2>

<p style="margin: 0 0 16px 0; color: #374151; font-size: 16px; line-height: 1.6;">
  It's been a while since your last visit. Your transformation journey is waiting for you!
</p>

<div style="margin: 25px 0; padding: 20px; background-color: #eff6ff; border-radius: 8px; border-left: 4px solid ${BRAND_COLOR};">
  <p style="margin: 0 0 15px 0; color: #1e40af; font-size: 16px; font-weight: 600;">
    🌟 Quick Tips to Get Back on Track:
  </p>
  <ul style="margin: 0; padding-left: 20px; color: #1e40af;">
    ${tips.map(tip => `<li style="margin: 8px 0;">${tip}</li>`).join('')}
  </ul>
</div>

<p style="margin: 20px 0 16px 0; color: #374151; font-size: 16px; line-height: 1.6;">
  Even small steps create big changes. Your future self will thank you for continuing this journey.
</p>

${ctaButton('Continue Your Journey', params.ctaUrl)}

<p style="margin: 20px 0 0 0; color: #6b7280; font-size: 14px; line-height: 1.6;">
  Remember: Progress over perfection. Every day is a new opportunity to thrive.
</p>
  `.trim();

  return {
    subject: '💙 Your Transformation Journey Awaits - Come Back!',
    html: emailWrapper(content)
  };
}

/**
 * Order Confirmation Email Template (for purchases)
 */
export function orderConfirmationTemplate(params: {
  orderNumber: string;
  items: Array<{ name: string; quantity: number; price: string }>;
  total: string;
  currency?: string;
}): EmailTemplate {
  const currency = params.currency?.toUpperCase() || 'USD';
  const currencySymbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency;

  const content = `
<h2 style="margin: 0 0 20px 0; color: #111827; font-size: 24px; font-weight: 700;">
  Order Confirmation 🎉
</h2>

<p style="margin: 0 0 16px 0; color: #374151; font-size: 16px; line-height: 1.6;">
  Thank you for your purchase! Your order has been confirmed.
</p>

<div style="margin: 25px 0; padding: 15px; background-color: #f3f4f6; border-radius: 8px;">
  <p style="margin: 0; color: #374151; font-size: 14px;">
    <strong>Order Number:</strong> ${params.orderNumber}
  </p>
</div>

<table role="presentation" style="width: 100%; margin: 25px 0; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
  <thead>
    <tr style="background-color: #f9fafb;">
      <th style="padding: 15px; text-align: left; border-bottom: 2px solid #e5e7eb;">Item</th>
      <th style="padding: 15px; text-align: center; border-bottom: 2px solid #e5e7eb;">Qty</th>
      <th style="padding: 15px; text-align: right; border-bottom: 2px solid #e5e7eb;">Price</th>
    </tr>
  </thead>
  <tbody>
    ${params.items.map((item, index) => `
      <tr style="${index % 2 === 0 ? 'background-color: #ffffff;' : 'background-color: #f9fafb;'}">
        <td style="padding: 15px; border-bottom: 1px solid #e5e7eb;">${item.name}</td>
        <td style="padding: 15px; text-align: center; border-bottom: 1px solid #e5e7eb;">${item.quantity}</td>
        <td style="padding: 15px; text-align: right; border-bottom: 1px solid #e5e7eb;">${currencySymbol}${item.price}</td>
      </tr>
    `).join('')}
    <tr style="background-color: #f0fdf4;">
      <td colspan="2" style="padding: 15px; font-weight: 700;">Total:</td>
      <td style="padding: 15px; text-align: right; font-weight: 700; font-size: 18px;">${currencySymbol}${params.total}</td>
    </tr>
  </tbody>
</table>

${ctaButton('View Order Details', 'https://app.thrivewealthylife.com/settings?tab=orders')}

<p style="margin: 20px 0 0 0; color: #6b7280; font-size: 14px; line-height: 1.6;">
  Questions about your order? Contact our support team anytime.
</p>
  `.trim();

  return {
    subject: `🎉 Order Confirmation - #${params.orderNumber}`,
    html: emailWrapper(content)
  };
}