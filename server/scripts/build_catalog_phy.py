"""
Build the HKDSE Physics past-paper catalog from the Physics panel's past-paper folder.

Reads, per paper, the question papers (PDF, or Word files converted to PDF with Microsoft
Word) and finds where every question starts, using the PDF text layer or, for scanned
papers, Tesseract OCR. MC answer keys come from server/data/pastpapers/phy-keys.json,
typed from the official marking schemes.

Writes
  * <out>/catalog-phy.json            question metadata (committed; no exam content)
  * <storage>/PHY/DSE/<paper>/<code>.png  one cropped image per question (NOT committed:
                                      HKEAA copyright, served to admins only)

Question codes (see server/src/data/paperKey.js):
  1A-NN  Paper 1 Section A (MC)    1B-NN  Paper 1 Section B (structured, type LQ)
  2-x.y  Paper 2 elective MC       2-Qx   Paper 2 elective structured question (type SQ)

Usage
  python server/scripts/build_catalog_phy.py --source "F:/.../HKDSE Past Paper" \
      [--out server/data/pastpapers] [--storage server/storage/pastpapers] [--papers 2012,2013] [--no-images]

Requires PyMuPDF (fitz), Pillow; Tesseract on PATH for scanned papers; Word for .doc/.docx.
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

import fitz  # PyMuPDF
from PIL import Image

ELECTIVE_TOPIC = {"A": "AST", "B": "ATW", "C": "ENE", "D": "MED"}

# paper label -> list of (part, file relative to --source, first page, last page) ; pages 1-based, inclusive,
# None = whole file. part: "1A" | "1B" | "2" ("1" = Sections A and B in one file).
PAPERS = {
    "2012 SP": [("1A", "Sample Paper/SamplePaper-PHY-Paper1-E.pdf", 2, 12),
                ("1B", "Sample Paper/SamplePaper-PHY-Paper1-E.pdf", 15, 34),
                ("2", "Sample Paper/SamplePaper-PHY-Paper2-E.pdf", None, None)],
    "2012 PP": [("1A", "Practice Paper/PP-phy-E.pdf", 2, 16),
                ("1B", "Practice Paper/PP-phy-E.pdf", 21, 42),
                ("2", "Practice Paper/PP-phy-E.pdf", 45, 63)],
    "2012": [("1A", "2012 HKDSE Physics/HKDSE PHY 2012 Paper 1A.pdf", None, None),
             ("1B", "2012 HKDSE Physics/HKDSE PHY 2012 Paper 1B.pdf", None, None),
             ("2", "2012 HKDSE Physics/HKDSE PHY 2012 Paper 2.pdf", None, None)],
    "2013": [("1A", "2013 HKDSE Physics/HKDSE PHY 2013 Paper 1A.pdf", None, None),
             ("1B", "2013 HKDSE Physics/HKDSE PHY 2013 Paper 1B.pdf", None, None),
             ("2", "2013 HKDSE Physics/HKDSE PHY 2013 Paper 2.pdf", None, None)],
    "2014": [("1A", "2014 HKDSE Physics/HKDSE PHY 2014 Paper 1A.pdf", None, None),
             ("1B", "2014 HKDSE Physics/HKDSE PHY 2014 Paper 1B.pdf", None, None),
             ("2", "2014 HKDSE Physics/HKDSE PHY 2014 Paper 2.pdf", None, None)],
    "2015": [("1A", "2015 HKDSE Physics/2015 DSE Phy 1A-(E).pdf", None, None),
             ("1B", "2015 HKDSE Physics/2015 DSE Phy 1B-(E).pdf", None, None),
             ("2", "2015 HKDSE Physics/2015 DSE Phy 2-(E).pdf", None, None)],
    "2016": [("1A", "2016 HKDSE Physics/1A.pdf", None, None),
             ("1B", "2016 HKDSE Physics/1B.pdf", None, None),
             ("2", "2016 HKDSE Physics/2.pdf", None, None)],
    "2018": [("1A", "2018 HKDSE Physics/2018 DSE Phy 1A-(E).pdf", None, None),
             ("1B", "2018 HKDSE Physics/2018 DSE Phy 1B-(E).docx", None, None),
             ("2", "2018 HKDSE Physics/2018 DSE Phy 2-(E).docx", None, None)],
    "2019": [("1A", "2019 HKDSE Physics/2019 DSE Phy 1A-(E).pdf", None, None),
             ("1B", "2019 HKDSE Physics/2019 DSE Phy 1B-(E).docx", None, None),
             ("2", "2019 HKDSE Physics/2019 DSE Phy 2-(E).docx", None, None)],
    "2020": [("1A", "2020 HKDSE Physics/2020 HKDSE Paper 1A.pdf", None, None),
             ("1B", "2020 HKDSE Physics/2020 HKDSE Paper 1B.docx", None, None),
             ("2", "2020 HKDSE Physics/2020 HKDSE Paper 2.docx", None, None)],
    "2021": [("1A", "2021 HKDSE Physics/2021 HKDSE Paper 1A.pdf", None, None),
             ("1B", "2021 HKDSE Physics/2021 HKDSE Paper 1B.docx", None, None),
             ("2", "2021 HKDSE Physics/2021 HKDSE Paper 2.docx", None, None)],
    "2022": [("1A", "2022 HKDSE Physics/2022 HKDSE Paper 1A.pdf", None, None),
             ("1B", "2022 HKDSE Physics/2022 HKDSE Paper 1B.pdf", None, None),
             ("2", "2022 HKDSE Physics/2022 HKDSE Paper 2.pdf", None, None)],
    # scanned: one PDF holding all three papers (pages split below), read by OCR
    "2023": [("1", "2023 HKDSE Physics/Physics 2023 DSE(Scan).pdf", None, None)],
    "2024": [("1", "2024 HKDSE Physics/2024.pdf", None, None)],
}

# Papers whose parts share one file: paper -> {part: (first page, last page)}; filled per paper after inspection.
PAGE_SPLITS = {"2023": {"1A": (1, 14), "1B": (17, 34), "2": (36, 53)},
               "2024": {"1A": (1, 14), "1B": (17, 35), "2": (37, 53)}}

FOOTER = re.compile(
    r"DSE[-\s]*PHY|^\s*\d{1,2}\s*$|Go on to the next page|Answers written in the margins|"
    r"stick the barcode|^\s*Page total|FOR MARKERS|Not to be taken away|^\s*[-–]\s*\d+\s*[-–]\s*$",
    re.I,
)
STOP = re.compile(r"END OF (SECTION|PAPER)|List of data, formulae|^\s*Section B\s*$", re.I)
MC_START = re.compile(r"^\s*\*?\s*(\d{1,2})\s*[.,](?!\d)\s*(\S|$)")
P2_MC_START = re.compile(r"^\s*\*?\s*([1-4])\s*\.\s*([1-9])\b(?!\.\d)")
# Sample Paper 2 numbers its questions "A1." ... "A8." (MC) and "A9." (structured)
P2_LETTER_START = re.compile(r"^\s*\*?\s*([A-D])\s*([1-9])\s*\.(?!\d)")
P2_SQ_START = re.compile(r"^\s*Q\s*\.?\s*([1-4])\s*[:：.]", re.I)
MARKS = re.compile(r"\((\d{1,2})\s*marks?\)", re.I)

DPI = 150


# ---------------------------------------------------------------- sources

def to_pdf(src: Path, cache: Path) -> Path:
    """Word documents are converted once with Microsoft Word (COM), cached."""
    if src.suffix.lower() == ".pdf":
        return src
    src = src.resolve()
    out = (cache / "pdf" / (src.stem + ".pdf")).resolve()
    if out.exists() and out.stat().st_mtime >= src.stat().st_mtime:
        return out
    out.parent.mkdir(parents=True, exist_ok=True)
    ps = (
        "$w = New-Object -ComObject Word.Application; $w.Visible = $false; "
        f"$d = $w.Documents.Open('{src}', $false, $true); "
        f"$d.SaveAs([ref]'{out}', [ref]17); $d.Close($false); $w.Quit()"
    )
    subprocess.run(["powershell", "-NoProfile", "-Command", ps], check=True, capture_output=True)
    return out


def ocr_lines(page, cache_file: Path):
    """Text lines of a scanned page via Tesseract: [(x0, y0, x1, y1, text)] in PDF points."""
    if not cache_file.exists():
        cache_file.parent.mkdir(parents=True, exist_ok=True)
        png = cache_file.with_suffix(".png")
        page.get_pixmap(dpi=200).save(png)
        base = str(cache_file.with_suffix(""))
        subprocess.run(["tesseract", str(png), base, "--psm", "4", "tsv"], check=True, capture_output=True)
        png.unlink()
    k = 72 / 200
    lines = {}
    for row in cache_file.read_text(encoding="utf-8").splitlines()[1:]:
        c = row.split("\t")
        if len(c) < 12 or not c[11].strip():
            continue
        key = (c[1], c[2], c[3], c[4])
        x, y, w, h = (int(v) for v in c[6:10])
        lines.setdefault(key, []).append((x, y, x + w, y + h, c[11]))
    out = []
    for ws in lines.values():
        out.append((min(w[0] for w in ws) * k, min(w[1] for w in ws) * k,
                    max(w[2] for w in ws) * k, max(w[3] for w in ws) * k, " ".join(w[4] for w in ws)))
    return sorted(out + margin_numbers(page, cache_file.with_name(cache_file.stem + "-margin.tsv")),
                  key=lambda l: (round(l[1]), l[0]))


def margin_numbers(page, cache_file: Path):
    """Question numbers ("12.", "*3.", "2.4", "Q.1:") are small and set apart, and full-page OCR
    often drops them: OCR the left margin strip on its own (300 dpi, uniform block)."""
    if not cache_file.exists():
        r = page.rect
        png = cache_file.with_suffix(".png")
        page.get_pixmap(dpi=300, clip=fitz.Rect(r.width * 0.04, 0, r.width * 0.22, r.height)).save(png)
        subprocess.run(["tesseract", str(png), str(cache_file.with_suffix("")), "--psm", "6", "tsv"],
                       check=True, capture_output=True)
        png.unlink()
    k = 72 / 300
    x_off = None
    out = []
    for row in cache_file.read_text(encoding="utf-8").splitlines()[1:]:
        c = row.split("\t")
        if len(c) < 12 or not c[11].strip():
            continue
        t = c[11].strip()
        if re.fullmatch(r"\*?\d{1,2}[.,]|\*?[1-4]\.[1-9]|Q\.?[1-4]:?", t):
            x, y, w, h = (int(v) for v in c[6:10])
            x0 = page.rect.width * 0.04 if page is not None else 0
            out.append((x0 + x * k, y * k, x0 + (x + w) * k, (y + h) * k, t + " "))
    return out


def page_lines(doc, pno, cache: Path, tag: str):
    """(lines, (clip x0, clip x1)): text rows, and the horizontal band inside any rotated
    "Answers written in the margins will not be marked." margin text."""
    page = doc[pno]
    w = page.rect.width
    raw = page.get_text("dict")
    lines, vertical = [], []
    for b in raw["blocks"]:
        for ln in b.get("lines", []):
            text = "".join(s["text"] for s in ln["spans"]).strip()
            if not text:
                continue
            x0, y0, x1, y1 = ln["bbox"]
            if abs(ln["dir"][1]) > 0.9:
                vertical.append((x0, x1))
            else:
                lines.append((x0, y0, x1, y1, text))
    if sum(len(l[4]) for l in lines) < 40:  # scanned page
        lines = ocr_lines(page, cache / "ocr" / f"{tag}-p{pno + 1:03d}.tsv")
        margins = any(re.search(r"margins", l[4], re.I) for l in lines)
        clip = (w * 0.088, w * 0.878) if margins else (w * 0.04, w * 0.96)
    else:
        lines.sort(key=lambda l: (round(l[1]), l[0]))
        lines = merge_rows(lines)
        # only rotated text in the outer margins (a figure's vertical axis label is not a margin)
        left = [x1 for x0, x1 in vertical if x1 < w * 0.15]
        right = [x0 for x0, x1 in vertical if x0 > w * 0.85]
        clip = (max(left) + 3 if left else w * 0.04, min(right) - 3 if right else w * 0.96)
    return lines, clip


def merge_rows(lines):
    """PDF text lines on the same baseline (e.g. "1." and the question text) -> one row."""
    out = []
    for l in lines:
        if out and abs(out[-1][1] - l[1]) < 3 and l[0] >= out[-1][0]:
            p = out[-1]
            out[-1] = (p[0], min(p[1], l[1]), max(p[2], l[2]), max(p[3], l[3]), p[4] + " " + l[4])
        else:
            out.append(l)
    return out


# ---------------------------------------------------------------- detection

def find_starts(pages, part):
    """Question starts: [(code, qno, section, type, page, y)] in reading order."""
    starts = []
    expect = 1
    p2_expect = (1, 1)
    for pno, (w, h, lines) in enumerate(pages):
        for (x0, y0, x1, y1, text) in lines:
            # retyped papers (2020, 2021) number questions "20-07." / "20-1.1"
            text = re.sub(r"^(\s*\*?\s*)\d\d\s*-\s*(?=\d|Q)", r"\g<1>", text)
            if starts and STOP.search(text) and not re.search(r"Section B", text, re.I):
                return starts
            if x0 > w * 0.22:
                continue
            if part in ("1A", "1B"):
                # OCR often reads a leading "1." as "l." / "I." / "|."
                m = MC_START.match(re.sub(r"^(\s*\*?\s*)[lI|]([.,])", r"\g<1>1\2", text))
                if m and int(m.group(1)) == expect:
                    starts.append((part, expect, pno, y0))
                    expect += 1
            else:
                m = P2_LETTER_START.match(text)
                if m:
                    sec, n = "ABCD".index(m.group(1)) + 1, int(m.group(2))
                    if n == 9 and sec == p2_expect[0] and p2_expect[1] > 8:
                        starts.append(("2Q", sec, pno, y0))
                        p2_expect = (sec + 1, 1)
                    elif (sec, n) == p2_expect:
                        starts.append(("2M", float(f"{sec}.{n}"), pno, y0))
                        p2_expect = (sec, n + 1)
                    continue
                m = P2_SQ_START.match(text)
                if m and int(m.group(1)) == p2_expect[0] and p2_expect[1] > 8:
                    starts.append(("2Q", int(m.group(1)), pno, y0))
                    p2_expect = (p2_expect[0] + 1, 1)
                    continue
                m = P2_MC_START.match(text)
                if m and (int(m.group(1)), int(m.group(2))) == p2_expect:
                    starts.append(("2M", float(f"{m.group(1)}.{m.group(2)}"), pno, y0))
                    p2_expect = (p2_expect[0], p2_expect[1] + 1)
    return starts


SHARED = re.compile(r"^\(?\s*For\s+questions?\s+(\d+(?:\.\d+)?)\s+(?:and|to|-)\s+(\d+(?:\.\d+)?)", re.I)


def stops_after(pages, pno, y):
    """First STOP marker after (pno, y), or the end of the document."""
    for p in range(pno, len(pages)):
        for (x0, y0, x1, y1, text) in pages[p][2]:
            if (p > pno or y0 > y + 2) and STOP.search(text):
                return p, y0
    return len(pages) - 1, pages[-1][1]


def content_box(page_info):
    """Vertical band between the page header and footer: below header lines in the top 12 % and
    above footer lines in the bottom 20 % (so drawings without text are kept)."""
    w, h, lines = page_info
    top, bottom = h * 0.04, h * 0.95
    for l in lines:
        if FOOTER.search(l[4]):
            if l[3] < h * 0.12:
                top = max(top, l[3] + 3)
            elif l[1] > h * 0.8:
                bottom = min(bottom, l[1] - 3)
    return top, bottom


# ---------------------------------------------------------------- images

def squeeze(img: Image.Image) -> Image.Image:
    """Removes blank space and dotted answer lines (thin, isolated bands of evenly spread dots),
    keeping short gaps so the layout still reads naturally."""
    g = img.convert("L")
    w, h = g.size
    px = g.load()
    info = []  # per row: (ink count, dotted-looking)
    for y in range(h):
        dark = [x for x in range(w) if px[x, y] < 150]
        n = len(dark)
        if n < max(3, w // 500):
            info.append((0, False))
            continue
        longest, run, prev = 0, 0, -10
        for x in dark:
            run = run + 1 if x - prev == 1 else 1
            longest = max(longest, run)
            prev = x
        spread = (dark[-1] - dark[0]) / w
        info.append((n, spread > 0.6 and longest <= 6 and n < w * 0.45))
    keep = [n > 0 for n, _ in info]
    y = 0
    while y < h:  # bands of consecutive inked rows
        if not keep[y]:
            y += 1
            continue
        y1 = y
        while y1 < h and keep[y1]:
            y1 += 1
        if y1 - y <= 4 and all(info[k][1] for k in range(y, y1)):
            for k in range(y, y1):
                keep[k] = False
        y = y1
    rows, gap = [], 0
    for y in range(h):
        if keep[y]:
            gap = 0
            rows.append(y)
        else:
            gap += 1
            if gap <= 16:
                rows.append(y)
    out = Image.new("RGB", (w, len(rows)), "white")
    src = img.convert("RGB")
    for i, y in enumerate(rows):
        out.paste(src.crop((0, y, w, y + 1)), (0, i))
    return out


def crop(doc, pages, clips, segs, dest: Path):
    pieces = []
    for pno, y0, y1 in segs:
        if y1 - y0 < 4:
            continue
        clip = fitz.Rect(clips[pno][0], y0, clips[pno][1], y1)
        pix = doc[pno].get_pixmap(dpi=DPI, clip=clip)
        pieces.append(Image.frombytes("RGB", (pix.width, pix.height), pix.samples))
    if not pieces:
        return False
    width = max(p.width for p in pieces)
    total = sum(p.height for p in pieces)
    sheet = Image.new("RGB", (width, total), "white")
    y = 0
    for p in pieces:
        sheet.paste(p, (0, y))
        y += p.height
    sheet = squeeze(sheet)
    dest.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(dest, optimize=True)
    return True


def segments(pages, a, b):
    """Page strips from start a=(pno, y) up to b=(pno, y), inside each page's content box."""
    segs = []
    for p in range(a[0], b[0] + 1):
        top, bottom = content_box(pages[p])
        y0 = a[1] - 6 if p == a[0] else top
        y1 = b[1] - 3 if p == b[0] else bottom
        segs.append((p, max(y0, top if p != a[0] else 0), min(y1, bottom)))
    return segs


