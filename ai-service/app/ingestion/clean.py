import re
import unicodedata
from collections import Counter


def clean_pages(raw_pages: list[tuple[int, str]]) -> list[tuple[int, str]]:
    """Clean extracted pages: strip repeated headers/footers, fix hyphenation, normalize Unicode NFC."""
    if not raw_pages:
        return []

    first_lines: Counter[str] = Counter()
    last_lines: Counter[str] = Counter()
    split_pages: list[tuple[int, list[str]]] = []

    for page_num, text in raw_pages:
        normalized = unicodedata.normalize("NFC", text.replace("\x00", ""))
        # Replace PDF font non-breaking spaces / Unicode hyphens with clean ASCII equivalents
        normalized = normalized.replace("\u00a0", " ").replace("\u2010", "-").replace("\u2011", "-")
        lines = [ln.strip() for ln in normalized.splitlines() if ln.strip()]
        if lines:
            first_lines[lines[0]] += 1
            last_lines[lines[-1]] += 1
        split_pages.append((page_num, lines))

    min_repeat = max(2, len(raw_pages) // 2 + 1) if len(raw_pages) >= 3 else 999
    repeated_headers = {ln for ln, c in first_lines.items() if c >= min_repeat and len(ln) < 120}
    repeated_footers = {ln for ln, c in last_lines.items() if c >= min_repeat and len(ln) < 120}

    cleaned: list[tuple[int, str]] = []
    for page_num, lines in split_pages:
        if lines and lines[0] in repeated_headers:
            lines = lines[1:]
        if lines and lines[-1] in repeated_footers:
            lines = lines[:-1]

        joined = "\n".join(lines)
        # Fix line-break hyphenation (e.g. "agri-\nculture" -> "agriculture")
        joined = re.sub(r"([A-Za-z0-9])-\n([A-Za-z0-9])", r"\1\2", joined)
        # Collapse excessive blank lines while preserving paragraph breaks
        joined = re.sub(r"\n{3,}", "\n\n", joined)
        joined = re.sub(r"[ \t]{2,}", " ", joined).strip()
        if joined:
            cleaned.append((page_num, unicodedata.normalize("NFC", joined)))
    return cleaned
