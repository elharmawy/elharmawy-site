// Step 6: Smooth calls this when a payment is paid. Only a correctly signed, fresh call is accepted.
// Env: SMOOTH_WEBHOOK_SECRET (signing secret from Smooth).
import { verifySignature, json } from "../lib/smooth.mjs";

export default async (req) => {
  if (req.method !== "POST") return json(405, { ok: false });
  const rawBody = await req.text();
  const good = verifySignature({
    secret: process.env.SMOOTH_WEBHOOK_SECRET,
    timestamp: req.headers.get("x-smooth-timestamp"),
    signature: req.headers.get("x-smooth-signature"),
    rawBody,
  });
  if (!good) return json(401, { ok: false });
  let e = {};
  try { e = JSON.parse(rawBody); } catch { return json(400, { ok: false }); }
  if (e.event === "checkout.session.paid" && e.status === "PAID") {
    // Log only what is needed to match the payment; no card holder name.
    console.log("smooth paid", JSON.stringify({ id: e.id, reference: e.reference, amount: e.amount, currency: e.currency, transactionId: e.transactionId }));
  }
  return json(200, { ok: true });
};
