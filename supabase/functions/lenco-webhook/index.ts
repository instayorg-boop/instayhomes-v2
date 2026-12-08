// Lenco -> us. Verifies X-Lenco-Signature (HMAC-SHA512 of the raw body, keyed with the SHA-256 of
// the API token), then re-checks the payment with Lenco before touching any record.
import { json, settle } from "../_shared/core.ts";

const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const enc = new TextEncoder();

async function valid(raw: string, sig: string | null) {
  const token = Deno.env.get("LENCO_API_TOKEN");
  if (!token || !sig) return false;
  const keyHex = hex(await crypto.subtle.digest("SHA-256", enc.encode(token)));
  const key = await crypto.subtle.importKey("raw", enc.encode(keyHex), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
  const expected = hex(await crypto.subtle.sign("HMAC", key, enc.encode(raw)));
  if (expected.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ sig.toLowerCase().charCodeAt(i);
  return diff === 0;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const raw = await req.text();
  if (!(await valid(raw, req.headers.get("x-lenco-signature")))) return json({ error: "Bad signature" }, 401);
  let event: { event?: string; data?: { reference?: string } };
  try { event = JSON.parse(raw); } catch { return json({ error: "Bad body" }, 400); }
  if (event.event === "collection.successful" || event.event === "collection.failed") {
    const ref = event.data?.reference;
    if (ref) {
      try { await settle(ref); } catch (e) { console.error(e); return json({ error: "retry" }, 500); } // Lenco retries
    }
  }
  return json({ ok: true });
});
