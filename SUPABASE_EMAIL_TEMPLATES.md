# 📧 Supabase Email Templates - Branded

Copy and paste these templates into your Supabase Dashboard → Authentication → Email Templates

**Brand Colors:**
- Primary: #2563eb (Blue)
- Secondary: #9333ea (Purple)
- Background: #f8fafc
- Text: #1e293b

---

## 1. 🎉 Confirm Signup Template

**Path:** Supabase Dashboard → Authentication → Email Templates → Confirm Signup

**Subject:**
```
Confirm your Thrive Wealthy Life account
```

**Template:**
```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Confirm Your Account</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f8fafc;">
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #f8fafc;">
    <tr>
      <td style="padding: 40px 20px;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);">
          
          <!-- Header with Gradient -->
          <tr>
            <td style="background: linear-gradient(135deg, #2563eb 0%, #9333ea 100%); padding: 40px 30px; text-align: center; border-radius: 12px 12px 0 0;">
              <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700; letter-spacing: -0.5px;">
                🎉 Welcome to Thrive Wealthy Life
              </h1>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 40px 30px;">
              <p style="margin: 0 0 20px; color: #1e293b; font-size: 16px; line-height: 1.6;">
                Thank you for joining Thrive Wealthy Life! We're excited to have you start your transformation journey.
              </p>
              
              <p style="margin: 0 0 30px; color: #1e293b; font-size: 16px; line-height: 1.6;">
                To get started, please confirm your email address by clicking the button below:
              </p>

              <!-- CTA Button -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td style="text-align: center; padding: 0 0 30px;">
                    <a href="{{ .ConfirmationURL }}" style="display: inline-block; background: linear-gradient(135deg, #2563eb 0%, #9333ea 100%); color: #ffffff; text-decoration: none; padding: 16px 40px; border-radius: 8px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);">
                      ✨ Confirm Email Address
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Features Box -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #f8fafc; border-radius: 8px; padding: 20px; margin: 0 0 30px;">
                <tr>
                  <td>
                    <p style="margin: 0 0 15px; color: #1e293b; font-size: 14px; font-weight: 600;">
                      What's waiting for you:
                    </p>
                    <ul style="margin: 0; padding: 0 0 0 20px; color: #475569; font-size: 14px; line-height: 1.8;">
                      <li style="margin: 0 0 8px;">🧘 Guided meditation and mindfulness exercises</li>
                      <li style="margin: 0 0 8px;">🎯 Personalized transformation journeys</li>
                      <li style="margin: 0 0 8px;">💬 AI-powered coaching and support</li>
                      <li style="margin: 0 0 8px;">📊 Track your progress and celebrate wins</li>
                      <li style="margin: 0;">🌟 Join a community of like-minded individuals</li>
                    </ul>
                  </td>
                </tr>
              </table>

              <!-- Alternative Link -->
              <p style="margin: 0 0 20px; color: #64748b; font-size: 14px; line-height: 1.6;">
                If the button doesn't work, copy and paste this link into your browser:
              </p>
              <p style="margin: 0 0 30px; color: #2563eb; font-size: 13px; word-break: break-all; background-color: #f8fafc; padding: 12px; border-radius: 6px; border-left: 3px solid #2563eb;">
                {{ .ConfirmationURL }}
              </p>

              <!-- Security Notice -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #fef3c7; border-radius: 8px; padding: 15px; border-left: 4px solid #f59e0b;">
                <tr>
                  <td>
                    <p style="margin: 0; color: #92400e; font-size: 13px; line-height: 1.6;">
                      <strong>🔒 Security Note:</strong> This confirmation link will expire in 24 hours. If you didn't create this account, please ignore this email.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 30px; background-color: #f8fafc; border-radius: 0 0 12px 12px; text-align: center;">
              <p style="margin: 0 0 10px; color: #64748b; font-size: 14px;">
                Need help? Email us at <a href="mailto:support@thrivewealthylife.com" style="color: #2563eb; text-decoration: none;">support@thrivewealthylife.com</a>
              </p>
              <p style="margin: 0; color: #94a3b8; font-size: 12px;">
                © 2025 Thrive Wealthy Life. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
```

