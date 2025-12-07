import type { NextApiRequest, NextApiResponse } from "next";
import Stripe from "stripe";
import { envStripeSecretKey } from "@/lib/env";

type TestResponse = {
  success: boolean;
  message: string;
  details?: any;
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
    const productionWebhook = webhooks.data.find(
      wh => !wh.url.includes("softgen.dev") && !wh.url.includes("localhost")
    );

    if (!productionWebhook) {
      return res.status(200).json({
        success: false,
        message: "No production webhook endpoint found",
        details: {
          account: account.id,
          totalWebhooks: webhooks.data.length,
          webhooks: webhooks.data.map(wh => ({
            id: wh.id,
            url: wh.url,
            status: wh.status,
            events: wh.enabled_events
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
      event => !productionWebhook.enabled_events.includes(event)
    );

    const testResults = {
      account: {
        id: account.id,
        email: account.email,
        country: account.country
      },
      webhook: {
        id: productionWebhook.id,
        url: productionWebhook.url,
        status: productionWebhook.status,
        enabled_events: productionWebhook.enabled_events,
        api_version: productionWebhook.api_version
      },
      validation: {
        hasRequiredEvents: missingEvents.length === 0,
        missingEvents: missingEvents,
        isActive: productionWebhook.status === "enabled"
      }
    };

    // Test 4: Send test event to webhook (optional)
    if (req.query.sendTest === "true") {
      try {
        const testEvent = await stripe.webhookEndpoints.createTestEvent(
          productionWebhook.id,
          { event_name: "checkout.session.completed" }
        );
        
        testResults.validation = {
          ...testResults.validation,
          testEventSent: true,
          testEventId: testEvent.id
        };
      } catch (testError: any) {
        testResults.validation = {
          ...testResults.validation,
          testEventSent: false,
          testEventError: testError.message
        };
      }
    }

    const isFullyConfigured = 
      testResults.validation.hasRequiredEvents && 
      testResults.validation.isActive;

    return res.status(200).json({
      success: isFullyConfigured,
      message: isFullyConfigured 
        ? "✅ Webhook is fully configured and ready!"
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