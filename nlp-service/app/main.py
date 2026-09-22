"""NoteRaji NLP Service — entry point (thin).

Pipeline lives in packages so each maps to one report section:
  algorithms/tfidf.py      preprocessing + TF-IDF vectors  (§4.2–4.3)
  algorithms/similarity.py cosine + ranking                (§4.4)
  algorithms/keywords.py   keyword extraction              (§4.7)
  services/*               search / recommendation / duplicates (§4.5–4.6)
  schemas/note.py          request shapes
  api/routes.py            HTTP endpoints (thin)

The names below are re-exported so existing imports
(`from app.main import search, preprocess, …`) keep working.
"""
from fastapi import FastAPI

from .algorithms.keywords import extract_keywords
from .algorithms.similarity import manual_cosine, rank_scores
from .algorithms.tfidf import (
    STOPWORDS,
    doc_text,
    light_stem,
    preprocess,
    vectorize,
)
from .api.routes import (
    analyze,
    analyze_batch,
    duplicate_check,
    keywords,
    router,
    search,
    similarity,
)
from .schemas.note import (
    AnalyzeRequest,
    Doc,
    DuplicateCheckRequest,
    KeywordsRequest,
    SearchRequest,
    SimilarityRequest,
)
from .services.duplicate_detector import check_duplicates
from .services.recommendation import related_notes
from .services.search_service import intelligent_search

app = FastAPI(title="NoteRaji NLP Service")
app.include_router(router)


@app.get("/")
def root():
    return {"message": "NoteRaji NLP Service is running"}


@app.get("/health")
def health():
    return {"status": "ok", "service": "nlp-service"}


__all__ = [
    "app", "router",
    "STOPWORDS", "doc_text", "light_stem", "preprocess", "vectorize",
    "manual_cosine", "rank_scores", "extract_keywords",
    "intelligent_search", "related_notes", "check_duplicates",
    "Doc", "SearchRequest", "SimilarityRequest", "DuplicateCheckRequest",
    "KeywordsRequest", "AnalyzeRequest",
    "search", "similarity", "duplicate_check", "keywords",
    "analyze", "analyze_batch",
]
