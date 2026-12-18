"""Run at launch (after python tools/build_fr.py) with the real address, e.g.:  python tools/make-sitemap.py https://www.example.com
Rewrites sitemap.xml and the Sitemap line in robots.txt, and the share-picture address in every page."""
import sys, os, re, datetime, glob
site = sys.argv[1].rstrip("/"); root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
pages = ["", "about.html", "projects.html", "rentals.html", "news.html", "contact.html", "privacy.html",
         "land/", "construction/", "apply/", "owners/", "renovation/"]
today = datetime.date.today().isoformat()
xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
xml += [f"  <url><loc>{site}/{l}{p}</loc><lastmod>{today}</lastmod></url>" for l in ("", "fr/") for p in pages] + ["</urlset>", ""]
open(os.path.join(root, "sitemap.xml"), "w", encoding="utf-8").write("\n".join(xml))
r = os.path.join(root, "robots.txt"); t = open(r, encoding="utf-8").read()
open(r, "w", encoding="utf-8").write(re.sub(r"Sitemap: .*", f"Sitemap: {site}/sitemap.xml", t))
for f in glob.glob(os.path.join(root, "**", "*.html"), recursive=True):
    s = open(f, encoding="utf-8").read(); n = re.sub(r'content="https?://[^"]+/img/og-image\.jpg"', f'content="{site}/img/og-image.jpg"', s)
    if n != s: open(f, "w", encoding="utf-8").write(n)
print("sitemap, robots and share links now point to", site)
