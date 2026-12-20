// Shared helpers for the Smooth checkout. No keys live in this file:
// every secret is read from Netlify environment variables.
import crypto from "node:crypto";

export const API_BASE = () => (process.env.SMOOTH_API_BASE || "https://stag.api.smoothpay.ai").replace(/\/+$/, "");

// Items that can be paid online. The amount always comes from here (server), never from the page.
// SMOOTH_ITEMS = {"hbc-test":{"amount":"1.00","label":"Test payment"}}  (set in Netlify, from the official price list)
export function loadItems() {
  try {
    const o = JSON.parse(process.env.SMOOTH_ITEMS || "{}");
    const out = {};
    for (const [k, v] of Object.entries(o)) {
      if (/^[a-z0-9-]{2,40}$/.test(k) && v && /^\d{1,7}\.\d{2}$/.test(String(v.amount))) out[k] = { amount: String(v.amount), label: String(v.label || k).slice(0, 80) };
    }
    return out;
  } catch { return {}; }
}

export function newReference(item) {
  return `HBC-${item.replace(/^hbc-/, "")}-${Date.now().toString(36)}-${crypto.randomBytes(4).toString("hex")}`.toUpperCase();
}

// Webhook check: X-Smooth-Signature = hex HMAC-SHA256 of "<timestamp>.<raw body>", timestamp within 5 minutes.
export function verifySignature({ secret, timestamp, signature, rawBody, now = Date.now(), toleranceSec = 300 }) {
  if (!secret || !timestamp || !signature) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(now / 1000 - ts) > toleranceSec) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  const a = Buffer.from(expected, "hex"), b = Buffer.from(String(signature).trim().toLowerCase(), "hex");
  return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
}

export const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