---

## 2. 🔐 Reset Password Template

**Path:** Supabase Dashboard → Authentication → Email Templates → Reset Password

**Subject:**
```
Reset your Thrive Wealthy Life password
```

**Template:**
```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Your Password</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f8fafc;">
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #f8fafc;">
    <tr>
      <td style="padding: 40px 20px;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);">
          
          <!-- Header with Gradient -->
          <tr>
            <td style="background: linear-gradient(135deg, #2563eb 0%, #9333ea 100%); padding: 40px 30px; text-align: center; border-radius: 12px 12px 0 0;">
              <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700; letter-spacing: -0.5px;">
                🔐 Reset Your Password
              </h1>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 40px 30px;">
              <p style="margin: 0 0 20px; color: #1e293b; font-size: 16px; line-height: 1.6;">
                We received a request to reset your password for your Thrive Wealthy Life account.
              </p>
              
              <p style="margin: 0 0 30px; color: #1e293b; font-size: 16px; line-height: 1.6;">
                Click the button below to create a new password:
              </p>

              <!-- CTA Button -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td style="text-align: center; padding: 0 0 30px;">
                    <a href="{{ .ConfirmationURL }}" style="display: inline-block; background: linear-gradient(135deg, #2563eb 0%, #9333ea 100%); color: #ffffff; text-decoration: none; padding: 16px 40px; border-radius: 8px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);">
                      🔑 Reset Password
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Alternative Link -->
              <p style="margin: 0 0 20px; color: #64748b; font-size: 14px; line-height: 1.6;">
                If the button doesn't work, copy and paste this link into your browser:
              </p>
              <p style="margin: 0 0 30px; color: #2563eb; font-size: 13px; word-break: break-all; background-color: #f8fafc; padding: 12px; border-radius: 6px; border-left: 3px solid #2563eb;">
                {{ .ConfirmationURL }}
              </p>

              <!-- Security Warnings -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #fef3c7; border-radius: 8px; padding: 15px; border-left: 4px solid #f59e0b; margin: 0 0 20px;">
                <tr>
                  <td>
                    <p style="margin: 0; color: #92400e; font-size: 13px; line-height: 1.6;">
                      <strong>⏰ Important:</strong> This password reset link will expire in 1 hour for security reasons.
                    </p>
                  </td>
                </tr>
              </table>

              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #fee2e2; border-radius: 8px; padding: 15px; border-left: 4px solid #ef4444;">
                <tr>
                  <td>
                    <p style="margin: 0; color: #991b1b; font-size: 13px; line-height: 1.6;">
                      <strong>🔒 Security Alert:</strong> If you didn't request this password reset, please ignore this email and ensure your account is secure. Your password will remain unchanged.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 30px; background-color: #f8fafc; border-radius: 0 0 12px 12px; text-align: center;">
              <p style="margin: 0 0 10px; color: #64748b; font-size: 14px;">
                Need help? Email us at <a href="mailto:support@thrivewealthylife.com" style="color: #2563eb; text-decoration: none;">support@thrivewealthylife.com</a>
              </p>
              <p style="margin: 0; color: #94a3b8; font-size: 12px;">
                © 2025 Thrive Wealthy Life. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
```

---

## 3. ✨ Magic Link Template

**Path:** Supabase Dashboard → Authentication → Email Templates → Magic Link

**Subject:**
```
Your Thrive Wealthy Life login link
```

