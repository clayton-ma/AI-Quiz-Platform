"""
Build the HKDSE Mathematics Extended Part Module 1 (Calculus and Statistics) catalog.

Source: the M1 past-paper folder ("Teaching Resources/Mathematics/M1 pp"), which holds
  * one folder per paper (SP, PP, 2012 ... 2026) with one cropped image per question,
    named like "2019-M1-Q-07.png", "2012SP-M1-Q-03.png" or "2025 - M1 - Q-07.png";
  * "DSE M1 by Topic (SP-2026) Word/Topic N - <name>.docx": every question, once, under the
    topic it belongs to (a question spanning several topics sits under the latest one), with
    its section and marks, e.g. "(5 marks)  (2012 DSE-MATH-M1 Q4)".

Writes
  * <out>/catalog-m1.json                 question metadata (committed; no exam content)
  * <storage>/M1/DSE/<paper>/Q-NN.png     the question images, resized (NOT committed:
                                          HKEAA copyright, served to admins only)

Every M1 question is a written question: Section A as type SQ, Section B as type LQ.

Usage
  python server/scripts/build_catalog_m1.py --source "F:/.../Mathematics/M1 pp" \
      [--out server/data/pastpapers] [--storage server/storage/pastpapers] [--no-images]

Requires python-docx and Pillow.
"""
import argparse
import json
import re
import sys
from pathlib import Path

import docx
from PIL import Image

TOPIC_DIR = "DSE M1 by Topic (SP-2026) Word"
# Topic N of the by-topic files -> topic code (server/src/data/topics.js)
TOPIC_CODE = {1: "M1BIN", 2: "M1EXP", 3: "M1DIF", 4: "M1APD", 5: "M1IND", 6: "M1DEF",
              7: "M1PRB", 8: "M1DRV", 9: "M1BGP", 10: "M1NOR", 11: "M1EST"}
REF = re.compile(r"\((SP|PP|\d{4}) DSE-MATH-M1 Q(\d+)\)")
MARKS = re.compile(r"\((\d+)\s*marks?\)")
IMAGE = re.compile(r"^(\d{4})\s*(SP|PP)?\s*-\s*M1\s*-\s*Q-(\d+)\.png$", re.I)
WIDTH = 1600  # stored image width (the crops are ~4000 px wide)


def paper_name(tag):
    return f"2012 {tag}" if tag in ("SP", "PP") else tag


def sort_key(paper):
    return int(paper[:4]) * 10 + {"SP": 0, "PP": 1}.get(paper[5:], 2)


def read_topics(source: Path):
    """paper -> qno -> {section, marks, topics} from the by-topic Word files."""
    out = {}
    also = []  # (paper, qno, code): listed in a topic's note, placed under a later topic
    files = sorted((source / TOPIC_DIR).glob("Topic *.docx"), key=lambda f: int(re.search(r"Topic (\d+)", f.name)[1]))
    for f in files:
        code = TOPIC_CODE[int(re.search(r"Topic (\d+)", f.name)[1])]
        section, marks = None, []
        for p in docx.Document(f).paragraphs:
            t = p.text.strip()
            if re.fullmatch(r"Section [AB]", t):
                section, marks = t[-1], []
                continue
            # "Marking Scheme (2012 DSE-MATH-M1 Q4)" repeats the reference: only the question's line counts
            if t.startswith("Marking Scheme"):
                marks = []
                continue
            ref = REF.search(t)
            # a note line such as "(2015 DSE-MATH-M1 Q5) – Topic 2": also tag it with this topic
            if ref and re.search(r"[–-]\s*Topic \d+\s*$", t):
                also.append((paper_name(ref[1]), int(ref[2]), code))
                continue
            marks += [int(m) for m in MARKS.findall(t)]
            if not ref:
                continue
            paper, qno = paper_name(ref[1]), int(ref[2])
            if qno in out.setdefault(paper, {}):
                sys.exit(f"{paper} Q{qno} is listed twice ({f.name})")
            out[paper][qno] = {"section": section, "marks": sum(marks), "topics": [code]}
            marks = []
    for paper, qno, code in also:
        q = out.get(paper, {}).get(qno)
        if not q:
            sys.exit(f"{paper} Q{qno} is noted under {code} but listed under no topic")
        q["topics"].insert(0, code)
    return out


def find_images(source: Path):
    """paper -> qno -> image path."""
    out = {}
    for f in source.glob("*/*.png"):
        m = IMAGE.match(f.name)
        if m:
            out.setdefault(paper_name(m[2]) if m[2] else m[1], {})[int(m[3])] = f
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", required=True)
    ap.add_argument("--out", default="server/data/pastpapers")
    ap.add_argument("--storage", default="server/storage/pastpapers")
    ap.add_argument("--no-images", action="store_true")
    args = ap.parse_args()
    source = Path(args.source)

    topics = read_topics(source)
    images = find_images(source)
    catalog = []
    for paper, qs in topics.items():
        expect = list(range(1, max(qs) + 1))
        if sorted(qs) != expect:
            print(f"warning: {paper} numbers {sorted(qs)}", file=sys.stderr)
        for qno, info in sorted(qs.items()):
            q = {"subject": "M1", "exam": "DSE", "paper": paper, "year": int(paper[:4]),
                 "variant": paper[5:], "paperNo": 1, "section": info["section"], "qno": qno,
                 "type": "LQ" if info["section"] == "B" else "SQ", "marks": info["marks"],
                 "topics": info["topics"], "sortKey": sort_key(paper)}
            src = images.get(paper, {}).get(qno)
            if src:
                rel = f"M1/DSE/{paper.replace(' ', '-')}/Q-{qno:02d}.png"
                q["image"] = rel
                dst = Path(args.storage) / rel
                if not args.no_images and (not dst.exists() or dst.stat().st_mtime < src.stat().st_mtime):
                    dst.parent.mkdir(parents=True, exist_ok=True)
                    im = Image.open(src).convert("RGB")
                    if im.width > WIDTH:
                        im = im.resize((WIDTH, round(im.height * WIDTH / im.width)), Image.LANCZOS)
                    im.save(dst, optimize=True)
            else:
                print(f"warning: no image for {paper} Q{qno}", file=sys.stderr)
            catalog.append(q)
    for paper, qs in images.items():
        for qno in sorted(set(qs) - set(topics.get(paper, {}))):
            print(f"warning: image {qs[qno].name} has no topic entry", file=sys.stderr)

    catalog.sort(key=lambda x: (x["sortKey"], x["qno"]))
    out = Path(args.out) / "catalog-m1.json"
    out.write_text(json.dumps(catalog, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{len(catalog)} questions, {sum('image' in q for q in catalog)} with images -> {out}")


if __name__ == "__main__":
    main()
