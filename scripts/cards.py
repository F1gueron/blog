#!/usr/bin/env python3
"""Render the link preview card of every post into static/assets/img/cards/.

Run it after adding a post or changing its title or cover: python3 scripts/cards.py
Needs Google Chrome. Set CHROME to use another Chromium binary.
A post without a card falls back to default.png (see layouts/_default/baseof.html).
"""
import os
import re
import subprocess
import tempfile
from pathlib import Path
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "static/assets/img/cards"
CHROME = os.environ.get("CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
TAGLINE = "Cybersecurity engineer and bug bounty hunter. Lately my agents do the hunting."


def field(front, key):
    m = re.search(rf'^{key}:\s*"(.*)"\s*$', front, re.M)
    return m.group(1).replace('\\"', '"') if m else ""


def render(name, title, cover="", pos=""):
    query = urlencode({"title": title, "cover": cover, "pos": pos})
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
        subprocess.run(
            [CHROME, "--headless", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
             "--force-device-scale-factor=1", "--window-size=1200,630", "--virtual-time-budget=8000",
             f"--user-data-dir={profile}", f"--screenshot={OUT / name}.png",
             f"{(ROOT / 'scripts/card.html').as_uri()}?{query}"],
            check=True, stderr=subprocess.DEVNULL, timeout=90)
    print(f"{name}.png")


OUT.mkdir(parents=True, exist_ok=True)
render("default", TAGLINE)
for post in sorted((ROOT / "content/posts").glob("*.md")):
    if post.name != "_index.md":
        front = post.read_text().split("---")[1]
        render(post.stem, field(front, "title"), field(front, "cover"), field(front, "coverPos"))