**Template:**
```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Magic Link Login</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f8fafc;">
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #f8fafc;">
    <tr>
      <td style="padding: 40px 20px;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);">
          
          <!-- Header with Gradient -->
          <tr>
            <td style="background: linear-gradient(135deg, #2563eb 0%, #9333ea 100%); padding: 40px 30px; text-align: center; border-radius: 12px 12px 0 0;">
              <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700; letter-spacing: -0.5px;">
                ✨ Your Magic Login Link
              </h1>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 40px 30px;">
              <p style="margin: 0 0 20px; color: #1e293b; font-size: 16px; line-height: 1.6;">
                Click the button below to instantly log in to your Thrive Wealthy Life account:
              </p>

              <!-- CTA Button -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td style="text-align: center; padding: 0 0 30px;">
                    <a href="{{ .ConfirmationURL }}" style="display: inline-block; background: linear-gradient(135deg, #2563eb 0%, #9333ea 100%); color: #ffffff; text-decoration: none; padding: 16px 40px; border-radius: 8px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);">
                      🚀 Log In Now
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Alternative Link -->
              <p style="margin: 0 0 20px; color: #64748b; font-size: 14px; line-height: 1.6;">
                If the button doesn't work, copy and paste this link into your browser:
              </p>
              <p style="margin: 0 0 30px; color: #2563eb; font-size: 13px; word-break: break-all; background-color: #f8fafc; padding: 12px; border-radius: 6px; border-left: 3px solid #2563eb;">
                {{ .ConfirmationURL }}
              </p>

              <!-- Security Notice -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #dbeafe; border-radius: 8px; padding: 15px; border-left: 4px solid #2563eb; margin: 0 0 20px;">
                <tr>
                  <td>
                    <p style="margin: 0; color: #1e40af; font-size: 13px; line-height: 1.6;">
                      <strong>💡 No password needed!</strong> This magic link allows you to log in securely without entering your password.
                    </p>
                  </td>
                </tr>
              </table>

              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #fef3c7; border-radius: 8px; padding: 15px; border-left: 4px solid #f59e0b;">
                <tr>
                  <td>
                    <p style="margin: 0; color: #92400e; font-size: 13px; line-height: 1.6;">
                      <strong>⏰ Expires Soon:</strong> This link will expire in 1 hour for your security. If you didn't request this, please ignore this email.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 30px; background-color: #f8fafc; border-radius: 0 0 12px 12px; text-align: center;">
              <p style="margin: 0 0 10px; color: #64748b; font-size: 14px;">
                Need help? Email us at <a href="mailto:support@thrivewealthylife.com" style="color: #2563eb; text-decoration: none;">support@thrivewealthylife.com</a>
              </p>
              <p style="margin: 0; color: #94a3b8; font-size: 12px;">
                © 2025 Thrive Wealthy Life. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
```

---

## 4. 📧 Change Email Address Template

**Path:** Supabase Dashboard → Authentication → Email Templates → Change Email Address

**Subject:**
```
Confirm your new email address
```

**Template:**
```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Confirm Email Change</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f8fafc;">
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #f8fafc;">
    <tr>
      <td style="padding: 40px 20px;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);">
          
          <!-- Header with Gradient -->
          <tr>
            <td style="background: linear-gradient(135deg, #2563eb 0%, #9333ea 100%); padding: 40px 30px; text-align: center; border-radius: 12px 12px 0 0;">
              <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700; letter-spacing: -0.5px;">
                📧 Confirm Email Change
              </h1>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 40px 30px;">
              <p style="margin: 0 0 20px; color: #1e293b; font-size: 16px; line-height: 1.6;">
                You recently requested to change the email address associated with your Thrive Wealthy Life account.
              </p>
              
              <p style="margin: 0 0 30px; color: #1e293b; font-size: 16px; line-height: 1.6;">
                To complete this change, please confirm your new email address by clicking the button below:
              </p>

              <!-- CTA Button -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td style="text-align: center; padding: 0 0 30px;">
                    <a href="{{ .ConfirmationURL }}" style="display: inline-block; background: linear-gradient(135deg, #2563eb 0%, #9333ea 100%); color: #ffffff; text-decoration: none; padding: 16px 40px; border-radius: 8px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);">
                      ✅ Confirm New Email
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Alternative Link -->
              <p style="margin: 0 0 20px; color: #64748b; font-size: 14px; line-height: 1.6;">
                If the button doesn't work, copy and paste this link into your browser:
              </p>
              <p style="margin: 0 0 30px; color: #2563eb; font-size: 13px; word-break: break-all; background-color: #f8fafc; padding: 12px; border-radius: 6px; border-left: 3px solid #2563eb;">
                {{ .ConfirmationURL }}
              </p>

              <!-- Security Warnings -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #dbeafe; border-radius: 8px; padding: 15px; border-left: 4px solid #2563eb; margin: 0 0 20px;">
                <tr>
                  <td>
                    <p style="margin: 0; color: #1e40af; font-size: 13px; line-height: 1.6;">
                      <strong>📬 What happens next:</strong> Once confirmed, this will become your new login email address. All future communications will be sent to this address.
                    </p>
                  </td>
                </tr>
              </table>

              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #fee2e2; border-radius: 8px; padding: 15px; border-left: 4px solid #ef4444;">
                <tr>
                  <td>
                    <p style="margin: 0; color: #991b1b; font-size: 13px; line-height: 1.6;">
                      <strong>🔒 Security Alert:</strong> If you didn't request this email change, please ignore this email and contact support immediately. Your email address will not be changed unless you confirm it.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 30px; background-color: #f8fafc; border-radius: 0 0 12px 12px; text-align: center;">
              <p style="margin: 0 0 10px; color: #64748b; font-size: 14px;">
                Need help? Email us at <a href="mailto:support@thrivewealthylife.com" style="color: #2563eb; text-decoration: none;">support@thrivewealthylife.com</a>
              </p>
              <p style="margin: 0; color: #94a3b8; font-size: 12px;">
                © 2025 Thrive Wealthy Life. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
```

