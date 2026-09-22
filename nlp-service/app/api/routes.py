"""HTTP layer: FastAPI routes. Thin by design — math lives in
algorithms/, orchestration in services/. Routes only validate, delegate,
and shape JSON responses.
"""
from fastapi import APIRouter
from sklearn.metrics.pairwise import cosine_similarity

from ..algorithms.keywords import extract_keywords
from ..algorithms.tfidf import doc_text, preprocess, vectorize
from ..schemas.note import (
    AnalyzeRequest,
    Doc,
    DuplicateCheckRequest,
    KeywordsRequest,
    SearchRequest,
    SimilarityRequest,
)
from ..services.duplicate_detector import check_duplicates
from ..services.recommendation import related_notes
from ..services.search_service import intelligent_search

router = APIRouter()


@router.post("/search")
def search(req: SearchRequest):
    """Intelligent search: rank user's notes by TF-IDF cosine vs the query.

    Example: query "Python functions" ->
      Python Functions 0.94, Python Decorators 0.81, Grocery list 0.02
    """
    if not req.query.strip() or not req.documents:
        return {"query": req.query, "mode": "intelligent", "results": []}
    results = intelligent_search(req.query, req.documents, req.top_k)
    return {"query": req.query, "mode": "intelligent", "results": results}


@router.post("/similarity")
def similarity(req: SimilarityRequest):
    """Related notes: rank candidates against the target note's TF-IDF vector."""
    results = related_notes(req.target, req.candidates, req.top_k, req.min_score)
    return {"target_id": req.target.id, "results": results}


@router.post("/duplicate-check")
def duplicate_check(req: DuplicateCheckRequest):
    """Flag existing notes above threshold (default 0.75, configurable).

    Never auto-deletes/merges — returns candidates and lets the user decide.
    """
    matches = check_duplicates(
        req.title, req.content, req.existing, req.threshold, req.exclude_id
    )
    return {"is_duplicate": len(matches) > 0, "threshold": req.threshold, "matches": matches}


@router.post("/keywords")
def keywords(req: KeywordsRequest):
    """Keyword extraction: top TF terms for Accept/Reject tag suggestions."""
    return {"keywords": extract_keywords(req.title, req.content, req.top_n)}


@router.post("/analyze")
def analyze(req: AnalyzeRequest):
    """Educational/debug endpoint: tokens + vector stats for the report demo."""
    text = doc_text(req.title, req.content)
    tokens = preprocess(text)
    freq: dict[str, int] = {}
    for t in tokens:
        freq[t] = freq.get(t, 0) + 1
    top = sorted(freq.items(), key=lambda kv: kv[1], reverse=True)[:10]
    return {
        "tokens": tokens[:100],
        "token_count": len(tokens),
        "vocab_size": len(freq),
        "top_terms": [{"term": t, "tf": round(c / max(len(tokens), 1), 4)} for t, c in top],
        "note": "TF-IDF vectors are corpus-dependent; call /search for full vectors.",
    }


@router.post("/analyze-batch")
def analyze_batch(docs: list[Doc]):
    """Helper for Laravel's analytics: pairwise duplicate/similarity counts."""
    if len(docs) < 2:
        return {"pairs": 0, "similar_pairs": [], "duplicate_pairs": []}
    corpus = [doc_text(d.title, d.text) for d in docs]
    matrix, _ = vectorize(corpus)
    sims = cosine_similarity(matrix)
    similar, dups = [], []
    for i in range(len(docs)):
        for j in range(i + 1, len(docs)):
            s = round(float(sims[i][j]), 4)
            entry = {"a_id": docs[i].id, "b_id": docs[j].id, "score": s}
            if s >= 0.75:
                dups.append(entry)
            elif s >= 0.35:
                similar.append(entry)
    return {"pairs": len(docs) * (len(docs) - 1) // 2, "similar_pairs": similar,
            "duplicate_pairs": dups}
