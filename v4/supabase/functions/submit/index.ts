// Supabase Edge Function "submit"
// Every public form on the website sends here: the 5 service forms, "Book a visit" and the newsletter.
// 1. checks the Cloudflare Turnstile spam token
// 2. checks and trims the data
// 3. saves it (files go to the PRIVATE bucket "enquiry-files")
// 4. emails a copy through Resend (if the keys are set)
//
// Secrets (Supabase > Edge Functions > Secrets):
//   TURNSTILE_SECRET  - Cloudflare Turnstile secret key            (required)
//   RESEND_API_KEY    - resend.com API key                          (optional: no email without it)
//   NOTIFY_TO         - email address that receives the copies      (optional)
//   NOTIFY_FROM       - sender, e.g. "Kingz Mind website <website@hisdomain.com>"
//                       until his domain is verified in Resend use "Kingz Mind website <onboarding@resend.dev>"
//   ALLOWED_ORIGINS   - comma list, e.g. "https://ralph-preview.vercel.app,https://www.hisdomain.com"
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically.
// Deploy with "Verify JWT" OFF: visitors are not logged in; the Turnstile check protects this function.

import { createClient } from "npm:@supabase/supabase-js@2.120.0";

const env = (k: string) => Deno.env.get(k) ?? "";
function serverKey() {
  // prefer the new secret key (sb_secret_...); fall back to the legacy service_role key
  const raw = env("SUPABASE_SECRET_KEYS");           // {"default":"sb_secret_..."}
  if (raw) { try { const o = JSON.parse(raw); const k = o.default ?? Object.values(o)[0]; if (k) return String(k); } catch { return raw; } }
  return env("SUPABASE_SERVICE_ROLE_KEY");
}
const db = createClient(env("SUPABASE_URL"), serverKey(), { auth: { persistSession: false } });

const origins = env("ALLOWED_ORIGINS").split(",").map((s) => s.trim()).filter(Boolean);
const cors = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && (origins.length === 0 || origins.includes(origin) || /^http:\/\/localhost(:\d+)?$/.test(origin)) ? origin : (origins[0] ?? "*"),
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const reply = (o: string | null, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(o), "Content-Type": "application/json" } });

const str = (v: unknown, max: number) => (v === null || v === undefined || v === "" ? null : String(v).slice(0, max).trim() || null);
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const newRef = () => {
  const d = new Date(); const ymd = d.toISOString().slice(2, 10).replace(/-/g, "");
  return `KM-${ymd}-${crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase().slice(0, 5)}`;
};

async function turnstileOk(token: string, ip: string | null) {
  if (!token) return false;
  const body = new FormData();
  body.append("secret", env("TURNSTILE_SECRET")); body.append("response", token);
  if (ip) body.append("remoteip", ip);
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
  const j = await r.json().catch(() => ({}));
  return j.success === true;
}

