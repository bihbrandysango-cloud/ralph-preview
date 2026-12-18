/* KINGZ MIND website settings.
   Fill in the two Supabase values once the project exists (Supabase > Project Settings > API).
   The "anon public" key is meant to be public: the database security rules decide what it can do.
   NEVER put the "service_role" key here.
   While these are empty the site runs in DEMO MODE: listings come from assets/demo-data.js and
   forms/admin changes are kept only in this browser. */
window.KM_CONFIG = {
  SUPABASE_URL: "https://uqelqcnzziwrxwuortbk.supabase.co",          // e.g. "https://abcdefgh.supabase.co"
  SUPABASE_ANON_KEY: "sb_publishable_Be4ndyQFO33UInvcp7Y04Q_7bmMNgYN",     // the long "anon public" key
  TURNSTILE_SITE_KEY: "0x4AAAAAAGqt2-eeD0AwJeZ3", // Cloudflare Turnstile (public site key; the secret key lives only in Supabase)
  SOCIAL: { facebook: "", instagram: "", tiktok: "", linkedin: "", youtube: "" }, // TODO: Ralph's pages (full links)
  WHATSAPP: "237676744858",  // Mr Agbor's WhatsApp (country code, no +), also used for calls
  PHONE: "+237 676 744 858", // calls
  EMAIL: "",                 // TODO: Ralph's business email
  OFFICE: "Small Soppo Long Street, Buea, Cameroon", // office
  OFFICE_MAP: "https://www.google.com/maps/search/?api=1&query=Kingz%20Mind%20Small%20Soppo%20Long%20Street%20Buea", // Google Maps pin of the office
  OFFICE_EMBED: "https://maps.google.com/maps?q=Kingz%20Mind%20Buea&z=16&output=embed", // map shown on Home, Contact
  SHEET_ENDPOINT: "https://script.google.com/macros/s/AKfycbxP1e4l8LcJSP0PQjdhZDRwPYhTjEpP_qO4qj_M1OfELATID9eFB4Jd9A2q6igybr55Wg/exec"
};
