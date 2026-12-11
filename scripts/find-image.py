#!/usr/bin/env python3
"""Find a NEW openly licensed photo, kilim-polygonize it, and add it to a chapter.

Sources (all open for commercial use): Wikimedia Commons, Openverse
(CC0, CC BY, CC BY-SA, public domain marks), and Pexels when
PEXELS_API_KEY is set in the environment. Non-commercial licenses are
excluded because the site carries advertising.

No reuse rule: every sourceUrl already present in any content/**/chapter.json
and every existing localPath is excluded before a candidate is chosen,
across all sources.

Examples:
  python scripts/find-image.py --book book2 --num 1 --slot hero --query "Travnik fortress" --caption "Travnik fortress above the town"
  python scripts/find-image.py --book book1 --num 8 --slot detail --query "burek tray Sarajevo" --candidate 1

Slots: hero sets culture.imageId. conversation sets conversation.imageId.
civic sets civicContext.imageId (Book 1 only). detail and funfact just append.
For grammar, --book grammar --num is the chapter number and the PNG lands in
images/grammar/ch-XX-*.png.
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
USER_AGENT = "LearnBosnianImageBot/1.1 (educational; learnbosnian-project)"


def slug(value: str) -> str:
    value = value.encode("ascii", "ignore").decode()
    return re.sub(r"[^A-Za-z0-9]+", "-", value).strip("-").lower()[:48]


def clean(value: str | None) -> str:
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", value or "")).strip()


def used_sources() -> set[str]:
    used: set[str] = set()
    for path in ROOT.glob("content/**/chapter.json"):
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            continue
        for img in data.get("images") or []:
            for key in ("sourceUrl", "pageUrl", "localPath"):
                if img.get(key):
                    used.add(img[key])
    return used


def request_json(url: str, extra_headers: dict | None = None) -> dict:
    import time
    last: Exception | None = None
    headers = {"User-Agent": USER_AGENT, **(extra_headers or {})}
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=90) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except Exception as exc:  # Commons is slow under parallel batch load
            last = exc
            time.sleep(2 + attempt * 3)
    raise last  # type: ignore[misc]


def discover(query: str, used: set[str]) -> list[dict]:
    params = urllib.parse.urlencode({
        "action": "query",
        "generator": "search",
        "gsrsearch": query,
        "gsrnamespace": "6",
        "gsrlimit": "30",
        "prop": "imageinfo",
        "iiprop": "url|size|mime|extmetadata",
        "iiurlwidth": "1600",
        "format": "json",
        "origin": "*",
    })
    data = request_json(f"https://commons.wikimedia.org/w/api.php?{params}")
    pages = (data.get("query") or {}).get("pages") or {}
    candidates: list[dict] = []
    for page in pages.values():
        info = (page.get("imageinfo") or [{}])[0]
        meta = info.get("extmetadata") or {}
        license_name = clean(meta.get("LicenseShortName", {}).get("value") or meta.get("UsageTerms", {}).get("value"))
        if not re.search(r"cc0|public domain|^cc by\b", license_name.lower()):
            continue
        if not str(info.get("mime") or "").startswith("image/"):
            continue
        page_url = f"https://commons.wikimedia.org/wiki/{urllib.parse.quote(page.get('title', '').replace(' ', '_'))}"
        source_url = info.get("url") or ""
        if page_url in used or source_url in used:
            continue  # no reuse, anywhere in the corpus
        candidates.append({
            "title": page.get("title", ""),
            "pageUrl": page_url,
            "sourceUrl": source_url,
            "downloadUrl": info.get("thumburl") or source_url,
            "author": clean((meta.get("Artist") or {}).get("value")) or "Unknown Commons contributor",
            "license": license_name,
            "description": clean((meta.get("ImageDescription") or {}).get("value")),
            "width": info.get("width"),
            "height": info.get("height"),
        })
    return candidates


OPENVERSE_LICENSES = {"cc0", "by", "by-sa", "pdm"}


def discover_openverse(query: str, used: set[str]) -> list[dict]:
    params = urllib.parse.urlencode({
        "q": query,
        "page_size": "20",
        "license_type": "all",
        "filter_dead": "false",
        "fields": "id,title,url,foreign_landing_url,license,license_version,creator,width,height",
    })
    data = request_json(f"https://api.openverse.org/v1/images/?{params}")
    candidates: list[dict] = []
    for item in data.get("results") or []:
        lic = str(item.get("license") or "").lower()
        if lic not in OPENVERSE_LICENSES:
            continue
        source_url = item.get("url") or ""
        page_url = item.get("foreign_landing_url") or ""
        if not source_url or source_url in used or page_url in used:
            continue
        if not re.search(r"\.(jpe?g|png)(\?|$)", source_url, re.I):
            continue
        version = item.get("license_version") or ""
        license_name = "Public domain" if lic == "pdm" else f"CC {lic.upper()} {version}".strip()
        candidates.append({
            "title": item.get("title") or "Openverse image",
            "pageUrl": page_url,
            "sourceUrl": source_url,
            "downloadUrl": source_url,
            "author": clean(item.get("creator")) or "Unknown Openverse creator",
            "license": license_name,
            "description": clean(item.get("title")),
            "width": item.get("width"),
            "height": item.get("height"),
            "origin": "openverse",
        })
    return candidates


def discover_pexels(query: str, used: set[str]) -> list[dict]:
    import os
    key = os.environ.get("PEXELS_API_KEY", "")
    if not key:
        return []
    params = urllib.parse.urlencode({"query": query, "per_page": "20", "orientation": "landscape"})
    data = request_json(f"https://api.pexels.com/v1/search?{params}", {"Authorization": key})
    candidates: list[dict] = []
    for photo in data.get("photos") or []:
        src = photo.get("src") or {}
        source_url = src.get("large2x") or src.get("original") or ""
        page_url = photo.get("url") or ""
        if not source_url or source_url in used or page_url in used:
            continue
        candidates.append({
            "title": photo.get("alt") or f"Pexels photo {photo.get('id')}",
            "pageUrl": page_url,
            "sourceUrl": source_url,
            "downloadUrl": source_url,
            "author": clean(photo.get("photographer")) or "Unknown Pexels photographer",
            "license": "Pexels License",
            "description": clean(photo.get("alt")),
            "width": photo.get("width"),
            "height": photo.get("height"),
            "origin": "pexels",
        })
    return candidates


def discover_all(query: str, used: set[str], mode: str) -> list[dict]:
    out: list[dict] = []
    if mode in ("auto", "wikimedia"):
        out += discover(query, used)
    if mode in ("auto", "openverse") and (mode == "openverse" or len(out) < 4):
        try:
            out += discover_openverse(query, used)
        except Exception as exc:
            print(f"Openverse search failed for {query!r}: {exc}", file=sys.stderr)
    if mode in ("auto", "pexels") and (mode == "pexels" or len(out) < 4):
        try:
            out += discover_pexels(query, used)
        except Exception as exc:
            print(f"Pexels search failed for {query!r}: {exc}", file=sys.stderr)
    return out


def download(url: str, dest: Path) -> None:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=120) as resp, open(dest, "wb") as fh:
        fh.write(resp.read())


def chapter_file(book: str, num: int) -> Path:
    if book == "grammar":
        return ROOT / "content" / "grammar" / f"chapter-{num:02d}" / "chapter.json"
    return ROOT / "content" / book / f"day-{num:02d}" / "chapter.json"


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # Bosnian diacritics on Windows consoles
    except Exception:
        pass
    ap = argparse.ArgumentParser()
    ap.add_argument("--book", required=True, choices=["book1", "book2", "book3", "grammar"])
    ap.add_argument("--num", required=True, type=int)
    ap.add_argument("--slot", required=True, choices=["hero", "conversation", "civic", "detail", "funfact"])
    ap.add_argument("--query", required=True)
    ap.add_argument("--candidate", type=int, default=0)
    ap.add_argument("--caption", help="Full-sentence caption or alt text. Required for grammar images.")
    ap.add_argument("--credit", help="Short credit label shown on the site.")
    ap.add_argument("--list-only", action="store_true", help="List fresh candidates and exit.")
    ap.add_argument("--source", default="auto", choices=["auto", "wikimedia", "openverse", "pexels"], help="Photo source. Auto merges Commons, then Openverse, then Pexels when results are thin.")
    args = ap.parse_args()

    used = used_sources()
    candidates = discover_all(args.query, used, args.source)
    if args.list_only:
        for i, c in enumerate(candidates):
            print(f"[{i}] ({c.get('origin', 'wikimedia')}) {c['title']} | {c['license']} | {c['author']} | {c['width']}x{c['height']}")
        print(f"{len(candidates)} fresh candidates for query: {args.query}")
        return 0
    if not candidates:
        print(f"No fresh open-license candidate for query: {args.query}", file=sys.stderr)
        return 1
    if args.candidate >= len(candidates):
        print(f"Candidate {args.candidate} out of range ({len(candidates)} fresh).", file=sys.stderr)
        return 1
    cand = candidates[args.candidate]

    target = chapter_file(args.book, args.num)
    if not target.exists():
        print(f"Chapter file does not exist yet: {target}", file=sys.stderr)
        return 1
    chapter = json.loads(target.read_text(encoding="utf-8"))

    stem = slug(cand["title"].replace("File:", ""))
    if args.book == "grammar":
        prefix = f"ch-{args.num:02d}"
        out_dir = ROOT / "frontend" / "public" / "images" / "grammar"
    else:
        prefix = f"day-{args.num:02d}"
        out_dir = ROOT / "frontend" / "public" / "images" / args.book
    out_dir.mkdir(parents=True, exist_ok=True)
    image_id = f"{args.slot}-{stem}"
    local_path = f"/images/{args.book}/{prefix}-{image_id}.png"
    out_path = ROOT / "frontend" / "public" / local_path.lstrip("/")

    tmp_dir = ROOT / ".grok" / "image-runs" / "sources"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    source_path = tmp_dir / f"{args.book}-{prefix}-{image_id}.source"
    download(cand["downloadUrl"], source_path)
    result = subprocess.run(
        [sys.executable, str(ROOT / "scripts" / "polygonize-photo.py"), str(source_path), str(out_path), "--kilim", "--cols", "170", "--rows", "128"],
        capture_output=True, text=True,
    )
    if result.returncode != 0:
        print(result.stdout[-2000:], result.stderr[-2000:], file=sys.stderr)
        return 1

    entry = {
        "id": image_id,
        "alt": args.caption or f"Kilim palette polygon painting based on the credited Commons photo of {cand['title'].replace('File:', '')}.",
        "localPath": local_path,
        "sourceUrl": cand["sourceUrl"],
        "pageUrl": cand["pageUrl"],
        "author": cand["author"],
        "license": cand["license"],
        "credit": args.credit or cand["title"].replace("File:", ""),
    }
    if args.book == "grammar" and args.caption:
        entry["grammarCaption"] = args.caption
    chapter["images"] = [im for im in (chapter.get("images") or []) if im.get("id") != image_id] + [entry]
    if args.slot == "hero":
        chapter.setdefault("culture", {})["imageId"] = image_id
    elif args.slot == "conversation":
        chapter.setdefault("conversation", {})["imageId"] = image_id
    elif args.slot == "civic" and args.book == "book1":
        chapter.setdefault("civicContext", {})["imageId"] = image_id
    chapter["imagesNeeded"] = False
    target.write_text(json.dumps(chapter, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Applied {cand['title']} to {target.relative_to(ROOT)} as {image_id}")
    print(f"PNG: {out_path.relative_to(ROOT)}")
    print("Next: visually compare the polygon to the source photo, then run npm run sync-content.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
