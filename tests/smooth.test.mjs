// Run: node tests/smooth.test.mjs
import crypto from "node:crypto";
import { verifySignature, loadItems } from "../netlify/lib/smooth.mjs";
const fails = []; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails.push(m); };
const secret = "whsec_test_only", body = '{"event":"checkout.session.paid","status":"PAID","amount":"10.00"}';
const now = 1760000000000, ts = String(now / 1000);
const sig = crypto.createHmac("sha256", secret).update(`${ts}.${body}`).digest("hex");
ok(verifySignature({ secret, timestamp: ts, signature: sig, rawBody: body, now }), "good signature accepted");
ok(!verifySignature({ secret, timestamp: ts, signature: sig, rawBody: body.replace("10.00", "1.00"), now }), "changed amount rejected");
ok(!verifySignature({ secret: "other", timestamp: ts, signature: sig, rawBody: body, now }), "wrong secret rejected");
ok(!verifySignature({ secret, timestamp: ts, signature: sig, rawBody: body, now: now + 600000 }), "old timestamp (10 min) rejected");
ok(!verifySignature({ secret, timestamp: ts, signature: "zz", rawBody: body, now }), "bad hex rejected");
ok(!verifySignature({ secret: "", timestamp: ts, signature: sig, rawBody: body, now }), "missing secret rejected");
process.env.SMOOTH_ITEMS = '{"hbc-test":{"amount":"1.00","label":"Test"},"Bad Key":{"amount":"5"},"x2":{"amount":"5"}}';
const items = loadItems();
ok(items["hbc-test"]?.amount === "1.00", "valid item loaded");
ok(!items["Bad Key"] && !items["x2"], "bad key and bad amount ignored");
process.env.SMOOTH_ITEMS = "not json"; ok(Object.keys(loadItems()).length === 0, "broken list gives no items");
if (fails.length) { console.log(fails.length + " failing"); process.exit(1); } else console.log("all passing");
