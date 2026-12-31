import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export function getCorsHeaders(reqOrigin?: string | null) {
  const configured = (Deno.env.get("APP_URL") || "").replace(/\/+$/, "");
  const allowedOrigins = [configured, "http://localhost:5173", "http://127.0.0.1:5173"].filter(Boolean);

  let origin = "*";
  if (configured) {
    origin = reqOrigin && allowedOrigins.includes(reqOrigin) ? reqOrigin : configured;
  }

  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-razorpay-signature",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
}

export function jsonResponse(body: unknown, status = 200, reqOrigin?: string | null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...getCorsHeaders(reqOrigin), "Content-Type": "application/json" },
  });
}

export function getServiceClient() {
  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!url || !serviceKey) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }
  return createClient(url, serviceKey);
}

export async function verifyHmacSha256(payload: string, signature: string, secret: string): Promise<boolean> {
  if (!payload || !signature || !secret) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const mac = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  const expectedHex = Array.from(new Uint8Array(mac))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  if (expectedHex.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expectedHex.length; i++) {
    diff |= expectedHex.charCodeAt(i) ^ signature.charCodeAt(i);
  }
  return diff === 0;
}

export async function razorpayRequest(path: string, method = "GET", body?: unknown) {
  const keyId = (Deno.env.get("RAZORPAY_KEY_ID") ?? "").trim();
  const keySecret = (Deno.env.get("RAZORPAY_KEY_SECRET") ?? "").trim();
  if (!keyId || !keySecret) {
    throw new Error("Razorpay API credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured.");
  }
  const auth = btoa(`${keyId}:${keySecret}`);
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method,
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.description || `Razorpay API error (${res.status})`);
  }
  return data;
}

export async function sendOrderConfirmationEmail(params: {
  to: string;
  customerName: string;
  orderNumber: string;
  invoiceNumber?: string;
  totalAmount: number;
}) {
  const resendApiKey = Deno.env.get("RESEND_API_KEY");
  const senderEmail = Deno.env.get("SENDER_EMAIL") || "orders@mobiledesk.example";
  const appUrl = (Deno.env.get("APP_URL") || "").replace(/\/$/, "");
  if (!resendApiKey || !params.to) return;

  const trackUrl = appUrl
    ? `${appUrl}/track?order=${encodeURIComponent(params.orderNumber)}&email=${encodeURIComponent(params.to)}`
    : "";

  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: senderEmail,
      to: [params.to],
      subject: `Order Confirmed: ${params.orderNumber} — Mobiledesk`,
      html: `
        <h2>Thank you for your order, ${params.customerName}!</h2>
        <p>Your payment for order <strong>${params.orderNumber}</strong> (₹${params.totalAmount.toFixed(2)}) has been verified.</p>
        ${params.invoiceNumber ? `<p>GST Invoice Number: <strong>${params.invoiceNumber}</strong></p>` : ""}
        ${trackUrl ? `<p><a href="${trackUrl}">Track your order</a></p>` : ""}
      `,
    }),
  }).catch((err) => console.error("Email send failed:", err));
}
