import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import {
  getServiceClient,
  jsonResponse,
  sendOrderConfirmationEmail,
  verifyHmacSha256,
} from "../_shared/razorpay.ts";

serve(async (req) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature") ?? "";
  const webhookSecret = Deno.env.get("RAZORPAY_WEBHOOK_SECRET") ?? "";

  const isValid = await verifyHmacSha256(rawBody, signature, webhookSecret);
  if (!isValid) {
    return jsonResponse({ error: "Invalid webhook signature" }, 400);
  }

  const event = JSON.parse(rawBody);
  const eventId =
    req.headers.get("x-razorpay-event-id") ||
    `${event.event}:${event.payload?.payment?.entity?.id || event.payload?.refund?.entity?.id || event.created_at}`;

  const supabase = getServiceClient();

  // Idempotency check using unique event_id
  const { data: existingLog } = await supabase
    .from("webhook_event_logs")
    .select("id, processed")
    .eq("event_id", eventId)
    .maybeSingle();

  if (existingLog?.processed) {
    return jsonResponse({ status: "already_processed" });
  }

  if (!existingLog) {
    await supabase.from("webhook_event_logs").insert({
      event_id: eventId,
      event_type: event.event,
      payload: event,
      processed: false,
    });
  }

  try {
    const paymentEntity = event.payload?.payment?.entity;
    const refundEntity = event.payload?.refund?.entity;

    if (event.event === "payment.captured" || event.event === "order.paid") {
      const rpOrderId = paymentEntity?.order_id || event.payload?.order?.entity?.id;
      const rpPaymentId = paymentEntity?.id;

      if (rpOrderId) {
        const { data: payRow } = await supabase
          .from("payments")
          .select("*, orders(*, customers(full_name, email))")
          .eq("razorpay_order_id", rpOrderId)
          .maybeSingle();

        if (payRow?.orders && payRow.orders.payment_status !== "successful") {
          const nowIso = new Date().toISOString();
          await supabase
            .from("payments")
            .update({
              razorpay_payment_id: rpPaymentId || payRow.razorpay_payment_id,
              method: paymentEntity?.method || payRow.method,
              status: "captured",
              verified_at: nowIso,
              raw_metadata: paymentEntity || event,
            })
            .eq("id", payRow.id);

          await supabase
            .from("orders")
            .update({
              payment_status: "successful",
              status: "payment_confirmed",
              payment_method: paymentEntity?.method || "razorpay",
              paid_at: nowIso,
            })
            .eq("id", payRow.order_id);

          await supabase.from("order_status_history").insert({
            order_id: payRow.order_id,
            old_status: payRow.orders.status,
            new_status: "payment_confirmed",
            comment: `Webhook reconciled payment (${rpPaymentId || rpOrderId})`,
          });

          const { data: invoice } = await supabase.rpc("generate_gst_invoice", {
            p_order_id: payRow.order_id,
          });

          await sendOrderConfirmationEmail({
            to: payRow.orders.customers?.email,
            customerName: payRow.orders.customers?.full_name || "Customer",
            orderNumber: payRow.orders.order_number,
            invoiceNumber: invoice?.invoice_number,
            totalAmount: Number(payRow.orders.total_amount),
          });
        }
      }
    } else if (event.event === "payment.failed") {
      if (paymentEntity?.order_id) {
        await supabase
          .from("payments")
          .update({
            razorpay_payment_id: paymentEntity.id,
            status: "failed",
            error_code: paymentEntity.error_code || null,
            error_description: paymentEntity.error_description || "Payment failed",
            raw_metadata: paymentEntity,
          })
          .eq("razorpay_order_id", paymentEntity.order_id)
          .neq("status", "captured");
      }
    } else if (event.event === "refund.processed" || event.event === "refund.created") {
      if (refundEntity?.payment_id) {
        const { data: payRow } = await supabase
          .from("payments")
          .select("id, order_id, amount")
          .eq("razorpay_payment_id", refundEntity.payment_id)
          .maybeSingle();

        if (payRow) {
          const refundAmt = Number(refundEntity.amount) / 100;
          const isProcessed = event.event === "refund.processed" || refundEntity.status === "processed";
          await supabase.from("refunds").upsert(
            {
              payment_id: payRow.id,
              order_id: payRow.order_id,
              razorpay_refund_id: refundEntity.id,
              amount: refundAmt,
              currency: refundEntity.currency || "INR",
              status: isProcessed ? "processed" : "pending",
              processed_at: isProcessed ? new Date().toISOString() : null,
              raw_metadata: refundEntity,
            },
            { onConflict: "razorpay_refund_id" }
          );

          if (isProcessed) {
            const fullRefund = refundAmt >= Number(payRow.amount);
            await supabase
              .from("payments")
              .update({ status: fullRefund ? "refunded" : "partially_refunded" })
              .eq("id", payRow.id);

            await supabase
              .from("orders")
              .update({
                payment_status: fullRefund ? "refunded" : "partially_refunded",
                status: fullRefund ? "refunded" : undefined,
              })
              .eq("id", payRow.order_id);
          }
        }
      }
    }

    await supabase
      .from("webhook_event_logs")
      .update({ processed: true, processed_at: new Date().toISOString() })
      .eq("event_id", eventId);

    return jsonResponse({ status: "ok" });
  } catch (err) {
    await supabase
      .from("webhook_event_logs")
      .update({ error_message: err.message || "Webhook processing error" })
      .eq("event_id", eventId);
    return jsonResponse({ error: err.message || "Webhook error" }, 500);
  }
});
