/* KINGZ MIND language switch (EN | FR).
   English pages live at /v4/..., French copies at /v4/fr/... (built by tools/build_fr.py).
   The visitor's choice is remembered on this device, so links shared in English open in French for them. */
(function () {
  var fr = document.documentElement.lang === "fr";
  var me = document.currentScript && document.currentScript.src;
  var B = me ? me.replace(/assets\/lang\.js.*$/, "") : "";
  var here = location.href;
  var other = !B ? here : fr ? here.replace(B + "fr/", B) : (here.indexOf(B) === 0 ? B + "fr/" + here.slice(B.length) : here);
  var pref = null; try { pref = localStorage.getItem("km-lang"); } catch (e) {}
  if (pref && pref !== (fr ? "fr" : "en") && other !== here) { location.replace(other); return; }
  var en = fr ? other : here, frUrl = fr ? here : other;
  var html = '<a href="' + en + '" data-lang="en" hreflang="en" lang="en"' + (fr ? "" : ' class="on" aria-current="true"') + '>EN</a>' +
             '<a href="' + frUrl + '" data-lang="fr" hreflang="fr" lang="fr"' + (fr ? ' class="on" aria-current="true"' : "") + '>FR</a>';
  window.KMLANG = { fr: fr, other: other, html: html };
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-lang]");
    if (a) { try { localStorage.setItem("km-lang", a.getAttribute("data-lang")); } catch (err) {} }
  });
  document.addEventListener("DOMContentLoaded", function () {
    var els = document.querySelectorAll("[data-lang-switch]");
    for (var i = 0; i < els.length; i++) els[i].innerHTML = html;
  });
})();
