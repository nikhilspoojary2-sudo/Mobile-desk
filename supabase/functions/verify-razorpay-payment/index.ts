import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import {
  getCorsHeaders,
  getServiceClient,
  jsonResponse,
  razorpayRequest,
  sendOrderConfirmationEmail,
  verifyHmacSha256,
} from "../_shared/razorpay.ts";

serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: getCorsHeaders(origin) });
  }

  try {
    const { order_id, razorpay_order_id, razorpay_payment_id, razorpay_signature, action, error_reason } =
      await req.json();

    const supabase = getServiceClient();

    // Handle modal dismissal / client failure logging
    if (action === "record_failure") {
      if (razorpay_order_id) {
        await supabase
          .from("payments")
          .update({
            status: "failed",
            error_description: error_reason || "Payment cancelled or failed by user",
          })
          .eq("razorpay_order_id", razorpay_order_id)
          .neq("status", "captured");
      }
      return jsonResponse({ recorded: true });
    }

    if (!order_id || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return jsonResponse({ error: "Missing Razorpay verification fields" }, 400);
    }

    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .select("*, customers(full_name, email)")
      .eq("id", order_id)
      .single();

    if (orderErr || !order) {
      return jsonResponse({ error: "Order not found" }, 404);
    }

    // Idempotency: if already paid, return existing invoice & success
    if (order.payment_status === "successful") {
      const { data: existingInv } = await supabase
        .from("gst_invoices")
        .select("*")
        .eq("order_id", order.id)
        .maybeSingle();
      return jsonResponse({ verified: true, already_paid: true, invoice: existingInv });
    }

    const secret = Deno.env.get("RAZORPAY_KEY_SECRET") ?? "";
    const sigValid = await verifyHmacSha256(
      `${razorpay_order_id}|${razorpay_payment_id}`,
      razorpay_signature,
      secret
    );

    if (!sigValid) {
      await supabase
        .from("payments")
        .update({ status: "failed", error_description: "Invalid HMAC signature" })
        .eq("razorpay_order_id", razorpay_order_id);
      return jsonResponse({ error: "Invalid payment signature" }, 400);
    }

    // Fetch authoritative payment status from Razorpay API
    const rpPayment = await razorpayRequest(`/payments/${razorpay_payment_id}`, "GET");
    const expectedPaise = Math.round(Number(order.total_amount) * 100);

    if (
      rpPayment.order_id !== razorpay_order_id ||
      rpPayment.currency !== "INR" ||
      Number(rpPayment.amount) !== expectedPaise ||
      !["captured", "authorized"].includes(rpPayment.status)
    ) {
      return jsonResponse({ error: "Payment amount, currency, or capture status mismatch" }, 400);
    }

    const nowIso = new Date().toISOString();

    await supabase
      .from("payments")
      .update({
        razorpay_payment_id,
        razorpay_signature,
        method: rpPayment.method || null,
        status: rpPayment.status === "captured" ? "captured" : "authorized",
        verified_at: nowIso,
        raw_metadata: rpPayment,
      })
      .eq("razorpay_order_id", razorpay_order_id);

    await supabase
      .from("orders")
      .update({
        payment_status: "successful",
        status: "payment_confirmed",
        payment_method: rpPayment.method || "razorpay",
        paid_at: nowIso,
      })
      .eq("id", order.id);

    await supabase.from("order_status_history").insert({
      order_id: order.id,
      old_status: order.status,
      new_status: "payment_confirmed",
      comment: `Razorpay payment verified (${rpPayment.method || "online"} · ${razorpay_payment_id})`,
    });

    const { data: invoice } = await supabase.rpc("generate_gst_invoice", { p_order_id: order.id });

    await supabase.from("notifications").insert({
      type: "new_order",
      title: `Payment Confirmed: ${order.order_number}`,
      message: `₹${Number(order.total_amount).toFixed(2)} received via ${rpPayment.method || "Razorpay"}`,
      entity_type: "order",
      entity_id: order.id,
    });

    await sendOrderConfirmationEmail({
      to: order.customers?.email,
      customerName: order.customers?.full_name || "Customer",
      orderNumber: order.order_number,
      invoiceNumber: invoice?.invoice_number,
      totalAmount: Number(order.total_amount),
    });

    return jsonResponse({ verified: true, invoice });
  } catch (err) {
    return jsonResponse({ error: err.message || "Verification failed" }, 500);
  }
});
