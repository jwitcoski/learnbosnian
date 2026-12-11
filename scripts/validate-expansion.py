#!/usr/bin/env python3
"""Validate chapters against content/EXPANSION_STANDARD.md.

Usage:
  python scripts/validate-expansion.py                # whole corpus, summary
  python scripts/validate-expansion.py book1/day-01   # one lesson
  python scripts/validate-expansion.py grammar/chapter-01
Exit code 1 when any checked chapter fails an error-level rule.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MIN_SENTENCE_WORDS = 8
SENT_SPLIT = re.compile(r"(?<=[.!?])\s+")


def sentences(text: str) -> list[str]:
    flat = re.sub(r"\s+", " ", text or "").strip()
    if not flat:
        return []
    return [s.strip() for s in SENT_SPLIT.split(flat) if s.strip()]


def short_sentences(text: str, label: str, errors: list[str]) -> None:
    for s in sentences(text):
        # Quoted drill lines and greetings inside prose are exempt.
        if s.startswith(("'", '"', "“")):
            continue
        if len(s.split()) < MIN_SENTENCE_WORDS:
            errors.append(f"{label}: short sentence ({len(s.split())}w): {s[:80]}")


def words(text: str) -> int:
    return len(re.sub(r"\s+", " ", text or "").strip().split()) if (text or "").strip() else 0


def check_prose(body: str | None, body_bs: str | None, label: str, errors: list[str], warns: list[str]) -> None:
    if not body:
        errors.append(f"{label}: missing English body")
        return
    if not body_bs:
        errors.append(f"{label}: missing Bosnian twin bodyBs")
    short_sentences(body, f"{label} EN", errors)
    if body_bs:
        short_sentences(body_bs, f"{label} BS", errors)
    for dash in ("—", "–"):
        if dash in (body or "") or dash in (body_bs or ""):
            errors.append(f"{label}: contains {dash} punctuation")


def check_chapter(path: Path, book_kind: str) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warns: list[str] = []
    data = json.loads(path.read_text(encoding="utf-8"))
    name = str(path.relative_to(ROOT))

    def err(msg: str) -> None:
        errors.append(f"{name}: {msg}")

    blocks = data.get("lessonBlocks") or []
    if len(blocks) < 3:
        warns.append(f"{name}: lessonBlocks={len(blocks)} (standard wants A, B, C)")
    for b in blocks:
        check_prose(b.get("body"), b.get("bodyBs"), f"{name} block {b.get('id')}", errors, warns)
        if words(b.get("body") or "") < 200:
            warns.append(f"{name} block {b.get('id')}: English body under 200 words")
        if b.get("bodyBs") and words(b["bodyBs"]) < 140:
            warns.append(f"{name} block {b.get('id')}: Bosnian body under 140 words")

    culture = data.get("culture") or {}
    if culture:
        check_prose(culture.get("body"), culture.get("bodyBs"), f"{name} culture", errors, warns)
        if words(culture.get("body") or "") < 200:
            warns.append(f"{name} culture: English body under 200 words")

    for g in data.get("grammar") or []:
        check_prose(g.get("explanation"), g.get("explanationBs"), f"{name} grammar '{g.get('title')}'", errors, warns)

    for f in data.get("funFacts") or []:
        check_prose(f.get("body"), f.get("bodyBs"), f"{name} funFact '{f.get('title')}'", errors, warns)

    lines = ((data.get("conversation") or {}).get("lines")) or []
    if lines and len(lines) < 14:
        warns.append(f"{name}: conversation lines={len(lines)} (standard wants 14)")
    for i, line in enumerate(lines):
        if line.get("speaker") != "Mrvica":
            if len((line.get("bosnian") or "").split()) < MIN_SENTENCE_WORDS:
                warns.append(f"{name} line {i}: Bosnian line under {MIN_SENTENCE_WORDS} words")
            if len((line.get("english") or "").split()) < MIN_SENTENCE_WORDS:
                warns.append(f"{name} line {i}: English line under {MIN_SENTENCE_WORDS} words")

    quiz = data.get("sectionQuiz") or data.get("quiz") or {}
    questions = quiz.get("questions") or []
    if questions and len(questions) < 24:
        warns.append(f"{name}: quiz questions={len(questions)} (standard wants 24, about twenty minutes)")
    for q in questions:
        if len(q.get("options") or []) != 4:
            err(f"quiz {q.get('id')}: options must be 4")
        if not q.get("explanation"):
            err(f"quiz {q.get('id')}: missing explanation")
        if not q.get("skill"):
            err(f"quiz {q.get('id')}: missing skill")

    practice = data.get("practice") or []
    if practice and len(practice) < 18:
        warns.append(f"{name}: practice={len(practice)} (standard wants 18)")

    images = data.get("images") or []
    if images and len(images) < 4:
        warns.append(f"{name}: images={len(images)} (standard wants at least 4 fresh)")
    return errors, warns


def check_image_uniqueness(errors: list[str]) -> None:
    seen_src: dict[str, str] = {}
    seen_loc: dict[str, str] = {}
    for path in sorted(ROOT.glob("content/**/chapter.json")):
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            continue
        for img in data.get("images") or []:
            src = img.get("sourceUrl") or ""
            loc = img.get("localPath") or ""
            where = f"{path.relative_to(ROOT)}#{img.get('id')}"
            if src and src in seen_src:
                errors.append(f"image reuse: {src[:80]} used by {seen_src[src]} and {where}")
            elif src:
                seen_src[src] = where
            if loc and loc in seen_loc:
                errors.append(f"image reuse: {loc} used by {seen_loc[loc]} and {where}")
            elif loc:
                seen_loc[loc] = where


def main() -> int:
    args = sys.argv[1:]
    if args:
        paths: list[Path] = []
        for a in args:
            paths.append(ROOT / "content" / a / "chapter.json")
    else:
        paths = sorted(ROOT.glob("content/book1/day-*/chapter.json"))
        paths += sorted(ROOT.glob("content/grammar/chapter-*/chapter.json"))
        paths += sorted(ROOT.glob("content/book2/day-*/chapter.json"))
        paths += sorted(ROOT.glob("content/book3/day-*/chapter.json"))

    all_errors: list[str] = []
    all_warns: list[str] = []
    for path in paths:
        if not path.exists():
            print(f"MISSING {path.relative_to(ROOT)}")
            all_errors.append(f"{path}: missing file")
            continue
        e, w = check_chapter(path, path.parent.parent.name)
        # Only fail the run on chapters that have entered the expansion.
        # Legacy chapters report as warnings until their batch rewrites them.
        expanded = False
        try:
            head = path.read_text(encoding="utf-8")
            expanded = "bodyBs" in head or "EXPANDED" in head or "FULL REWRITE" in head
        except Exception:
            pass
        status = "EXPANDED" if expanded else "legacy"
        print(f"{status} {path.relative_to(ROOT)}: {len(e)} errors, {len(w)} warnings")
        if expanded:
            all_errors.extend(e)
        all_warns.extend(w)

    img_errors: list[str] = []
    check_image_uniqueness(img_errors)
    print(f"Image uniqueness violations: {len(img_errors)}")
    for line in img_errors[:40]:
        print(f"  IMG {line}")
    if img_errors:
        all_warns.extend(img_errors)

    print(f"\nErrors (expanded chapters): {len(all_errors)}")
    for line in all_errors[:60]:
        print(f"  ERR {line}")
    print(f"Warnings (all chapters): {len(all_warns)}")
    for line in all_warns[:40]:
        print(f"  WARN {line}")
    return 1 if all_errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
