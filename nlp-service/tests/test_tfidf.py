"""Phase 15: NLP algorithm tests (run: python -m pytest tests/ -v).

Tests the transparent parts: preprocessing, stemming, TF-IDF ranking order,
duplicate thresholding, keyword extraction — no black-box models involved.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.main import (  # noqa: E402
    DuplicateCheckRequest,
    KeywordsRequest,
    SearchRequest,
    SimilarityRequest,
    doc_text,
    duplicate_check,
    keywords,
    manual_cosine,
    preprocess,
    search,
    similarity,
)


def test_preprocess_lowercases_removes_stopwords_and_stems():
    assert preprocess("The Notes on Python Functions!") == ["note", "python", "function"]
    assert preprocess("") == []
    assert preprocess("a an the") == []  # only stop-words -> empty


def test_manual_cosine_known_values():
    assert manual_cosine([1, 0], [0, 1]) == 0.0  # orthogonal
    assert abs(manual_cosine([1, 1], [1, 1]) - 1.0) < 1e-9  # identical
    assert manual_cosine([0, 0], [1, 1]) == 0.0  # zero vector -> 0


def test_search_ranks_relevant_note_first():
    res = search(
        SearchRequest(
            query="Python functions",
            documents=[
                {"id": 1, "title": "Python Functions", "text": "def foo(): pass closures"},
                {"id": 2, "title": "Grocery list", "text": "milk eggs bread"},
            ],
            top_k=5,
        )
    )
    assert res["mode"] == "intelligent"
    assert res["results"][0]["id"] == 1
    assert res["results"][0]["score"] > res["results"][1]["score"]


def test_duplicate_check_threshold_and_exclude_self():
    existing = [
        {"id": 1, "title": "Intro to Python Functions", "text": "def foo(): pass tutorial"}
    ]
    hit = duplicate_check(
        DuplicateCheckRequest(
            title="Intro to Python Functions",
            content="def foo(): pass tutorial",
            existing=existing,
            threshold=0.5,
        )
    )
    assert hit["is_duplicate"] is True

    skipped = duplicate_check(
        DuplicateCheckRequest(
            title="Intro to Python Functions",
            content="def foo(): pass tutorial",
            existing=existing,
            threshold=0.5,
            exclude_id=1,  # edit flow: don't match yourself
        )
    )
    assert skipped["is_duplicate"] is False


def test_keywords_extracts_topic_terms():
    res = keywords(
        KeywordsRequest(
            title="Introduction to Database Management Systems",
            content="database DBMS management information systems data",
        )
    )
    terms = [k["term"] for k in res["keywords"]]
    assert "database" in terms
    assert "the" not in terms  # stop-words never suggested


def test_similarity_never_returns_target_itself():
    res = similarity(
        SimilarityRequest(
            target={"id": 1, "title": "Python Functions", "text": "def foo closures"},
            candidates=[
                {"id": 1, "title": "Python Functions", "text": "def foo closures"},
                {"id": 2, "title": "Python Decorators", "text": "wrap function closures"},
            ],
        )
    )
    ids = [r["id"] for r in res["results"]]
    assert 1 not in ids
    assert 2 in ids


def test_doc_text_weights_title():
    assert doc_text("Python", "milk").count("Python") == 2
