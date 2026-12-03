from app.ingestion.chunk import chunk_pages
from app.ingestion.clean import clean_pages


def test_chunker_never_returns_empty_chunks_and_preserves_overlap():
    words = [f"word{i}" for i in range(950)]
    long_text = "1. Eligibility\n" + " ".join(words)
    chunks = chunk_pages([(1, long_text)], source_file="sample.pdf", scheme_id="sid-1", target_words=350, max_words=450, overlap_words=60)

    assert len(chunks) >= 2
    for ch in chunks:
        assert ch.content.strip() != ""
        assert ch.source_file == "sample.pdf"
        assert ch.scheme_id == "sid-1"
        assert ch.page == 1

    # Verify overlap between chunk 0 tail and chunk 1 head
    tail_words = chunks[0].content.split()[-60:]
    head_words = chunks[1].content.split()[:60]
    assert tail_words == head_words


def test_chunker_handles_empty_input():
    assert chunk_pages([], source_file="empty.pdf") == []


def test_clean_removes_repeated_headers_and_fixes_hyphenation():
    pages = [
        (1, "GOVT OF ODISHA HEADER\nAgri-\nculture support scheme.\nPage Footer"),
        (2, "GOVT OF ODISHA HEADER\nMore details about benefits.\nPage Footer"),
        (3, "GOVT OF ODISHA HEADER\nRequired documents list.\nPage Footer"),
    ]
    cleaned = clean_pages(pages)
    assert len(cleaned) == 3
    assert "GOVT OF ODISHA HEADER" not in cleaned[0][1]
    assert "Page Footer" not in cleaned[0][1]
    assert "Agriculture" in cleaned[0][1]