def segment_text(pages, segs):
    return "\n".join(l[4] for p, y0, y1 in segs for l in pages[p][2] if y0 - 2 <= l[1] <= y1)


# ---------------------------------------------------------------- main

def sort_key(paper):
    order = {"SP": 0, "PP": 1}
    return int(paper[:4]) * 10 + order.get(paper[5:], 2)


def build_part(paper, part, pdf: Path, first, last, cache, storage, images, keys):
    doc = fitz.open(pdf)
    lo = (first or 1) - 1
    hi = (last or len(doc)) - 1
    tag = f"{paper.replace(' ', '-')}-{part}"
    pages, clips = [], []
    for pno in range(len(doc)):
        if lo <= pno <= hi:
            r = doc[pno].rect
            lines, clip = page_lines(doc, pno, cache, tag)
            pages.append((r.width, r.height, lines))
            clips.append(clip)
        else:
            r = doc[pno].rect
            pages.append((r.width, r.height, []))
            clips.append((r.width * 0.04, r.width * 0.96))

    items = []
    sections = ["1A", "1B"] if part == "1" else [part]
    offset_page, offset_y = lo, 0
    for sec in sections:
        sub = [pg if i >= offset_page else (pg[0], pg[1], []) for i, pg in enumerate(pages)]
        if sec == "1B" and part == "1":
            # Section B restarts at Q1 after the "END OF SECTION A" marker
            sub = [(pg[0], pg[1], [l for l in pg[2] if i > offset_page or l[1] > offset_y]) if i >= offset_page else (pg[0], pg[1], [])
                   for i, pg in enumerate(pages)]
        starts = find_starts(sub, sec)
        if not starts:
            print(f"  ! {paper} {sec}: no questions found")
            continue
        end = stops_after(sub, starts[-1][2], starts[-1][3])
        # "(For questions 1.7 and 1.8) The figure below ..." between two questions: that material
        # is cut from the earlier question and put in front of every question it names.
        cuts, shared = {}, []
        for i, (kind, qno, pno, y) in enumerate(starts):
            nxt = (starts[i + 1][2], starts[i + 1][3]) if i + 1 < len(starts) else end
            for p, y0, y1 in segments(pages, (pno, y), nxt):
                for l in pages[p][2]:
                    m = SHARED.match(l[4])
                    if m and y0 + 8 <= l[1] <= y1 and l[0] < pages[p][0] * 0.22 and i not in cuts:
                        cuts[i] = (p, l[1])
                        shared.append((float(m.group(1)), float(m.group(2)), segments(pages, (p, l[1]), nxt)))
        for i, (kind, qno, pno, y) in enumerate(starts):
            nxt = (starts[i + 1][2], starts[i + 1][3]) if i + 1 < len(starts) else end
            segs = segments(pages, (pno, y), cuts.get(i, nxt))
            lead = [sg for a, b, sl in shared if a <= float(qno) <= b for sg in sl]
            text = segment_text(pages, segs)
            segs = lead + segs
            text = segment_text(pages, segs)
            if kind in ("1A", "1B"):
                q = {"paperNo": 1, "section": "A" if kind == "1A" else "B", "qno": qno,
                     "type": "MC" if kind == "1A" else "LQ"}
                code = f"{kind}-{qno:02d}"
            elif kind == "2M":
                sec_letter = "ABCD"[int(qno) - 1]
                q = {"paperNo": 2, "section": sec_letter, "qno": qno, "type": "MC"}
                code = f"2-{qno:g}"
            else:
                sec_letter = "ABCD"[qno - 1]
                q = {"paperNo": 2, "section": sec_letter, "qno": qno, "type": "SQ"}
                code = f"2-Q{qno}"
            if q["type"] != "MC":
                marks = sum(int(m) for m in MARKS.findall(text))
                if marks:
                    q["marks"] = marks
            if q["type"] == "MC":
                q["answer"] = keys.get(code)
            q["topics"] = [ELECTIVE_TOPIC[q["section"]]] if q["paperNo"] == 2 else []
            rel = f"PHY/DSE/{paper.replace(' ', '-')}/{code}.png"
            if images:
                crop(doc, pages, clips, segs, storage / rel)
            if (storage / rel).exists():
                q["image"] = rel
            items.append(q)
        if sec == "1A" and part == "1":
            offset_page, offset_y = end
    return items


