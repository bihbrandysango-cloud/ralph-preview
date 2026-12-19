/* KINGZ MIND data layer.
   One small API used by every page and by /admin.
   - With Supabase settings in config.js  -> live database.
   - Without them                         -> DEMO MODE (sample data, saved in this browser only). */
(function () {
  const C = window.KM_CONFIG || {};
  const me = document.currentScript && document.currentScript.src;
  const BASE = me ? me.replace(/assets\/data\.js.*$/, "") : "./";
  const DEMO = !(C.SUPABASE_URL && C.SUPABASE_ANON_KEY);
  const FR = document.documentElement.lang === "fr";          // French pages live in /fr/
  const PB = BASE + (FR ? "fr/" : "");                         // base for links to other pages (same language)
  const T = (en, fr) => (FR ? fr : en);
  const LS = "km-demo-";

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const url = (u) => (!u ? "" : /^(https?:|data:|blob:|\/)/.test(u) ? u : BASE + u);
  const fcfa = (n) => (n == null || n === "" ? "" : Number(n).toLocaleString("fr-FR").replace(/ | /g, " ") + " FCFA");
  const wa = (text) => "https://wa.me/" + (C.WHATSAPP || "") + (text ? "?text=" + encodeURIComponent(text) : "");
  const slugify = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  const date = (d) => { if (!d) return ""; const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d); const x = m ? new Date(+m[1], m[2] - 1, +m[3]) : new Date(d);
    return isNaN(x) ? "" : x.toLocaleDateString(FR ? "fr-FR" : "en-GB", { day: "numeric", month: "short", year: "numeric" }); };
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(16).slice(2));

  // ---------- demo storage ----------
  const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(LS + k)) ?? d; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) { throw new Error("This browser is full or blocks storage."); } };
  function demoTable(t) {
    if (t === "properties") return lsGet("properties", null) || (window.KM_DEMO?.properties || []).map((p) => ({ id: p.slug, ...p }));
    if (t === "news") return lsGet("news", null) || (window.KM_DEMO?.news || []).map((p) => ({ id: p.slug, ...p }));
    return lsGet(t, []);
  }

  // ---------- supabase client (loaded only when configured) ----------
  let clientP = null;
  function client() {
    if (DEMO) return Promise.resolve(null);
    if (clientP) return clientP;
    clientP = new Promise((res, rej) => {
      const go = () => res(window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY));
      if (window.supabase?.createClient) return go();
      const s = document.createElement("script");
      s.src = BASE + "assets/vendor/supabase-js-2.120.0.min.js"; // pinned copy kept on our own server (update on purpose, not automatically)
      s.onload = go; s.onerror = () => rej(new Error("Could not load the database library. Check the internet connection."));
      document.head.appendChild(s);
    });
    return clientP;
  }
  const must = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
  const bySort = (a, b) => (a.sort_order ?? 100) - (b.sort_order ?? 100) || String(b.created_at || "").localeCompare(String(a.created_at || ""));

  // ---------- public reads ----------
  async function properties(f = {}) {
    let rows;
    const sb = await client();
    if (sb) {
      let q = sb.from("properties").select("*").order("sort_order").order("created_at", { ascending: false });
      if (!f.all) q = q.eq("published", true);
      if (f.kind) q = q.in("kind", [].concat(f.kind));
      if (f.status) q = q.in("status", [].concat(f.status));
      if (f.featured) q = q.eq("featured", true);
      rows = must(await q);
    } else {
      rows = demoTable("properties").filter((p) => (f.all || p.published !== false)
        && (!f.kind || [].concat(f.kind).includes(p.kind))
        && (!f.status || [].concat(f.status).includes(p.status))
        && (!f.featured || p.featured)).sort(bySort);
    }
    return rows;
  }
  async function property(slug) {
    const sb = await client();
    if (sb) return must(await sb.from("properties").select("*").eq("slug", slug).maybeSingle());
    return demoTable("properties").find((p) => p.slug === slug) || null;
  }
  async function news(f = {}) {
    const sb = await client();
    if (sb) {
      let q = sb.from("news").select("*").order("published_at", { ascending: false });
      if (!f.all) q = q.eq("published", true);
      return must(await q);
    }
    return demoTable("news").filter((n) => f.all || n.published).sort((a, b) => String(b.published_at).localeCompare(String(a.published_at)));
  }
  async function article(slug) {
    const sb = await client();
    if (sb) return must(await sb.from("news").select("*").eq("slug", slug).maybeSingle());
    return demoTable("news").find((n) => n.slug === slug) || null;
  }

  // ---------- spam check (Cloudflare Turnstile) ----------
  // Most visitors never see it; a small box appears at the bottom only if Cloudflare is unsure.
  let tsP = null;
  function tsLoad() {
    if (tsP) return tsP;
    tsP = new Promise((res, rej) => {
      if (window.turnstile) return res();
      const s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.async = true;
      s.onload = () => res(); s.onerror = () => { tsP = null; rej(new Error(T("The spam check could not load. Check the internet connection and try again.", "Le contrôle anti-spam n’a pas pu se charger. Vérifiez la connexion internet et réessayez."))); };
      document.head.appendChild(s);
    });
    return tsP;
  }
  async function spamToken() {
    if (!C.TURNSTILE_SITE_KEY) return "";
    await tsLoad();
    let box = document.getElementById("km-ts");
    if (!box) { box = document.createElement("div"); box.id = "km-ts"; box.style.cssText = "position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:10000"; document.body.appendChild(box); }
    return new Promise((res, rej) => {
      const done = (fn, v) => { try { window.turnstile.remove(id); } catch (e) {} fn(v); };
      const id = window.turnstile.render(box, {
        sitekey: C.TURNSTILE_SITE_KEY, appearance: "interaction-only",
        callback: (t) => done(res, t),
        "error-callback": () => done(rej, new Error(T("The spam check failed. Please try again.", "Le contrôle anti-spam a échoué. Veuillez réessayer."))),
        "timeout-callback": () => done(rej, new Error(T("The spam check timed out. Please try again.", "Le contrôle anti-spam a expiré. Veuillez réessayer."))),
      });
    });
  }

  // ---------- public sends ----------
  // Live: everything goes to the "submit" server function (spam check, save, email copy).
  // Demo: kept in this browser only.
  async function send(table, row, files) {
    if (!["enquiries", "appointments", "subscribers"].includes(table)) throw new Error("Not allowed");
    if (FR) { // tell Mr Agbor the visitor reads French (data itself stays in English)
      if (table === "enquiries") row = { ...row, fields: { Language: "French", ...(row.fields || {}) } };
      if (table === "appointments") row = { ...row, message: "[French speaker] " + (row.message || "") };
    }
    if (!DEMO) {
      const token = await spamToken();
      const r = await fetch(C.SUPABASE_URL + "/functions/v1/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: C.SUPABASE_ANON_KEY },
        body: JSON.stringify({ table, row, files: files || [], token }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(FR ? "L’envoi a échoué. Veuillez réessayer." : (j.error || "It did not send. Please try again."));
      return j;
    }
    const list = lsGet(table, []);
    if (table === "subscribers" && list.some((s) => s.email.toLowerCase() === row.email.toLowerCase())) return { ok: true };
    const ref = "KM-" + Date.now().toString(36).toUpperCase();
    list.unshift({ id: uid(), status: "new", created_at: new Date().toISOString(), ref, ...row });
    lsSet(table, list);
    return { ok: true, ref };
  }

  // ---------- admin ----------
  const admin = {
    async session() {
      const sb = await client();
      if (!sb) return lsGet("session", null);
      const { data } = await sb.auth.getSession();
      if (!data.session) return null;
      const email = data.session.user.email;
      // two-step login: a code from an authenticator app is needed before any admin data opens
      const { data: lvl } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
      if (!lvl || lvl.currentLevel !== "aal2") {
        const { data: f } = await sb.auth.mfa.listFactors();
        const totp = (f && f.totp || []).find((x) => x.status === "verified");
        return totp ? { email, needCode: true, factorId: totp.id } : { email, needEnroll: true };
      }
      const ok = await sb.rpc("is_admin");
      return ok.data ? { email } : { email, notAdmin: true };
    },
    async signIn(email, password) {
      const sb = await client();
      if (!sb) { const s = { email: email || "demo@kingzmind" }; lsSet("session", s); return s; }
      must(await sb.auth.signInWithPassword({ email, password }));
      return this.session();
    },
    async mfaEnroll() {             // returns { factorId, qr, secret } for the authenticator app
      const sb = await client();
      const { data: f } = await sb.auth.mfa.listFactors();
      for (const x of (f && f.all || [])) if (x.status !== "verified") await sb.auth.mfa.unenroll({ factorId: x.id });
      const r = must(await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: "Kingz Mind admin " + Date.now().toString(36) }));
      return { factorId: r.id, qr: r.totp.qr_code, secret: r.totp.secret };
    },
    async mfaVerify(factorId, code) { const sb = await client(); must(await sb.auth.mfa.challengeAndVerify({ factorId, code: String(code).replace(/\D/g, "") })); return this.session(); },
    async signOut() { const sb = await client(); if (!sb) { localStorage.removeItem(LS + "session"); return; } await sb.auth.signOut(); },
    async resetPassword(email) {
      const sb = await client(); if (!sb) return;
      must(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split("#")[0] }));
    },
    async list(table) {
      const sb = await client();
      if (sb) {
        const order = table === "properties" ? ["sort_order", true] : table === "news" ? ["published_at", false] : ["created_at", false];
        return must(await sb.from(table).select("*").order(order[0], { ascending: order[1] }));
      }
      const rows = demoTable(table);
      return table === "properties" ? rows.sort(bySort) : rows;
    },
    async save(table, row) {
      const sb = await client();
      const clean = { ...row }; delete clean.created_at; delete clean.updated_at;
      if (sb) {
        if (clean.id) { const id = clean.id; delete clean.id; return must(await sb.from(table).update(clean).eq("id", id).select().single()); }
        delete clean.id; return must(await sb.from(table).insert(clean).select().single());
      }
      const rows = demoTable(table);
      if (clean.id) { const i = rows.findIndex((r) => r.id === clean.id); if (i > -1) rows[i] = { ...rows[i], ...clean }; }
      else { clean.id = uid(); clean.created_at = new Date().toISOString(); rows.unshift(clean); }
      lsSet(table, rows); return clean;
    },
    async remove(table, id) {
      const sb = await client();
      if (sb) { must(await sb.from(table).delete().eq("id", id)); return; }
      lsSet(table, demoTable(table).filter((r) => r.id !== id));
    },
    async upload(file, folder = "uploads") {
      const small = await shrink(file);
      const sb = await client();
      if (!sb) return await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(small); });
      const path = `${folder}/${Date.now()}-${slugify(file.name.replace(/\.[^.]+$/, "")) || "photo"}.jpg`;
      must(await sb.storage.from("media").upload(path, small, { contentType: "image/jpeg", upsert: false }));
      return sb.storage.from("media").getPublicUrl(path).data.publicUrl;
    },
    // private files sent with a form (ID photos, repair photos): short-lived links, admins only
    async fileLink(path) {
      const sb = await client(); if (!sb) throw new Error("Files are only kept in the live database.");
      const { data, error } = await sb.storage.from("enquiry-files").createSignedUrl(path, 300);
      if (error) throw new Error(error.message); return data.signedUrl;
    },
    async removeFiles(paths) {
      const sb = await client(); if (!sb || !paths || !paths.length) return;
      const { error } = await sb.storage.from("enquiry-files").remove(paths); if (error) throw new Error(error.message);
    },
    resetDemo() { ["properties", "news", "enquiries", "appointments", "subscribers"].forEach((k) => localStorage.removeItem(LS + k)); }
  };

  // shrink photos to max 2000px JPEG before upload (phones send 5–10 MB photos)
  async function shrink(file) {
    if (!file.type.startsWith("image/")) throw new Error("Please choose a photo (JPG or PNG).");
    const img = await createImageBitmap(file);
    const k = Math.min(1, 2000 / Math.max(img.width, img.height));
    const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const b = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.84));
    return new File([b], "photo.jpg", { type: "image/jpeg" });
  }

  const LABEL = FR ? { rent: "À louer", sale: "À vendre", land: "Terrain", project: "Projet" }
                   : { rent: "For rent", sale: "For sale", land: "Land", project: "Project" };
  const STATUS = FR ? { available: "Disponible", let: "Loué", sold: "Vendu", under_construction: "En construction", completed: "Terminé" }
                    : { available: "Available", let: "Let", sold: "Sold", under_construction: "Under construction", completed: "Completed" };
  const IMG = FR ? { "Artist's impression": "Vue d’artiste", "Design visual": "Visuel de conception", "Photo": "Photo" } : {};
  const img = (l) => IMG[l] || l || "";

  window.KM = { date, DEMO, BASE, PB, FR, T, img, C, esc, url, fcfa, wa, slugify, properties, property, news, article, send, admin, LABEL, STATUS };
})();
