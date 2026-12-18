"""Build the French site (/fr/) from the English pages.
   Run after any change to an English page:   python tools/build_fr.py [https://site-address]
   - Page text comes from tools/fr_text.py (English -> French). Missing text is listed, never guessed.
   - Labels, choices and options keep their English wording in data-en / value, so every request
     reaches Mr Agbor in English (with "Language: French").
   - Adds hreflang links to both languages so Google shows each visitor the right one."""
import sys, os, re
from bs4 import BeautifulSoup, NavigableString, Comment, Doctype
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fr_text import FR
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = (sys.argv[1] if len(sys.argv) > 1 else "https://ralph-preview.vercel.app/v4").rstrip("/")
PAGES = ["index.html", "about.html", "projects.html", "rentals.html", "property.html", "news.html", "article.html",
         "contact.html", "privacy.html", "apply/index.html", "construction/index.html", "land/index.html",
         "owners/index.html", "renovation/index.html"]
ATTRS = ["alt", "placeholder", "aria-label", "title", "data-name"]
A = "’"  # typographic apostrophe, safe inside JS strings

FORM_JS = [
    ("`Step ${i+1} of ${N}`", "`Étape ${i+1} sur ${N}`"), (":'Done'", ":'Terminé'"),
    ("'Submit application'", "'Envoyer ma demande'"), ("'Send request'", "'Envoyer la demande'"), ("'Continue →'", "'Continuer →'"),
    ("'required for you':'optional'", "'obligatoire pour vous':'facultatif'"),
    ("' is over 5 MB. Please choose a smaller file.'", "' dépasse 5 Mo. Veuillez choisir un fichier plus léger.'"),
    ("' added. Tap to change.'", "' ajouté. Touchez pour changer.'"), ("'Sending… please wait'", "'Envoi en cours, patientez…'"),
    ("||'your phone'", "||'votre téléphone'"), ("'. Name: '", "'. Nom : '"),
    ("'Sorry, it did not send. Check your internet and try again, or send us a WhatsApp message.'",
     f"'Désolé, l{A}envoi a échoué. Vérifiez votre connexion et réessayez, ou envoyez-nous un message WhatsApp.'"),
    ("toLocaleDateString('en-GB')", "toLocaleDateString('fr-FR')"),
    ("'Hello Kingz Mind, I just sent a rental application. My reference is '", f"'Bonjour Kingz Mind, je viens d{A}envoyer une demande de location. Ma référence est '"),
    ("'Hello Kingz Mind, I just sent a construction request. My reference is '", f"'Bonjour Kingz Mind, je viens d{A}envoyer une demande de construction. Ma référence est '"),
    ("'Hello Kingz Mind, I just sent a land enquiry. My reference is '", f"'Bonjour Kingz Mind, je viens d{A}envoyer une demande de terrain. Ma référence est '"),
    ("'Hello Kingz Mind, I just sent a property management request. My reference is '", f"'Bonjour Kingz Mind, je viens d{A}envoyer une demande de gestion immobilière. Ma référence est '"),
    ("'Hello Kingz Mind, I just sent a renovation request. My reference is '", f"'Bonjour Kingz Mind, je viens d{A}envoyer une demande de rénovation. Ma référence est '"),
]
PAGE_JS = {
 "index.html": [("'Hello Kingz Mind, I found you on your website.'", "'Bonjour Kingz Mind, je vous ai trouvés sur votre site web.'")],
 "about.html": [
  ("role:'President'", "role:'Président'"), ("role:'Director of Operations'", "role:'Directeur des opérations'"),
  ("role:'Business Manager'", "role:'Responsable commercial'"), ("role:'Senior Engineer'", "role:'Ingénieur principal'"),
  ("role:'Project Manager'", "role:'Chef de projet'"), ("role:'Office Manager'", "role:'Responsable administratif'"),
  ("name:'Name to come'", "name:'Nom à venir'"),
  ("'Njang Raphael Agbor founded Kingz Mind in 2016 and leads the company, from buying land to handing over keys.'", f"'Njang Raphael Agbor a fondé Kingz Mind en 2016 et dirige l{A}entreprise, de l{A}achat du terrain à la remise des clés.'"),
  ("'Runs day-to-day operations across our sites and services.'", "'Dirige les opérations quotidiennes sur nos chantiers et nos services.'"),
  ("'Looks after clients, contracts and the business side of every project.'", f"'S{A}occupe des clients, des contrats et de l{A}aspect commercial de chaque projet.'"),
  ("'Leads our engineering team: project managers, estimating and safety officers.'", "'Dirige notre équipe technique : chefs de projet, métreurs et responsables sécurité.'"),
  ("'Plans each build and keeps it on time, with the site superintendent.'", "'Planifie chaque chantier et veille aux délais, avec le conducteur de travaux.'"),
  ("'Runs the office, appointments and client records.'", "'Gère le bureau, les rendez-vous et les dossiers clients.'"),
  ("'Hello Kingz Mind, I would like to apply to join your team. I can send my CV here.'", "'Bonjour Kingz Mind, je souhaite rejoindre votre équipe. Je peux envoyer mon CV ici.'"),
  ("News and community stories will appear here. Mr Agbor can post them from the admin page.", "Les actualités et histoires de la communauté apparaîtront ici."),
  (">News could not load.<", f">Les actualités n{A}ont pas pu se charger.<")],
 "projects.html": [("['','All']", "['','Tous']"), ("['available','Available']", "['available','Disponible']"),
  ("['under_construction','Under construction']", "['under_construction','En construction']"), ("['completed','Completed']", "['completed','Terminé']"),
  ("['let','Let']", "['let','Loué']"), ("['sold','Sold']", "['sold','Vendu']"),
  ("'No buildings in this group yet.'", f"'Aucun bâtiment dans ce groupe pour l{A}instant.'")],
 "rentals.html": [("['','All']", "['','Tous']"), ("['available','Available now']", "['available','Disponible maintenant']"), ("['let','Let']", "['let','Loué']"),
  ("'No flats free right now. Book a visit and we will tell you when one opens.'", f"'Aucun appartement libre pour le moment. Prenez rendez-vous et nous vous préviendrons dès qu{A}un se libère.'")],
 "news.html": [("No news yet. Stories about new buildings and community work will appear here.", f"Pas encore d{A}actualités. Les nouvelles de nos chantiers et de nos actions dans la communauté apparaîtront ici."),
  ("News could not load. Please refresh the page.", f"Les actualités n{A}ont pas pu se charger. Veuillez actualiser la page.")],
 "article.html": [("This story was not found.", "Cette histoire est introuvable."), (">All news</a>", ">Toutes les actualités</a>"), (">← News</a>", ">← Actualités</a>")],
 "property.html": [("This property was not found.", "Ce bien est introuvable."), (">See all projects</a>", ">Voir tous les projets</a>"),
  ("'Town to confirm'", "'Ville à confirmer'"), (":'Price on request'", ":'Prix sur demande'"),
  ("`Hello Kingz Mind, I am interested in ${p.title}${p.unit_types?' ('+p.unit_types+')':''}. Is it still available?`",
   "`Bonjour Kingz Mind, je suis intéressé par ${p.title}${p.unit_types?' ('+p.unit_types+')':''}. Est-il toujours disponible ?`"),
  ("${isRent?'Rentals':'Projects'}", "${isRent?'Location':'Projets'}"), ("<span>Where</span>", "<span>Lieu</span>"),
  ("<span>Units</span>", "<span>Logements</span>"), ("<span>Bedrooms</span>", "<span>Chambres</span>"), ("<span>Price</span>", "<span>Prix</span>"),
  ("K.esc(p.image_label)", "K.esc(K.img(p.image_label))"), ("K.esc('About '+p.title)", "K.esc('Au sujet de '+p.title)"),
  (">Book a viewing</button>", ">Réserver une visite</button>"), (">Apply to rent</a>", ">Faire une demande de location</a>"),
  (">Ask on WhatsApp</a>", ">Demander sur WhatsApp</a>")],
 "contact.html": [("KM.wa('Hello Kingz Mind')", "KM.wa('Bonjour Kingz Mind')"), (">Chat with us</a>", ">Écrivez-nous</a>"),
  ("['Phone',", "['Téléphone',"), ("['Email',", "['E-mail',")],
}
ASSET = re.compile(r'''(["'(=]\s*)((?:\.\./)*)(assets/|img/|video/|favicon|apple-touch-icon|site\.webmanifest)''')

