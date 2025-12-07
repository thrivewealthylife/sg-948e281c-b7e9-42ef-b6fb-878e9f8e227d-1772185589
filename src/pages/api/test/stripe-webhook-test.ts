import type { NextApiRequest, NextApiResponse } from "next";
import Stripe from "stripe";
import { envStripeSecretKey } from "@/lib/env";

type ValidationResult = {
  hasRequiredEvents: boolean;
  missingEvents: string[];
  isActive: boolean;
};

type TestResponse = {
  success: boolean;
  message: string;
  details?: {
    account?: any;
    webhook?: any;
    validation?: ValidationResult;
    [key: string]: any;
  };
  error?: string;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<TestResponse>
) {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method not allowed. Use POST."
    });
  }

  const secretKey = envStripeSecretKey();
  if (!secretKey) {
    return res.status(500).json({
      success: false,
      message: "Stripe secret key not configured"
    });
  }

  const stripe = new Stripe(secretKey, { apiVersion: "2024-11-20.acacia" as any });

  try {
    // Test 1: Verify Stripe connection
    const account = await stripe.accounts.retrieve();
    
    // Test 2: List webhook endpoints
    const webhooks = await stripe.webhookEndpoints.list({ limit: 10 });
    
    // Find the webhook endpoint
    // We look for one that matches a likely production URL pattern or the one recently updated
    const webhook = webhooks.data.find(
      wh => !wh.url.includes("localhost") && !wh.url.includes("softgen.dev")
    );

    if (!webhook) {
      return res.status(200).json({
        success: false,
        message: "No production webhook endpoint found. Make sure you've updated the URL in Stripe Dashboard to your production domain.",
        details: {
          account: {
            id: account.id,
            email: account.email,
            country: account.country
          },
          totalWebhooks: webhooks.data.length,
          foundWebhooks: webhooks.data.map(wh => ({
            id: wh.id,
            url: wh.url,
            status: wh.status
          }))
        }
      });
    }

    // Test 3: Check webhook configuration
    const requiredEvents = [
      "checkout.session.completed",
      "customer.subscription.created",
      "customer.subscription.updated"
    ];

    const missingEvents = requiredEvents.filter(
      event => !webhook.enabled_events.includes(event as any)
    );

    const validation: ValidationResult = {
      hasRequiredEvents: missingEvents.length === 0,
      missingEvents: missingEvents,
      isActive: webhook.status === "enabled"
    };

    const testResults = {
      account: {
        id: account.id,
        email: account.email,
        country: account.country
      },
      webhook: {
        id: webhook.id,
        url: webhook.url,
        status: webhook.status,
        enabled_events: webhook.enabled_events,
        api_version: webhook.api_version
      },
      validation
    };

    const isFullyConfigured = 
      validation.hasRequiredEvents && 
      validation.isActive;

    return res.status(200).json({
      success: isFullyConfigured,
      message: isFullyConfigured 
        ? "✅ Webhook is fully configured!"
        : "⚠️ Webhook needs configuration adjustments",
      details: testResults
    });

  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: "Error testing webhook configuration",
      error: error.message
    });
  }
}