def main():
    sys.stdout.reconfigure(line_buffering=True)
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", required=True, help="the HKDSE Past Paper folder of the Physics panel")
    ap.add_argument("--out", default="server/data/pastpapers")
    ap.add_argument("--storage", default="server/storage/pastpapers")
    ap.add_argument("--keys", default="server/data/pastpapers/phy-keys.json")
    ap.add_argument("--papers", help="comma-separated paper labels (default: all)")
    ap.add_argument("--no-images", action="store_true", help="do not (re)crop question images")
    args = ap.parse_args()

    source, out, storage = Path(args.source), Path(args.out), Path(args.storage)
    cache = storage / "_cache"
    keys_all = json.loads(Path(args.keys).read_text(encoding="utf-8"))
    catalog_file = out / "catalog-phy.json"
    existing = json.loads(catalog_file.read_text(encoding="utf-8")) if catalog_file.exists() else []
    wanted = args.papers.split(",") if args.papers else list(PAPERS)

    built = []
    for paper in wanted:
        keys = {}
        for part, key in keys_all.get(paper, {}).items():
            if part.startswith("_"):
                continue
            if part == "1A":
                keys.update({f"1A-{i + 1:02d}": k for i, k in enumerate(key.replace(" ", ""))})
            elif part in "ABCD":
                n = "ABCD".index(part) + 1
                keys.update({f"2-{n}.{i + 1}": k for i, k in enumerate(key.replace(" ", ""))})
        for part, rel, first, last in PAPERS[paper]:
            split = PAGE_SPLITS.get(paper, {})
            parts = [(p, a, b) for p, (a, b) in split.items()] if split else [(part, first, last)]
            for sub, a, b in parts:
                pdf = to_pdf(source / rel, cache)
                items = build_part(paper, sub, pdf, a, b, cache, storage, not args.no_images, keys)
                for q in items:
                    q.update({"subject": "PHY", "exam": "DSE", "paper": paper, "year": int(paper[:4]),
                              "variant": paper[5:] if len(paper) > 4 else "", "sortKey": sort_key(paper)})
                built.extend(items)
                by = {}
                for q in items:
                    by[f"{q['paperNo']}{q['section']}{q['type']}"] = by.get(f"{q['paperNo']}{q['section']}{q['type']}", 0) + 1
                print(f"{paper} {sub}: {len(items)} questions {by}")

        save_catalog(catalog_file, existing, built, wanted[: wanted.index(paper) + 1])


def save_catalog(catalog_file, existing, built, done):
    keep = [q for q in existing if q["paper"] not in done]
    order = ["subject", "exam", "paper", "year", "variant", "paperNo", "section", "qno", "type",
             "answer", "marks", "topics", "image", "sortKey"]
    items = sorted(keep + [{k: q[k] for k in order if k in q} for q in built],
                   key=lambda x: (x["sortKey"], x["paperNo"], x["section"], x["qno"]))
    catalog_file.write_text(json.dumps(items, ensure_ascii=False, indent=1), encoding="utf-8")
    missing = [f"{q['paper']} {q['paperNo']}{q['section']} Q{q['qno']:g}" for q in items if q["type"] == "MC" and not q.get("answer")]
    print("catalog:", len(items), "questions;", len(missing), "MC without a key")


if __name__ == "__main__":
    sys.exit(main())
