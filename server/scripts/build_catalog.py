"""
Build the past-paper catalog from the teaching-resources folder.

Reads
  * HKDSE Maths Topic Map 2012-2025.xlsx  (topics, answers, accuracy, LQ parts)
  * MATHS pastpaper MC solution.xlsx      (HKCEE MC answer keys 1990-2011)
and the per-question scans in "HKCEE_DSE Maths Sorted By Years/<year> DSE".

Writes
  * <out>/catalog.json            question metadata (committed to git; no exam content)
  * <storage>/<exam>/<paper>/...  copies of the original scans (NOT committed:
                                  HKEAA copyright, served to admins only)

Usage
  python -I server/scripts/build_catalog.py --source "F:/.../MATH" \
      [--out server/data/pastpapers] [--storage server/storage/pastpapers] [--no-copy]
"""
import argparse
import json
import re
import shutil
import sys
from pathlib import Path

import openpyxl

YEARS_DIR = "HKCEE_DSE Maths Sorted By Years"
TOPIC_MAP = "HKDSE Maths Topic Map 2012-2025.xlsx"
CE_MC_KEY = "MATHS pastpaper MC solution.xlsx"

TOPIC_CODES = [
    "IDX", "LOG", "ALG", "SUB", "PCT", "EST", "EQN", "QUA", "POL", "FUN",
    "INQ", "LP", "RAT", "VAR", "SEQ", "NUM", "CPX", "MEN", "PG", "CIR",
    "TRI", "3D", "COO", "SL", "CE", "LOC", "CEN", "PRB", "PC", "STA",
]

# Topic-map paper label -> folder under YEARS_DIR
DSE_FOLDERS = {"2012 SP": "2012 sample paper DSE", "2012 PP": "2012 Practice paper DSE"}

MC_PATTERNS = [
    re.compile(r"MCQ?[-_ ]?0*(\d+)\.(?:png|jpe?g)$", re.I),       # 2022-DSE-MCQ-01.png, 2021 - MCQ05.png
    re.compile(r"DSE(?:SP|PP)?_Q0*(\d+)\.(?:png|jpe?g)$", re.I),  # 2019DSE_Q001.jpg
    re.compile(r"_Q00 \((\d+)\)\.(?:png|jpe?g)$", re.I),          # 2012DSE_Q00 (9).jpg
]
LQ_PATTERNS = [
    re.compile(r"頁面_0*(\d+)\.(?:png|jpe?g)$", re.I),             # ..._頁面_01.jpg  (= question 1)
    re.compile(r"LQ-(?:Q|1)-0*(\d+)\.(?:png|jpe?g)$", re.I),      # 2022-DSE-LQ-Q-01.png, 2025-DSE-LQ-1-01.png
    re.compile(r"^\d{4} - Q0*(\d+)\.(?:png|jpe?g)$", re.I),       # 2021 - Q01.png
]


# Source files whose name carries the wrong question number (checked against the scan's content).
# file name -> (kind, real question number)
MISNAMED = {
    "2025-DSE-LQ-1-06.png": ("lq", 16),  # the scan is Paper 1 Q16 (logarithms); Q6 has no scan
}


def slug(paper: str) -> str:
    return paper.replace(" ", "-")


def year_of(paper: str) -> int:
    return int(paper[:4])


def variant_of(paper: str) -> str:
    return paper[5:] if len(paper) > 4 else ""


def sort_key(exam: str, paper: str) -> int:
    order = {"SP": 0, "PP": 1, "": 2}
    return year_of(paper) * 10 + order.get(variant_of(paper), 2)


def find_scans(folder: Path):
    """Return ({qno: path} for MC, {qno: path} for LQ) found under folder."""
    mc, lq = {}, {}
    if not folder.exists():
        return mc, lq
    for f in sorted(folder.rglob("*")):
        if not f.is_file() or "solution" in str(f).lower():
            continue
        name = f.name
        if name in MISNAMED:
            kind, q = MISNAMED[name]
            (mc if kind == "mc" else lq).setdefault(q, f)
            continue
        for pat in MC_PATTERNS:
            m = pat.search(name)
            if m:
                mc.setdefault(int(m.group(1)), f)
                break
        else:
            for pat in LQ_PATTERNS:
                m = pat.search(name)
                if m:
                    lq.setdefault(int(m.group(1)), f)
                    break
    return mc, lq


def num(v):
    if v is None or v == "" or v == "n/a":
        return None
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def topics_from(row, header):
    codes = []
    for code in TOPIC_CODES:
        i = header.index(code)
        if row[i] == 1:
            codes.append(code)
    return codes