def norm(t): return re.sub(r"\s+", " ", t).strip()

def hreflang(path):
    p = "" if path == "index.html" else path.replace("index.html", "")
    return (f'<link rel="alternate" hreflang="en" href="{SITE}/{p}">'
            f'<link rel="alternate" hreflang="fr" href="{SITE}/fr/{p}">'
            f'<link rel="alternate" hreflang="x-default" href="{SITE}/{p}">')

def add_hreflang(html, path):
    html = re.sub(r'<link rel="alternate" hreflang="[^"]+" href="[^"]*">', "", html)
    return html.replace("</head>", hreflang(path) + "\n</head>", 1)

missing = set()
for path in PAGES:
    src = os.path.join(ROOT, path)
    en_html = add_hreflang(open(src, encoding="utf-8").read(), path)
    open(src, "w", encoding="utf-8").write(en_html)                 # English page gets hreflang too
    soup = BeautifulSoup(en_html, "html.parser")
    soup.html["lang"] = "fr"
    # keep English wording for data that goes to Mr Agbor
    for el in soup.select("label, .chip, [data-pay] b"):
        el["data-en"] = norm(el.get_text())
    for op in soup.find_all("option"):
        if not op.has_attr("value"): op["value"] = norm(op.get_text())
    for node in soup.find_all(string=True):
        if isinstance(node, (Comment, Doctype)) or node.parent.name in ("script", "style"): continue
        t = norm(node)
        if not t or not re.search("[A-Za-z]{2}", t): continue
        if t in FR:
            lead = re.match(r"^\s*", node).group(0); tail = re.search(r"\s*$", node).group(0)
            node.replace_with(NavigableString(lead + FR[t] + tail))
        else: missing.add((path, t))
    for el in soup.find_all(True):
        for a in ATTRS:
            v = el.get(a)
            if v and re.search("[A-Za-z]{2}", v):
                if norm(v) in FR: el[a] = FR[norm(v)]
                else: missing.add((path, a + "=" + v))
        if el.name == "meta" and (el.get("name") == "description" or el.get("property") in ("og:title", "og:description")):
            v = norm(el.get("content", ""))
            if v in FR: el["content"] = FR[v]
            elif v: missing.add((path, "meta=" + v))
    if soup.title and norm(soup.title.string or "") in FR: soup.title.string = FR[norm(soup.title.string)]
    out = str(soup)
    for a, b in (FORM_JS if "/" in path else []) + PAGE_JS.get(path, []):
        if a in out: out = out.replace(a, b)
    out = ASSET.sub(lambda m: m.group(1) + "../" + m.group(2) + m.group(3), out)   # one folder deeper
    out = out.replace('content="https://ralph-preview.vercel.app/v4/../img/', 'content="https://ralph-preview.vercel.app/v4/img/')
    dst = os.path.join(ROOT, "fr", path); os.makedirs(os.path.dirname(dst), exist_ok=True)
    open(dst, "w", encoding="utf-8").write(out)
print("French pages written:", len(PAGES))
for p, t in sorted(missing): print("  NO FRENCH:", p, "|", t[:110])
