import io
import os
from dataclasses import dataclass
from pathlib import Path

import pymupdf
import pytesseract
from PIL import Image

SCANNED_TEXT_THRESHOLD = 40


@dataclass
class ExtractedPage:
    page: int
    text: str
    used_ocr: bool = False


def _resolve_tesseract_langs() -> str:
    if os.name == "nt":
        default_exe = Path(r"C:\Program Files\Tesseract-OCR\tesseract.exe")
        if default_exe.exists():
            pytesseract.pytesseract.tesseract_cmd = str(default_exe)
    try:
        available = set(pytesseract.get_languages(config=""))
        preferred = [lang for lang in ("eng", "hin", "ori") if lang in available]
        if preferred:
            return "+".join(preferred)
    except Exception:
        pass
    return "eng"


def ocr_page_pixmap(page: pymupdf.Page, langs: str | None = None) -> str:
    pix = page.get_pixmap(dpi=200)
    image = Image.open(io.BytesIO(pix.tobytes("png")))
    lang_str = langs or _resolve_tesseract_langs()
    return pytesseract.image_to_string(image, lang=lang_str)


def extract_pdf_pages(file_path: str | Path) -> list[ExtractedPage]:
    path = Path(file_path)
    if not path.exists():
        raise FileNotFoundError(f"PDF file not found: {path}")

    pages: list[ExtractedPage] = []
    doc = pymupdf.open(str(path))
    try:
        for idx, page in enumerate(doc, start=1):
            text = (page.get_text("text") or "").strip()
            used_ocr = False
            if len(text) < SCANNED_TEXT_THRESHOLD:
                text = (ocr_page_pixmap(page) or "").strip()
                used_ocr = True
            if text:
                pages.append(ExtractedPage(page=idx, text=text, used_ocr=used_ocr))
    finally:
        doc.close()
    return pages
