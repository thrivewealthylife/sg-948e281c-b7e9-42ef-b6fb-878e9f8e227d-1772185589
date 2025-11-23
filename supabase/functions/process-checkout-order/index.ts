import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE',
};

interface StripeCheckoutEvent {
  userId: string;
  sessionId: string;
  amountTotal: number;
  currency: string;
  customerEmail: string;
  metadata?: Record<string, string>;
}

async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { userId, sessionId, amountTotal, currency, customerEmail, metadata } = await req.json() as StripeCheckoutEvent;

    if (!userId || !sessionId) {
      return new Response(JSON.stringify({ 
        error: "Missing required fields: userId or sessionId" 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 400,
      });
    }

    // Step 1: Retrieve cart items for the user
    const { data: cartItems, error: cartError } = await supabase
      .from("cart_items")
      .select(`
        *,
        products (
          id,
          name,
          price,
          currency
        )
      `)
      .eq("user_id", userId);

    if (cartError) {
      console.error("Error fetching cart items:", cartError);
      return new Response(JSON.stringify({ 
        error: "Failed to fetch cart items",
        details: cartError.message
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      });
    }

    if (!cartItems || cartItems.length === 0) {
      return new Response(JSON.stringify({ 
        error: "No cart items found for user" 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 404,
      });
    }

    // Step 2: Calculate order total
    const orderTotal = cartItems.reduce((total, item) => {
      const itemPrice = item.products?.price || 0;
      return total + (itemPrice * item.quantity);
    }, 0);

    // Step 3: Create order record
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert([{
        user_id: userId,
        stripe_session_id: sessionId,
        total_amount: amountTotal || orderTotal,
        currency: currency || cartItems[0]?.products?.currency || "usd",
        status: "completed",
        customer_email: customerEmail,
        metadata: metadata || {}
      }])
      .select()
      .single();

    if (orderError) {
      console.error("Error creating order:", orderError);
      return new Response(JSON.stringify({ 
        error: "Failed to create order",
        details: orderError.message
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      });
    }

    // Step 4: Create order items
    const orderItems = cartItems.map(item => ({
      order_id: order.id,
      product_id: item.product_id,
      quantity: item.quantity,
      price_at_time: item.products?.price || 0,
      currency: item.products?.currency || currency || "usd"
    }));

    const { error: orderItemsError } = await supabase
      .from("order_items")
      .insert(orderItems);

    if (orderItemsError) {
      console.error("Error creating order items:", orderItemsError);
      // Rollback: delete the order if order items creation fails
      await supabase.from("orders").delete().eq("id", order.id);
      
      return new Response(JSON.stringify({ 
        error: "Failed to create order items",
        details: orderItemsError.message
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      });
    }

    // Step 5: Clear cart items
    const { error: clearCartError } = await supabase
      .from("cart_items")
      .delete()
      .eq("user_id", userId);

    if (clearCartError) {
      console.error("Error clearing cart:", clearCartError);
      // Don't fail the request, just log the error
    }

    // Step 6: Optional - Sync to CRM
    try {
      const crmResponse = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/sync-to-crm`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${Deno.env.get("SUPABASE_ANON_KEY")}`
        },
        body: JSON.stringify({
          userId,
          eventType: "order_completed",
          orderData: {
            orderId: order.id,
            total: amountTotal || orderTotal,
            currency: currency || "usd",
            items: orderItems.length
          }
        })
      });

      if (!crmResponse.ok) {
        console.error("CRM sync failed, but order created successfully");
      }
    } catch (crmError) {
      console.error("CRM sync error:", crmError);
      // Don't fail the order creation if CRM sync fails
    }

    return new Response(JSON.stringify({
      success: true,
      message: "Order created successfully",
      order: {
        id: order.id,
        total: amountTotal || orderTotal,
        currency: currency || "usd",
        itemsCount: orderItems.length
      }
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });

  } catch (error) {
    console.error("Unexpected error:", error);
    return new Response(JSON.stringify({ 
      error: "Internal server error",
      details: error.message
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
}

serve(handler);