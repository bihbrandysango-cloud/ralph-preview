/* KINGZ MIND shared page parts: header, footer, appointment booking, newsletter,
   WhatsApp button and scroll reveals. Needs config.js and data.js first.
   Each page sets <body data-page="about" data-hero="dark|light">. */
(function () {
  const K = window.KM, C = K.C, B = K.BASE, P = K.PB, T = K.T, page = document.body.dataset.page || "";
  const heroDark = document.body.dataset.hero !== "light";

  const NAV = [["index.html", T("Home", "Accueil"), "home"], ["about.html", T("About", "À propos"), "about"], ["projects.html", T("Projects", "Projets"), "projects"],
    ["rentals.html", T("Rentals", "Location"), "rentals"], ["index.html#services", "Services", "services"], ["news.html", T("News", "Actualités"), "news"], ["contact.html", "Contact", "contact"]];

  // ---------- header ----------
  const hd = document.createElement("header"); hd.id = "hd";
  hd.innerHTML = `<div class="hbar">
   <a class="brand" href="${P}index.html"><img src="${B}assets/km-emblem-orange.webp" alt="Kingz Mind crest"><span><b>KINGZ MIND</b><small>CONSTRUCTION</small></span></a>
   <nav id="nav" aria-label="${T("Main", "Principal")}">${NAV.map(([h, t, k]) => `<a href="${P}${h}"${k === page ? ' class="on" aria-current="page"' : ""}>${t}</a>`).join("")}</nav>
   <div style="display:flex;gap:10px;align-items:center">${window.KMLANG ? `<div class="lang-sw" role="group" aria-label="${T("Language", "Langue")}">${window.KMLANG.html}</div>` : ""}<button class="btn ghost book" data-book>${T("Book a visit", "Rendez-vous")}</button><button class="menu-btn" id="mb" aria-label="${T("Open menu", "Ouvrir le menu")}" aria-expanded="false"><i></i></button></div>
  </div>`;
  document.body.prepend(hd);
  const mainEl = document.querySelector("main");
  if (mainEl) { if (!mainEl.id) mainEl.id = "main"; mainEl.tabIndex = -1;
    const sk = document.createElement("a"); sk.className = "skip"; sk.href = "#" + mainEl.id; sk.textContent = T("Skip to content", "Aller au contenu"); document.body.prepend(sk); }
  if (!heroDark) hd.classList.add("solid");
  const onScroll = () => hd.classList.toggle("solid", !heroDark || scrollY > Math.min(innerHeight * 0.85 - 80, (document.querySelector(".hero,.phero")?.offsetHeight || 400) - 80));
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  const mb = hd.querySelector("#mb"), nav = hd.querySelector("#nav");
  mb.onclick = () => { const o = nav.classList.toggle("open"); mb.setAttribute("aria-expanded", o); hd.classList.add("solid"); };
  nav.querySelectorAll("a").forEach((a) => (a.onclick = () => nav.classList.remove("open")));

  // ---------- newsletter + follow/talk + footer ----------
  const S = C.SOCIAL || {};
  const ICON = {
    facebook: '<path d="M14 8h3V4h-3c-2.8 0-4 1.7-4 4.3V10H7v4h3v8h4v-8h3l1-4h-4V8.6c0-.4.3-.6.6-.6z"/>',
    instagram: '<path d="M12 7.3A4.7 4.7 0 1 0 12 16.7 4.7 4.7 0 0 0 12 7.3zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0zM17 2H7a5 5 0 0 0-5 5v10a5 5 0 0 0 5 5h10a5 5 0 0 0 5-5V7a5 5 0 0 0-5-5zm3 15a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3z"/>',
    tiktok: '<path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-1.8-2.5V9.7a5.7 5.7 0 1 0 4.9 5.7V9.1a7.4 7.4 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.2-1.6z"/>',
    linkedin: '<path d="M4 9h4v12H4zM6 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm4 6h3.8v1.7h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.6c0-1.3 0-3-1.9-3s-2.1 1.5-2.1 2.9V21h-4z"/>',
    youtube: '<path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3z"/>',
    pin: '<path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/>',
    phone: '<path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/>',
    whatsapp: '<path d="M12 2a10 10 0 0 0-8.6 15l-1.4 5 5.1-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.7a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z"/>'
  };
  const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
  // ---------- office: "Visit our office" block (Home + Contact) ----------
  const tel = C.PHONE ? C.PHONE.replace(/\s/g, "") : "";
  document.querySelectorAll("[data-office]").forEach((el) => {
    if (!C.OFFICE) { el.remove(); return; }
    el.classList.add("visit");
    el.innerHTML = `<div class="wrap visit-grid">
     <div class="fade"><p class="cap-s">${T("Visit our office", "Visitez notre bureau")}</p><h2>${T("Come and see us in Buea", "Venez nous voir à Buea")}</h2>
      <p class="addr">${svg("pin")}<span><b>Kingz Mind Construction</b>${K.esc(C.OFFICE)}</span></p>
      <div class="visit-btns">${C.OFFICE_MAP ? `<a class="btn solid" href="${K.esc(C.OFFICE_MAP)}" target="_blank" rel="noopener">${svg("pin")}${T("Get directions", "Itinéraire")}</a>` : ""}${tel ? `<a class="btn dark" href="tel:${K.esc(tel)}">${svg("phone")}${T("Call", "Appeler le")} ${K.esc(C.PHONE)}</a>` : ""}<a class="btn ghost-dk" href="${K.wa(T("Hello Kingz Mind, I would like to visit your office.", "Bonjour Kingz Mind, je souhaite visiter votre bureau."))}" target="_blank" rel="noopener">${svg("whatsapp")}WhatsApp</a></div></div>
     ${C.OFFICE_MAP ? `<a class="loc-card fade" href="${K.esc(C.OFFICE_MAP)}" target="_blank" rel="noopener" aria-label="${T("Open the Kingz Mind office in Google Maps", "Ouvrir le bureau Kingz Mind dans Google Maps")}">
      <span class="lc-pin">${svg("pin")}</span><span class="lc-city">Buea</span>
      <span class="lc-addr">${K.esc(C.OFFICE.replace(/,\s*Buea/i, ""))}</span>
      <span class="lc-btn">${svg("pin")}${T("Open in Google Maps", "Ouvrir dans Google Maps")}</span></a>` : ""}
    </div>`;
  });
  const socials = Object.entries(S).filter(([, v]) => v).map(([k, v]) => `<a href="${K.esc(v)}" target="_blank" rel="noopener" aria-label="${k}">${svg(k)}</a>`).join("")
    + `<a href="${K.wa()}" target="_blank" rel="noopener" aria-label="WhatsApp">${svg("whatsapp")}</a>`;

  const tail = document.createElement("div");
  tail.innerHTML = `
  <section class="news-band"><h2>${T("Subscribe to our newsletter", "Abonnez-vous à notre lettre d’information")}</h2><p>${T("New homes, land and building news from Kingz Mind, once a month at most.", "Nouveaux logements, terrains et chantiers de Kingz Mind, une fois par mois au plus.")}</p>
   <form class="nl" id="nlf" novalidate><input type="email" name="email" placeholder="${T("Your email address", "Votre adresse e-mail")}" aria-label="${T("Email address", "Adresse e-mail")}" required><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" aria-label="Leave this empty"><button class="btn solid">${T("Subscribe", "S’abonner")}</button></form>
   <p class="msg" id="nlmsg" style="margin-top:14px"></p></section>
  <section class="ft"><div><h2>${T("Follow us", "Suivez-nous")}</h2><div class="soc">${socials}</div></div>
   <div><h2>${T("Let's talk", "Parlons-en")}</h2><button class="btn ghost" data-book>${T("Book a visit", "Prendre rendez-vous")}</button></div></section>
  <footer><div class="wrap">
   <div class="foot"><div><img src="${B}assets/km-logo-orange.webp" alt="${T("Kingz Mind Construction, Redefining Comfort Living", "Kingz Mind Construction, Redéfinir le confort de vie")}"></div>
    <div><h3 class="fh">Services</h3><a href="${P}land/">${T("Land", "Terrains")}</a><a href="${P}construction/">Construction</a><a href="${P}apply/">${T("Rentals", "Location")}</a><a href="${P}owners/">${T("Property management", "Gestion immobilière")}</a><a href="${P}renovation/">${T("Renovation", "Rénovation")}</a></div>
    <div><h3 class="fh">${T("Company", "Entreprise")}</h3><a href="${P}about.html">${T("About", "À propos")}</a><a href="${P}projects.html">${T("Projects", "Projets")}</a><a href="${P}rentals.html">${T("Rentals", "Location")}</a><a href="${P}news.html">${T("News", "Actualités")}</a><a href="${P}privacy.html">${T("Privacy", "Confidentialité")}</a></div>
    <div class="foot-office"><h3 class="fh">${T("Visit our office", "Visitez notre bureau")}</h3><p class="fo-addr">${svg("pin")}<b>${K.esc(C.OFFICE || "Cameroon")}</b></p>${C.OFFICE_MAP ? `<a class="fo-dir" href="${K.esc(C.OFFICE_MAP)}" target="_blank" rel="noopener">${svg("pin")}${T("Get directions", "Itinéraire")}</a>` : ""}${C.PHONE ? `<a href="tel:${K.esc(C.PHONE.replace(/\s/g, ""))}">${K.esc(C.PHONE)}</a>` : ""}${C.EMAIL ? `<a href="mailto:${K.esc(C.EMAIL)}">${K.esc(C.EMAIL)}</a>` : ""}<a href="${K.wa()}">WhatsApp</a></div></div>
   <div class="legal"><span>© ${new Date().getFullYear()} Kingz Mind Construction</span><span>${T("Prices in FCFA · MTN and Orange Mobile Money", "Prix en FCFA · MTN Mobile Money et Orange Money")}</span></div>
  </div></footer>
  <div class="wa-float"><span>${T("Need help? Chat with us", "Besoin d’aide ? Écrivez-nous")}</span><a href="${K.wa(T("Hello Kingz Mind, I have a question.", "Bonjour Kingz Mind, j’ai une question."))}" target="_blank" rel="noopener" aria-label="${T("Chat on WhatsApp", "Discuter sur WhatsApp")}">${svg("whatsapp")}</a></div>
  <div class="modal" id="book" role="dialog" aria-modal="true" aria-labelledby="bookt"><div class="box">
   <button class="x" data-close aria-label="${T("Close", "Fermer")}">×</button>
   <p class="cap-s">${T("Schedule an appointment", "Prendre un rendez-vous")}</p><h3 id="bookt">${T("Book a visit or a call", "Réserver une visite ou un appel")}</h3>
   <p class="sub">${T("Tell us what you need. We confirm the day and time by phone or WhatsApp within 24 hours.", "Dites-nous ce dont vous avez besoin. Nous confirmons le jour et l’heure par téléphone ou WhatsApp sous 24 heures.")}</p>
   <form id="bookf" class="fgrid" novalidate>
    <div class="full"><label for="b-name">${T("Full name", "Nom complet")} *</label><input id="b-name" name="name" required autocomplete="name"></div>
    <div><label for="b-phone">${T("Phone / WhatsApp", "Téléphone / WhatsApp")} *</label><input id="b-phone" name="phone" required inputmode="tel" placeholder="+237 6__ __ __ __" autocomplete="tel"></div>
    <div><label for="b-email">${T("Email", "E-mail")}</label><input id="b-email" type="email" name="email" autocomplete="email" placeholder="${T("optional", "facultatif")}"></div>
    <div><label for="b-service">Service *</label><select id="b-service" name="service" required><option value="">${T("Choose", "Choisir")}</option><option value="Land">${T("Land", "Terrains")}</option><option value="Construction">Construction</option><option value="Rentals">${T("Rentals", "Location")}</option><option value="Property management">${T("Property management", "Gestion immobilière")}</option><option value="Renovation">${T("Renovation", "Rénovation")}</option><option value="Other">${T("Other", "Autre")}</option></select></div>
    <div><label for="b-date">${T("Preferred day", "Jour souhaité")}</label><input id="b-date" type="date" name="preferred_date"></div>
    <div class="full"><label for="b-time">${T("Preferred time", "Heure souhaitée")}</label><select id="b-time" name="preferred_time"><option value="">${T("Any time", "N’importe quand")}</option><option value="Morning (8am–12pm)">${T("Morning (8am–12pm)", "Matin (8 h–12 h)")}</option><option value="Afternoon (12pm–5pm)">${T("Afternoon (12pm–5pm)", "Après-midi (12 h–17 h)")}</option><option value="Evening (after 5pm)">${T("Evening (after 5pm)", "Soir (après 17 h)")}</option></select></div>
    <div class="full"><label for="b-msg">Message</label><textarea id="b-msg" name="message" rows="3" maxlength="2000" placeholder="${T("e.g. I want to see an F2 flat in Project 01", "ex. Je veux voir un appartement F2 du Projet 01")}"></textarea></div>
    <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" aria-label="Leave this empty">
    <div class="full"><button class="btn solid" style="width:100%">${T("Send request", "Envoyer la demande")}</button><p class="msg" id="bookmsg"></p></div>
   </form></div></div>`;
  (document.querySelector("main") || document.body).after(...tail.childNodes);

  // ---------- appointment modal ----------
  const modal = document.getElementById("book"), bf = document.getElementById("bookf"), bm = document.getElementById("bookmsg");
  let lastFocus = null;
  const openBook = (prefill = {}) => {
    lastFocus = document.activeElement; modal.classList.add("on"); document.body.style.overflow = "hidden";
    Object.entries(prefill).forEach(([k, v]) => { const el = bf.elements[k]; if (el && v) el.value = v; });
    const d = bf.elements.preferred_date; d.min = new Date().toISOString().slice(0, 10);
    setTimeout(() => bf.elements.name.focus(), 50);
  };
  const closeBook = () => { modal.classList.remove("on"); document.body.style.overflow = ""; lastFocus?.focus?.(); };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-book]");
    if (b) { e.preventDefault(); openBook({ service: b.dataset.service, message: b.dataset.message }); bf.dataset.property = b.dataset.property || ""; }
    if (e.target === modal || e.target.closest("[data-close]")) closeBook();
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && modal.classList.contains("on")) closeBook(); });
  bf.addEventListener("submit", async (e) => {
    e.preventDefault(); bm.className = "msg";
    if (bf.elements.website.value) return; // bot
    let ok = true;
    ["name", "phone", "service"].forEach((n) => { const el = bf.elements[n]; const bad = !el.value.trim(); el.classList.toggle("bad", bad); if (bad) ok = false; });
    if (bf.elements.phone.value && bf.elements.phone.value.replace(/\D/g, "").length < 8) { bf.elements.phone.classList.add("bad"); ok = false; }
    if (!ok) { bm.textContent = T("Please fill in your name, a phone number and the service.", "Veuillez indiquer votre nom, un numéro de téléphone et le service."); bm.className = "msg on err"; return; }
    const btn = bf.querySelector("button.btn"); btn.disabled = true; btn.textContent = T("Sending…", "Envoi…");
    const row = { name: bf.elements.name.value.trim(), phone: bf.elements.phone.value.trim(), email: bf.elements.email.value.trim() || null,
      service: bf.elements.service.value, preferred_date: bf.elements.preferred_date.value || null, preferred_time: bf.elements.preferred_time.value || null,
      message: bf.elements.message.value.trim() || null, property_slug: bf.dataset.property || null };
    try {
      await K.send("appointments", row);
      bf.reset();
      bm.innerHTML = T(`Thank you, ${K.esc(row.name.split(" ")[0])}. We will call or WhatsApp you within 24 hours to confirm. <a href="${K.wa("Hello Kingz Mind, I just booked a visit for " + row.service + ". Name: " + row.name + ".")}" style="text-decoration:underline">Or message us now on WhatsApp</a>.`, `Merci, ${K.esc(row.name.split(" ")[0])}. Nous vous appellerons ou vous écrirons sur WhatsApp sous 24 heures pour confirmer. <a href="${K.wa("Bonjour Kingz Mind, je viens de réserver une visite (" + bf.elements.service.selectedOptions[0]?.text + "). Nom : " + row.name + ".")}" style="text-decoration:underline">Ou écrivez-nous maintenant sur WhatsApp</a>.`);
      bm.className = "msg on ok";
    } catch (err) {
      bm.innerHTML = T(`Sorry, it did not send. Check your internet and try again, or <a href="${K.wa("Hello Kingz Mind, I would like to book a visit.")}" style="text-decoration:underline">message us on WhatsApp</a>.`, `Désolé, l’envoi a échoué. Vérifiez votre connexion et réessayez, ou <a href="${K.wa("Bonjour Kingz Mind, je souhaite prendre rendez-vous.")}" style="text-decoration:underline">écrivez-nous sur WhatsApp</a>.`);
      bm.className = "msg on err"; console.error(err);
    }
    btn.disabled = false; btn.textContent = T("Send request", "Envoyer la demande");
  });

  // ---------- newsletter ----------
  const nl = document.getElementById("nlf"), nm = document.getElementById("nlmsg");
  nl.addEventListener("submit", async (e) => {
    e.preventDefault(); if (nl.elements.website.value) return;
    const email = nl.elements.email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { nm.textContent = T("Please enter a valid email address.", "Veuillez saisir une adresse e-mail valide."); nm.className = "msg on err"; return; }
    try { await K.send("subscribers", { email }); nl.reset(); nm.textContent = T("Thank you. You are on the list.", "Merci. Vous êtes inscrit."); nm.className = "msg on ok"; }
    catch (err) { nm.textContent = T("Sorry, it did not work. Please try again.", "Désolé, cela n’a pas marché. Veuillez réessayer."); nm.className = "msg on err"; console.error(err); }
  });

  // ---------- reveals ----------
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in-view"); io.unobserve(e.target); } }), { threshold: 0.15 });
  window.KMreveal = (root = document) => root.querySelectorAll(".chapter,.fade:not(.in-view)").forEach((el) => io.observe(el));
  window.KMreveal();
  window.KMopenBook = openBook;
})();
