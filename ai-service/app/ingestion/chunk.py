import re
from dataclasses import dataclass

from app.chat.language import detect_language


@dataclass
class TextChunk:
    scheme_id: str | None
    source_file: str
    page: int
    section: str
    lang: str
    content: str


_HEADING_RE = re.compile(r"^(?:\d+\.\s+[A-Z].+|[A-Z][A-Z0-9\s\-&/]{4,60})$")
_LIST_LINE_RE = re.compile(r"^(?:\d+[.)]\s+|[-*•]\s+|\|.+)")


def _split_blocks(text: str) -> list[tuple[str, str]]:
    """Split text into (section_title, block_text) while keeping numbered lists/tables grouped."""
    lines = text.splitlines()
    blocks: list[tuple[str, str]] = []
    current_section = "General"
    buffer: list[str] = []

    def flush() -> None:
        nonlocal buffer
        if buffer:
            joined = "\n".join(buffer).strip()
            if joined:
                blocks.append((current_section, joined))
            buffer = []

    for line in lines:
        stripped = line.strip()
        if not stripped:
            # Keep numbered list or table items contiguous if buffer is list-like
            if buffer and _LIST_LINE_RE.match(buffer[-1]):
                continue
            flush()
            continue
        if _HEADING_RE.match(stripped) and not _LIST_LINE_RE.match(stripped):
            flush()
            current_section = stripped[:120]
            buffer.append(stripped)
        else:
            buffer.append(stripped)
    flush()
    return blocks


def chunk_pages(
    pages: list[tuple[int, str]],
    source_file: str,
    scheme_id: str | None = None,
    target_words: int = 380,
    max_words: int = 500,
    overlap_words: int = 65,
) -> list[TextChunk]:
    """Pack blocks into ~300-500 word chunks with 50-80 word overlap; never return empty chunks."""
    if not pages:
        return []

    chunks: list[TextChunk] = []
    current_words: list[str] = []
    current_page = pages[0][0]
    current_section = "General"

    def emit_chunk(words: list[str], page: int, section: str) -> None:
        text = " ".join(words).strip()
        if not text:
            return
        chunks.append(
            TextChunk(
                scheme_id=scheme_id,
                source_file=source_file,
                page=page,
                section=section,
                lang=detect_language(text),
                content=text,
            )
        )

    for page_num, page_text in pages:
        blocks = _split_blocks(page_text)
        if not blocks:
            continue
        for section, block in blocks:
            block_words = block.split()
            if not block_words:
                continue

            if not current_words:
                current_page = page_num
                current_section = section

            if len(current_words) + len(block_words) > max_words and current_words:
                emit_chunk(current_words, current_page, current_section)
                overlap = current_words[-overlap_words:] if overlap_words > 0 else []
                current_words = list(overlap)
                current_page = page_num
                current_section = section

            # Handle very large single blocks safely
            if len(block_words) > max_words:
                combined = current_words + block_words
                start = 0
                step = max(1, max_words - overlap_words)
                while start < len(combined):
                    window = combined[start : start + max_words]
                    emit_chunk(window, page_num, section)
                    if start + max_words >= len(combined):
                        break
                    start += step
                current_words = combined[-overlap_words:] if overlap_words > 0 else []
                current_page = page_num
                current_section = section
            else:
                current_words.extend(block_words)
                if len(current_words) >= target_words:
                    emit_chunk(current_words, current_page, current_section)
                    overlap = current_words[-overlap_words:] if overlap_words > 0 else []
                    current_words = list(overlap)
                    current_page = page_num
                    current_section = section

    if current_words:
        # Avoid emitting a tiny pure-overlap duplicate tail if it's identical to previous suffix
        tail = " ".join(current_words).strip()
        if tail and (not chunks or not chunks[-1].content.endswith(tail)):
            emit_chunk(current_words, current_page, current_section)

    return chunks
