import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { getCorsHeaders, getServiceClient, jsonResponse, razorpayRequest } from "../_shared/razorpay.ts";

serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: getCorsHeaders(origin) });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const supabase = getServiceClient();
    const token = authHeader.slice(7);
    const { data: userData, error: authErr } = await supabase.auth.getUser(token);
    if (authErr || !userData?.user) {
      return jsonResponse({ error: "Invalid session" }, 401);
    }

    // Verify caller is active admin/super_admin/manager
    const { data: staff } = await supabase
      .from("staff_members")
      .select("role, is_active")
      .eq("profile_id", userData.user.id)
      .eq("is_active", true)
      .maybeSingle();

    if (!staff || !["super_admin", "admin", "manager"].includes(staff.role)) {
      return jsonResponse({ error: "Insufficient permissions for refund" }, 403);
    }

    const { payment_id, amount, reason } = await req.json();
    if (!payment_id) {
      return jsonResponse({ error: "payment_id is required" }, 400);
    }

    const { data: payRow, error: payErr } = await supabase
      .from("payments")
      .select("*, orders(id, order_number, status)")
      .eq("id", payment_id)
      .single();

    if (payErr || !payRow || !payRow.razorpay_payment_id) {
      return jsonResponse({ error: "Captured Razorpay payment not found" }, 404);
    }

    const refundAmount = Number(amount ?? payRow.amount);
    if (refundAmount <= 0 || refundAmount > Number(payRow.amount)) {
      return jsonResponse({ error: "Invalid refund amount" }, 400);
    }

    const rpRefund = await razorpayRequest(`/payments/${payRow.razorpay_payment_id}/refund`, "POST", {
      amount: Math.round(refundAmount * 100),
      notes: { reason: reason || "Admin initiated refund", order_number: payRow.orders?.order_number },
    });

    const isProcessed = rpRefund.status === "processed";
    const { data: refundRow } = await supabase
      .from("refunds")
      .insert({
        payment_id: payRow.id,
        order_id: payRow.order_id,
        razorpay_refund_id: rpRefund.id,
        amount: refundAmount,
        currency: "INR",
        reason: reason || null,
        status: isProcessed ? "processed" : "pending",
        initiated_by: userData.user.id,
        processed_at: isProcessed ? new Date().toISOString() : null,
        raw_metadata: rpRefund,
      })
      .select()
      .single();

    const fullRefund = refundAmount >= Number(payRow.amount);
    await supabase
      .from("payments")
      .update({ status: fullRefund ? "refunded" : "partially_refunded" })
      .eq("id", payRow.id);

    await supabase
      .from("orders")
      .update({
        payment_status: fullRefund ? "refunded" : "partially_refunded",
        status: fullRefund ? "refunded" : payRow.orders?.status,
      })
      .eq("id", payRow.order_id);

    await supabase.from("order_status_history").insert({
      order_id: payRow.order_id,
      old_status: payRow.orders?.status,
      new_status: fullRefund ? "refunded" : payRow.orders?.status,
      comment: `Refund of ₹${refundAmount.toFixed(2)} initiated (${rpRefund.id})`,
      changed_by: userData.user.id,
    });

    return jsonResponse({ refund: refundRow });
  } catch (err) {
    return jsonResponse({ error: err.message || "Refund failed" }, 500);
  }
});
