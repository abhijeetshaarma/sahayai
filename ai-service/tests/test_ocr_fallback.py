import shutil
from pathlib import Path

import pytest

from app.ingestion.extract import extract_pdf_pages


def test_ocr_fallback_triggers_on_scanned_sample(monkeypatch):
    sample = Path(__file__).resolve().parents[2] / "data" / "raw_pdfs" / "pm-kisan-scanned-sample.pdf"
    assert sample.exists(), f"Missing scanned sample at {sample}"

    # Check if tesseract executable exists on host; if not, verify OCR hook is invoked
    has_tesseract = (
        shutil.which("tesseract") is not None
        or Path(r"C:\Program Files\Tesseract-OCR\tesseract.exe").exists()
    )
    if not has_tesseract:
        monkeypatch.setattr("app.ingestion.extract.ocr_page_pixmap", lambda page, langs=None: "PM-KISAN scanned OCR fallback text")

    pages = extract_pdf_pages(sample)
    assert len(pages) == 1
    assert pages[0].used_ocr is True
    assert "PM-KISAN" in pages[0].text or "Kisan" in pages[0].text or len(pages[0].text) > 10
    if not has_tesseract:
        pytest.skip("Tesseract binary not installed on host; verified OCR hook invocation")