---

## 🚀 How to Apply These Templates

### Step 1: Go to Supabase Dashboard
```
https://supabase.com/dashboard/project/YOUR_PROJECT_ID/auth/templates
```

### Step 2: Update Each Template
1. Click on each email template (Confirm Signup, Reset Password, etc.)
2. Replace the entire HTML content with the branded template above
3. Update the subject line
4. Click "Save"

### Step 3: Configure SMTP (Optional but Recommended)
Go to: Project Settings → Auth → SMTP Settings

```
Enable Custom SMTP: ON
SMTP Host: smtp.resend.com
SMTP Port: 587
SMTP User: resend
SMTP Password: YOUR_RESEND_API_KEY (from .env.local)
Sender Email: maf@app.thrivewealthylife.com
Sender Name: Thrive Wealthy Life
```

### Step 4: Test Each Email
1. **Test Signup Confirmation:**
   - Register a new account
   - Check inbox for branded confirmation email

2. **Test Password Reset:**
   - Go to login page
   - Click "Forgot Password"
   - Check inbox for branded reset email

3. **Test Magic Link:**
   - Use magic link login option
   - Check inbox for branded login email

4. **Test Email Change:**
   - Go to settings
   - Change email address
   - Check inbox for branded confirmation email

---

## ✅ Verification Checklist

After applying templates, verify:
- [ ] All emails use your brand colors (blue/purple gradient)
- [ ] Logo or brand name appears in header
- [ ] Buttons are styled with gradient
- [ ] Links work correctly
- [ ] Mobile responsive (test on phone)
- [ ] Security warnings are visible
- [ ] Footer contains correct contact info
- [ ] Subject lines are clear and branded

---

## 🎨 Customization Tips

**Change Colors:**
Find and replace these hex codes:
- `#2563eb` → Your primary color
- `#9333ea` → Your secondary color
- `#f8fafc` → Your background color

**Change Logo:**
Replace the emoji in the `<h1>` tag with:
```html
<img src="https://yourdomain.com/logo.png" alt="Logo" style="max-width: 200px; height: auto;" />
```

**Change Support Email:**
Find `support@thrivewealthylife.com` and replace with your actual support email.

---

## 🔥 Benefits of These Templates

✅ **Consistent Branding** - All auth emails match your app design
✅ **Professional Design** - Beautiful gradients and modern layout
✅ **Mobile Responsive** - Looks great on all devices
✅ **Security Focused** - Clear warnings and expiration notices
✅ **Accessibility** - Semantic HTML and good contrast ratios
✅ **Email Client Compatible** - Works in Gmail, Outlook, Apple Mail, etc.

---

Your Supabase email templates are now production-ready! 🎉