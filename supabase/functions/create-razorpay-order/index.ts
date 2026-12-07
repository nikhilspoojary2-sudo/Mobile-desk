import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { getCorsHeaders, getServiceClient, jsonResponse, razorpayRequest } from "../_shared/razorpay.ts";

serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: getCorsHeaders(origin) });
  }

  try {
    const { order_id, customer_email } = await req.json();
    if (!order_id) {
      return jsonResponse({ error: "order_id is required" }, 400);
    }

    const supabase = getServiceClient();

    // Verify order exists and read authoritative total_amount
    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .select("*, customers(id, email, full_name, phone, profile_id), order_items(*)")
      .eq("id", order_id)
      .single();

    if (orderErr || !order) {
      return jsonResponse({ error: "Order not found" }, 404);
    }

    // Validate ownership (either authenticated user matches customer.profile_id or guest email matches)
    const authHeader = req.headers.get("Authorization");
    let authUserId: string | null = null;
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.slice(7);
      const { data: userData } = await supabase.auth.getUser(token);
      authUserId = userData?.user?.id ?? null;
    }

    const ownerMatchesUser = authUserId && order.customers?.profile_id === authUserId;
    const ownerMatchesEmail =
      customer_email &&
      order.customers?.email?.toLowerCase() === String(customer_email).trim().toLowerCase();

    if (!ownerMatchesUser && !ownerMatchesEmail) {
      return jsonResponse({ error: "Unauthorized order access" }, 403);
    }

    if (order.payment_status === "successful") {
      return jsonResponse({ error: "Order is already paid" }, 400);
    }

    const amountPaise = Math.round(Number(order.total_amount) * 100);
    if (amountPaise <= 0) {
      return jsonResponse({ error: "Invalid order amount" }, 400);
    }

    const rpOrder = await razorpayRequest("/orders", "POST", {
      amount: amountPaise,
      currency: "INR",
      receipt: order.order_number,
      notes: {
        internal_order_id: order.id,
        order_number: order.order_number,
      },
    });

    await supabase.from("payments").insert({
      order_id: order.id,
      customer_id: order.customer_id,
      gateway: "razorpay",
      razorpay_order_id: rpOrder.id,
      amount: order.total_amount,
      currency: "INR",
      status: "created",
      items_snapshot: order.order_items ?? [],
      raw_metadata: rpOrder,
    });

    return jsonResponse({
      razorpay_order_id: rpOrder.id,
      amount: rpOrder.amount,
      currency: rpOrder.currency,
      key_id: Deno.env.get("RAZORPAY_KEY_ID") ?? "",
      order_number: order.order_number,
    });
  } catch (err) {
    return jsonResponse({ error: err.message || "Failed to create Razorpay order" }, 500);
  }
});
