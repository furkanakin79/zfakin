import os
import io
import re
import sys
import json
import fitz  # PyMuPDF
from PIL import Image

BASE_DIR = r"C:\Users\Furkan\.gemini\antigravity\scratch\zfakin"
PDF_DIR = os.path.join(BASE_DIR, "pdfs")
COVERS_DIR = os.path.join(PDF_DIR, "covers")
PAGES_DIR = os.path.join(PDF_DIR, "pages")
COMICS_JSON = os.path.join(BASE_DIR, "comics.json")
os.makedirs(COVERS_DIR, exist_ok=True)
os.makedirs(PAGES_DIR, exist_ok=True)

def format_mb_tr(byte_size):
    mb = byte_size / (1024 * 1024)
    return f"{mb:.2f} MB".replace(".", ",")

def update_comics_json():
    existing = {}
    if os.path.exists(COMICS_JSON):
        try:
            with open(COMICS_JSON, "r", encoding="utf-8") as f:
                for item in json.load(f):
                    if isinstance(item, dict) and "id" in item:
                        existing[item["id"]] = item
        except Exception as e:
            print(f"Warning: could not parse existing comics.json: {e}")

    items = []
    for name in sorted(os.listdir(PDF_DIR)):
        if not name.lower().endswith(".pdf"):
            continue
        m = re.match(r"^L(\d+)\.pdf$", name, re.IGNORECASE)
        if not m:
            continue
        num = int(m.group(1))
        stem = os.path.splitext(name)[0]
        cid = f"l{num}"
        pdf_path = os.path.join(PDF_DIR, name)
        size_str = format_mb_tr(os.path.getsize(pdf_path))
        doc = fitz.open(pdf_path)
        page_count = len(doc)
        doc.close()

        prev = existing.get(cid, {})
        title = prev.get("title") or f"Ders {num} — Feyza & Mırmır"
        items.append({
            "id": cid,
            "num": num,
            "title": title,
            "subtitle": f"İngilizce Kelime Macerası · {page_count} sayfa",
            "pages": page_count,
            "size": size_str,
            "cover": f"pdfs/covers/{stem}.jpg",
            "pagesDir": f"pdfs/pages/{stem}",
            "url": f"pdfs/{name}",
            "filename": name
        })

    items.sort(key=lambda x: x["num"])
    with open(COMICS_JSON, "w", encoding="utf-8") as f:
        json.dump(items, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"Updated comics.json with {len(items)} comic(s).")

def export_pages(doc, stem, max_dim=1400, jpeg_quality=76):
    out_dir = os.path.join(PAGES_DIR, stem)
    os.makedirs(out_dir, exist_ok=True)
    total_kb = 0
    for i, page in enumerate(doc):
        pix = page.get_pixmap(dpi=130)
        img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
        if max(img.size) > max_dim:
            img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
        p_path = os.path.join(out_dir, f"{i + 1}.jpg")
        img.save(p_path, "JPEG", quality=jpeg_quality, optimize=True)
        total_kb += os.path.getsize(p_path) / 1024
    return len(doc), total_kb

def optimize_pdf(src_path, dst_path, cover_path, stem, max_dim=1400, jpeg_quality=72):
    orig_size = os.path.getsize(src_path)
    doc = fitz.open(src_path)
    page_count = len(doc)

    # Save cover thumbnail from page 1
    if page_count > 0:
        pix = doc[0].get_pixmap(dpi=72)
        img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
        img.thumbnail((420, 420), Image.Resampling.LANCZOS)
        img.save(cover_path, "JPEG", quality=78, optimize=True)

    # Export individual page images for crisp iPad/mobile in-app reading
    exported_count, pages_kb = export_pages(doc, stem, max_dim=1400, jpeg_quality=76)

    # Recompress embedded images only if PDF is still large (> 3 MB)
    recompressed = 0
    seen_xrefs = set()
    if orig_size > 3 * 1024 * 1024:
        for page in doc:
            for img_info in page.get_images(full=True):
                xref = img_info[0]
                if xref in seen_xrefs:
                    continue
                seen_xrefs.add(xref)
                try:
                    base = doc.extract_image(xref)
                    raw = base["image"]
                    im = Image.open(io.BytesIO(raw))
                    if im.mode in ("RGBA", "P", "LA"):
                        bg = Image.new("RGB", im.size, (255, 255, 255))
                        if im.mode == "RGBA":
                            bg.paste(im, mask=im.split()[-1])
                        else:
                            bg.paste(im.convert("RGB"))
                        im = bg
                    elif im.mode != "RGB":
                        im = im.convert("RGB")

                    if max(im.size) > max_dim:
                        im.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)

                    buf = io.BytesIO()
                    im.save(buf, format="JPEG", quality=jpeg_quality, optimize=True)
                    new_bytes = buf.getvalue()
                    if len(new_bytes) < len(raw):
                        page.replace_image(xref, stream=new_bytes)
                        recompressed += 1
                except Exception as e:
                    print(f"  skip xref {xref}: {e}")

        doc.save(dst_path, garbage=4, deflate=True, clean=True)
    doc.close()

    if os.path.exists(dst_path):
        new_size = os.path.getsize(dst_path)
        print(f"{os.path.basename(src_path)}: {page_count} pages, {recompressed}/{len(seen_xrefs)} images recompressed")
        print(f"  PDF: {orig_size / (1024*1024):.2f} MB -> {new_size / (1024*1024):.2f} MB | {exported_count} page JPGs: {pages_kb/1024:.2f} MB")
    else:
        print(f"{os.path.basename(src_path)}: {page_count} pages (already optimized: {orig_size/(1024*1024):.2f} MB) | {exported_count} page JPGs: {pages_kb/1024:.2f} MB")

targets = sys.argv[1:] if len(sys.argv) > 1 else [
    f for f in sorted(os.listdir(PDF_DIR)) if f.lower().endswith(".pdf")
]

for name in targets:
    src = os.path.join(PDF_DIR, name)
    if not os.path.exists(src):
        print(f"Not found: {src}")
        continue
    stem = os.path.splitext(name)[0]
    tmp = os.path.join(PDF_DIR, name + ".opt.tmp")
    cover = os.path.join(COVERS_DIR, stem + ".jpg")
    optimize_pdf(src, tmp, cover, stem)
    if os.path.exists(tmp):
        if os.path.getsize(tmp) < os.path.getsize(src):
            os.replace(tmp, src)
            print(f"  Replaced {name} with optimized version.")
        else:
            os.remove(tmp)
            print(f"  Kept original {name}.")

update_comics_json()