const MAX_FILES = 8, MAX_FILE_BYTES = 6 * 1024 * 1024;
const OK_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return reply(origin, { ok: false, error: "POST only" }, 405);
  if (origins.length && origin && !origins.includes(origin) && !/^http:\/\/localhost(:\d+)?$/.test(origin))
    return reply(origin, { ok: false, error: "Not allowed" }, 403);

  let input: any;
  try { input = await req.json(); } catch { return reply(origin, { ok: false, error: "Bad request" }, 400); }
  const { table, row = {}, files = [], token = "" } = input ?? {};
  if (!["enquiries", "appointments", "subscribers"].includes(table)) return reply(origin, { ok: false, error: "Not allowed" }, 400);

  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0] ?? null;
  if (!(await turnstileOk(String(token), ip))) return reply(origin, { ok: false, error: "Spam check failed. Please try again." }, 403);

  const ref = newRef();
  let saved: Record<string, unknown>;

  if (table === "subscribers") {
    const email = str(row.email, 200)?.toLowerCase() ?? "";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return reply(origin, { ok: false, error: "Please enter a valid email." }, 400);
    const { error } = await db.from("subscribers").insert({ email });
    if (error && !/duplicate|unique/i.test(error.message)) { console.error("save failed", table, error.message); } if (error && !/duplicate|unique/i.test(error.message)) return reply(origin, { ok: false, error: "Could not save. Please try again." }, 500);
    return reply(origin, { ok: true });                       // no email alert for newsletter sign-ups
  }

  if (table === "appointments") {
    saved = {
      name: str(row.name, 120), phone: str(row.phone, 40), email: str(row.email, 200),
      service: str(row.service, 60), preferred_date: str(row.preferred_date, 10), preferred_time: str(row.preferred_time, 40),
      message: str(row.message, 2000), property_slug: str(row.property_slug, 80),
    };
    if (!saved.name || !saved.phone) return reply(origin, { ok: false, error: "Name and phone are needed." }, 400);
    if (saved.preferred_date && !/^\d{4}-\d{2}-\d{2}$/.test(String(saved.preferred_date))) saved.preferred_date = null;
    const { error } = await db.from("appointments").insert(saved);
    if (error) { console.error("save failed", table, error.message); return reply(origin, { ok: false, error: "Could not save. Please try again." }, 500); }
  } else {
    // enquiries from the 5 service forms
    const fields: Record<string, string> = {};
    for (const [k, v] of Object.entries(row.fields ?? {}).slice(0, 80)) {
      const kk = str(k, 80), vv = str(v, 2000); if (kk && vv) fields[kk] = vv;
    }
    const stored: { label: string; name: string; path: string }[] = [];
    if (Array.isArray(files) && files.length) {
      if (files.length > MAX_FILES) return reply(origin, { ok: false, error: `Please send at most ${MAX_FILES} files.` }, 400);
      for (const [i, f] of files.entries()) {
        const type = String(f?.type ?? "");
        if (!OK_TYPES.includes(type)) continue;
        const bytes = Uint8Array.from(atob(String(f.data ?? "").replace(/^data:[^,]+,/, "")), (c) => c.charCodeAt(0));
        if (!bytes.length || bytes.length > MAX_FILE_BYTES) continue;
        const ext = type === "application/pdf" ? "pdf" : type.split("/")[1].replace("jpeg", "jpg");
        const path = `${ref}/${i + 1}-${String(f.label ?? "file").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 30)}.${ext}`;
        const up = await db.storage.from("enquiry-files").upload(path, bytes, { contentType: type, upsert: false });
        if (!up.error) stored.push({ label: str(f.label, 60) ?? "File", name: str(f.name, 120) ?? path, path });
      }
    }
    saved = {
      form: str(row.form ?? fields["Form"], 60) ?? "Website", ref,
      name: str(row.name ?? fields["Full name"], 120), phone: str(row.phone ?? fields["Phone number"], 40),
      email: str(row.email ?? fields["Email"], 200), property_slug: str(row.property_slug, 80),
      fields, files: stored,
    };
    const { error } = await db.from("enquiries").insert(saved);
    if (error) { console.error("save failed", table, error.message); return reply(origin, { ok: false, error: "Could not save. Please try again." }, 500); }
  }

  // email copy (never blocks the visitor if it fails)
  if (env("RESEND_API_KEY") && env("NOTIFY_TO")) {
    try {
      const isAppt = table === "appointments";
      const subject = isAppt
        ? `New visit request: ${saved.name} (${saved.service ?? "service not given"})`
        : `New ${saved.form} enquiry: ${saved.name ?? ""} (${ref})`;
      const rows: [string, unknown][] = isAppt
        ? [["Name", saved.name], ["Phone", saved.phone], ["Email", saved.email], ["Service", saved.service],
           ["Preferred date", saved.preferred_date], ["Preferred time", saved.preferred_time], ["Message", saved.message]]
        : [["Reference", ref], ...Object.entries(saved.fields as Record<string, string>),
           ["Files", (saved.files as unknown[]).length ? `${(saved.files as unknown[]).length} file(s): open the admin page` : ""]];
      const html = `<h2 style="font-family:Georgia,serif">${esc(subject)}</h2><table cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">${
        rows.filter(([, v]) => v !== null && v !== undefined && v !== "").map(([k, v]) =>
          `<tr><td style="color:#777;border-bottom:1px solid #eee;vertical-align:top">${esc(k)}</td><td style="border-bottom:1px solid #eee">${esc(v)}</td></tr>`).join("")
      }</table><p style="font-family:Arial;font-size:13px;color:#777">Open the admin page to reply and change its status.</p>`;
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: env("NOTIFY_FROM") || "Kingz Mind website <onboarding@resend.dev>", to: [env("NOTIFY_TO")], subject, html }),
      });
    } catch (_) { /* email is a convenience; the enquiry is already saved */ }
  }
  return reply(origin, { ok: true, ref });
});
