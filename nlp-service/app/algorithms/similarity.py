"""Cosine similarity + ranking (Report §4.4).

cosine(a,b) = (a.b) / (||a|| * ||b||), range 0 (unrelated) … 1 (identical).
Production ranking uses sklearn's vectorised cosine_similarity;
manual_cosine() is the reference implementation quoted in the report.
"""
import math

from sklearn.metrics.pairwise import cosine_similarity


def manual_cosine(a: list[float], b: list[float]) -> float:
    """Reference implementation of cosine similarity (used in report)."""
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    if na == 0 or nb == 0:
        return 0.0
    return dot / (na * nb)


def rank_scores(query_vec, doc_matrix, docs, top_k: int, min_score: float = 0.0):
    """Cosine of query vector vs each doc vector -> sorted {id,title,score}."""
    if not docs:
        return []
    sims = cosine_similarity(query_vec, doc_matrix)[0]
    ranked = sorted(
        (
            {"id": d.id, "title": d.title, "score": round(float(s), 4)}
            for d, s in zip(docs, sims)
            if float(s) >= min_score
        ),
        key=lambda r: r["score"],
        reverse=True,
    )
    return ranked[:top_k]
