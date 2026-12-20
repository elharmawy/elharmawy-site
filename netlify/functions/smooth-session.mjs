// Step 4: start a Smooth checkout session. The page sends only the item key; the amount is set here.
// Env: SMOOTH_SECRET_KEY (server key), SMOOTH_PUBLIC_KEY (pk_), SMOOTH_ITEMS, optional SMOOTH_API_BASE.
import { API_BASE, loadItems, newReference, json } from "../lib/smooth.mjs";

export default async (req) => {
  if (req.method !== "POST") return json(405, { ok: false, reason: "method" });
  const key = process.env.SMOOTH_SECRET_KEY, pk = process.env.SMOOTH_PUBLIC_KEY;
  if (!key || !pk) return json(503, { ok: false, reason: "not_configured" });
  let body = {};
  try { body = await req.json(); } catch { return json(400, { ok: false, reason: "bad_json" }); }
  const items = loadItems(), item = String(body.item || "");
  if (!items[item]) return json(400, { ok: false, reason: "unknown_item" });
  const reference = newReference(item);
  try {
    const r = await fetch(`${API_BASE()}/api/v1/checkout/sessions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": reference },
      body: JSON.stringify({ amount: items[item].amount, currency: "AED", reference }),
      signal: AbortSignal.timeout(10000),
    });
    const d = await r.json().catch(() => ({}));
    const sessionId = d.sessionId || d.id, clientSecret = d.clientSecret || d.client_secret;
    if (!r.ok || !sessionId || !clientSecret) { console.error("smooth session failed", r.status); return json(502, { ok: false, reason: "provider" }); }
    return json(200, { ok: true, sessionId, clientSecret, publicKey: pk, reference, amount: items[item].amount, label: items[item].label });
  } catch (e) { console.error("smooth session error", e?.name); return json(502, { ok: false, reason: "provider" }); }
};
