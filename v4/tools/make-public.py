"""Make the folder to upload to Cloudflare Pages at launch:  python tools/make-public.py
   Copies the site to ../public-site without the working files (database setup, tools, Hostinger rules)."""
import os, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(os.path.dirname(ROOT), "public-site")
SKIP = {"supabase", "tools", ".htaccess", "shots.html"}
if os.path.exists(OUT): shutil.rmtree(OUT)
shutil.copytree(ROOT, OUT, ignore=lambda d, names: [n for n in names if n in SKIP])
print("Ready to upload:", OUT)
