import os
import io
import sys
import fitz  # PyMuPDF
from PIL import Image

PDF_DIR = r"C:\Users\Furkan\.gemini\antigravity\scratch\zfakin\pdfs"
COVERS_DIR = os.path.join(PDF_DIR, "covers")
os.makedirs(COVERS_DIR, exist_ok=True)

def optimize_pdf(src_path, dst_path, cover_path, max_dim=1400, jpeg_quality=72):
    orig_size = os.path.getsize(src_path)
    doc = fitz.open(src_path)
    page_count = len(doc)

    # Save cover thumbnail from page 1
    if page_count > 0:
        pix = doc[0].get_pixmap(dpi=72)
        img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
        img.thumbnail((420, 420), Image.Resampling.LANCZOS)
        img.save(cover_path, "JPEG", quality=78, optimize=True)

    # Inspect and recompress embedded images
    seen_xrefs = set()
    recompressed = 0
    for page in doc:
        for img_info in page.get_images(full=True):
            xref = img_info[0]
            if xref in seen_xrefs:
                continue
            seen_xrefs.add(xref)
            try:
                base = doc.extract_image(xref)
                raw = base["image"]
                ext = base["ext"]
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

                w, h = im.size
                if max(w, h) > max_dim:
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

    new_size = os.path.getsize(dst_path)
    cover_size = os.path.getsize(cover_path) if os.path.exists(cover_path) else 0
    print(f"{os.path.basename(src_path)}: {page_count} pages, {recompressed}/{len(seen_xrefs)} images recompressed")
    print(f"  BEFORE: {orig_size / (1024*1024):.2f} MB  ->  AFTER: {new_size / (1024*1024):.2f} MB  ({(1 - new_size/orig_size)*100:.1f}% smaller)  |  cover: {cover_size/1024:.1f} KB")

targets = sys.argv[1:] if len(sys.argv) > 1 else [
    f for f in sorted(os.listdir(PDF_DIR)) if f.lower().endswith(".pdf")
]

for name in targets:
    src = os.path.join(PDF_DIR, name)
    if not os.path.exists(src):
        print(f"Not found: {src}")
        continue
    tmp = os.path.join(PDF_DIR, name + ".opt.tmp")
    cover = os.path.join(COVERS_DIR, os.path.splitext(name)[0] + ".jpg")
    optimize_pdf(src, tmp, cover)
    # Replace original only if smaller
    if os.path.getsize(tmp) < os.path.getsize(src):
        os.replace(tmp, src)
        print(f"  Replaced {name} with optimized version.")
    else:
        os.remove(tmp)
        print(f"  Kept original {name}.")