def build_dse(source: Path):
    wb = openpyxl.load_workbook(source / YEARS_DIR / TOPIC_MAP, read_only=True, data_only=True)
    questions = {}

    rows = list(wb["MC"].iter_rows(values_only=True))
    header = list(rows[0])
    for r in rows[1:]:
        if r[0] is None:
            continue
        paper, q = str(r[0]).strip(), int(r[1])
        questions[(paper, "MC", q)] = {
            "exam": "DSE", "paper": paper, "year": year_of(paper), "variant": variant_of(paper),
            "paperNo": 2, "qno": q, "type": "MC", "section": r[2],
            "answer": r[3], "accuracy": num(r[4]),
            "difficulty": r[5] if r[5] not in (None, "n/a") else None,
            "oldTopic": r[6], "topics": topics_from(r, header),
        }

    rows = list(wb["LQ"].iter_rows(values_only=True))
    header = list(rows[0])
    for r in rows[1:]:
        if r[0] is None:
            continue
        paper, q, section, part = str(r[0]).strip(), int(r[1]), r[2], str(r[3])
        key = (paper, "LQ", q)
        item = questions.get(key)
        if item is None:
            item = questions[key] = {
                "exam": "DSE", "paper": paper, "year": year_of(paper), "variant": variant_of(paper),
                "paperNo": 1, "qno": q, "section": section,
                # HKDSE Paper 1: Section A(1)/A(2) are short questions, Section B long questions
                "type": "LQ" if section == "B" else "SQ",
                "oldTopic": r[6], "topics": [], "parts": [], "marks": 0,
            }
        topics = topics_from(r, header)
        for t in topics:
            if t not in item["topics"]:
                item["topics"].append(t)
        marks = int(r[4]) if isinstance(r[4], (int, float)) else None
        if marks:
            item["marks"] += marks
        if part != "(whole)":
            item["parts"].append({"label": part, "marks": marks, "markGroup": r[5], "topics": topics})
    for item in questions.values():
        if item.get("marks") == 0:
            item["marks"] = None
    return questions


def build_ce(source: Path):
    """HKCEE MC answer keys (no topics or scans yet; added later in the review screen)."""
    wb = openpyxl.load_workbook(source / YEARS_DIR / CE_MC_KEY, read_only=True, data_only=True)
    questions = {}
    block = None
    for r in wb.active.iter_rows(values_only=True):
        if r[0] in ("HKCE", "HKDSE"):
            block = r[0]
            header = r
            continue
        if block != "HKCE" or not isinstance(r[0], int):
            continue
        year = r[0]
        for i, cell in enumerate(header):
            if i == 0 or not str(cell).isdigit():
                continue
            q, ans = int(cell), r[i]
            if ans not in ("A", "B", "C", "D", "E"):
                continue
            paper = str(year)
            questions[(paper, "MC", q)] = {
                "exam": "CE", "paper": paper, "year": year, "variant": "", "paperNo": 2,
                "qno": q, "type": "MC", "section": None, "answer": ans, "topics": [],
            }
    return questions


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", required=True, help="the MATH teaching-resources folder")
    ap.add_argument("--out", default="server/data/pastpapers")
    ap.add_argument("--storage", default="server/storage/pastpapers")
    ap.add_argument("--no-copy", action="store_true", help="do not copy scans")
    args = ap.parse_args()

    source, out, storage = Path(args.source), Path(args.out), Path(args.storage)
    questions = build_dse(source)
    questions.update(build_ce(source))

    # Attach DSE scans
    missing = []
    papers = sorted({k[0] for k in questions if questions[k]["exam"] == "DSE"})
    for paper in papers:
        folder = source / YEARS_DIR / DSE_FOLDERS.get(paper, f"{paper} DSE")
        mc, lq = find_scans(folder)
        for (p, kind, q), item in questions.items():
            if p != paper or item["exam"] != "DSE":
                continue
            scan = (mc if kind == "MC" else lq).get(q)
            if scan is None:
                missing.append(f"{paper} {kind} Q{q}")
                continue
            rel = f"DSE/{slug(paper)}/{'MC' if kind == 'MC' else 'P1'}-{q:02d}{scan.suffix.lower()}"
            item["image"] = rel
            if not args.no_copy:
                dest = storage / rel
                dest.parent.mkdir(parents=True, exist_ok=True)
                if not dest.exists() or dest.stat().st_size != scan.stat().st_size:
                    shutil.copy2(scan, dest)

    items = sorted(
        questions.values(),
        key=lambda x: (x["exam"], sort_key(x["exam"], x["paper"]), x["paperNo"], x["qno"]),
    )
    for x in items:
        x["sortKey"] = sort_key(x["exam"], x["paper"])
    out.mkdir(parents=True, exist_ok=True)
    (out / "catalog.json").write_text(json.dumps(items, ensure_ascii=False, indent=1), encoding="utf-8")

    by = {}
    for x in items:
        k = f'{x["exam"]} {x["type"]}'
        by[k] = by.get(k, 0) + 1
    print("questions:", len(items), by)
    print("with scan:", sum(1 for x in items if x.get("image")))
    print("DSE missing scans:", len(missing))
    for m in missing:
        print("  ", m)


if __name__ == "__main__":
    sys.exit(main())
