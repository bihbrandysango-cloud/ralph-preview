/* Property card grid with filters, used by projects.html and rentals.html.
   Usage: KMlisting({box, filters, query, filterKey, empty}) */
window.KMlisting = async function ({ box, filterBar, query = {}, filters = [], filterKey = "status", empty = "Nothing to show yet." }) {
  const K = window.KM;
  const card = (p) => {
    const where = [p.quarter, p.town].filter(Boolean).join(", ") || K.T("Town to confirm", "Ville à confirmer");
    const price = p.price_fcfa ? `${K.fcfa(p.price_fcfa)}${p.price_note ? " " + K.esc(p.price_note) : ""}` : K.T("Price on request", "Prix sur demande");
    const tagGrey = ["let", "sold", "completed"].includes(p.status);
    return `<a class="pcard fade" href="property.html?p=${encodeURIComponent(p.slug)}">
      <div class="im"><img src="${K.esc(K.url(p.cover_url))}" alt="${K.esc(p.title)}" loading="lazy"><span class="tag${tagGrey ? " grey" : ""}">${K.esc(K.STATUS[p.status] || "")}</span>${p.image_label && p.image_label !== "Photo" ? `<span class="lbl">${K.esc(K.img(p.image_label))}</span>` : ""}</div>
      <div class="bd"><h3>${K.esc(p.title)}</h3><div class="where">${K.esc(K.LABEL[p.kind] || "")} · ${K.esc(where)}${p.unit_types ? " · " + K.esc(p.unit_types) : ""}</div>
      <p>${K.esc(p.summary || "")}</p><div class="price">${price}</div></div></a>`;
  };
  let all = [];
  try { all = await K.properties(query); }
  catch (e) { console.error(e); box.innerHTML = `<div class="empty">${K.T("Listings could not load. Please refresh the page.", "Les annonces n’ont pas pu se charger. Veuillez actualiser la page.")}</div>`; return; }
  const draw = (val) => {
    const list = val ? all.filter((p) => p[filterKey] === val) : all;
    box.innerHTML = list.length ? list.map(card).join("") : `<div class="empty" style="grid-column:1/-1">${empty}</div>`;
    window.KMreveal(box);
  };
  if (filterBar && filters.length) {
    filterBar.innerHTML = filters.map(([v, t], i) => `<button data-v="${v}"${i === 0 ? ' class="on"' : ""}>${t}</button>`).join("");
    filterBar.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; filterBar.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); draw(b.dataset.v); };
  }
  draw("");
};
