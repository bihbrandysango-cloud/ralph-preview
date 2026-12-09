// Supabase Edge Function "notify"
// Emails Ralph each time a new enquiry or appointment arrives.
// Trigger: Database Webhooks (Supabase dashboard > Database > Webhooks) on INSERT
//          into public.enquiries and public.appointments, pointing at this function.
// Secrets to set (Edge Functions > Secrets):
//   RESEND_API_KEY  - from resend.com (free plan)
//   NOTIFY_TO       - Ralph's email address
//   NOTIFY_FROM     - e.g. "Kingz Mind website <website@yourdomain.com>" (domain verified in Resend)
//   WEBHOOK_SECRET  - any long random text; also put it in the webhook's HTTP header "x-webhook-secret"

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

Deno.serve(async (req) => {
  if (req.headers.get("x-webhook-secret") !== Deno.env.get("WEBHOOK_SECRET")) {
    return new Response("forbidden", { status: 403 });
  }
  const { table, record } = await req.json();
  if (!record) return new Response("no record", { status: 400 });

  let subject = "";
  const rows: [string, unknown][] = [];
  if (table === "appointments") {
    subject = `New appointment request: ${record.name} (${record.service ?? "service not given"})`;
    rows.push(["Name", record.name], ["Phone", record.phone], ["Email", record.email],
      ["Service", record.service], ["Preferred date", record.preferred_date],
      ["Preferred time", record.preferred_time], ["Property", record.property_slug], ["Message", record.message]);
  } else {
    subject = `New ${record.form} enquiry: ${record.name ?? ""} ${record.ref ? "(" + record.ref + ")" : ""}`;
    rows.push(["Form", record.form], ["Reference", record.ref], ["Name", record.name],
      ["Phone", record.phone], ["Email", record.email]);
    for (const [k, v] of Object.entries(record.fields ?? {})) rows.push([k, v]);
  }

  const html = `<h2 style="font-family:Georgia,serif">${esc(subject)}</h2>
    <table cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">
    ${rows.filter(([, v]) => v !== null && v !== undefined && v !== "")
      .map(([k, v]) => `<tr><td style="color:#777;border-bottom:1px solid #eee">${esc(k)}</td><td style="border-bottom:1px solid #eee">${esc(v)}</td></tr>`).join("")}
    </table><p style="font-family:Arial;font-size:13px;color:#777">Open the admin page to reply and change its status.</p>`;

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: Deno.env.get("NOTIFY_FROM"), to: [Deno.env.get("NOTIFY_TO")], subject, html }),
  });
  return new Response(await r.text(), { status: r.ok ? 200 : 502 });
});
