"""Duplicate detector service (Report §4.6).

Flags existing notes above threshold. Warn-only by design — the caller
(Laravel + UI) lets the user decide; nothing is auto-deleted or merged.
"""
from sklearn.metrics.pairwise import cosine_similarity

from ..algorithms.tfidf import doc_text, vectorize


def check_duplicates(title: str, content: str, existing: list,
                     threshold: float, exclude_id=None):
    cands = [
        d for d in existing if exclude_id is None or str(d.id) != str(exclude_id)
    ]
    new_text = doc_text(title, content)
    if not new_text.strip() or not cands:
        return []
    corpus = [new_text] + [doc_text(d.title, d.text) for d in cands]
    matrix, _ = vectorize(corpus)
    sims = cosine_similarity(matrix[0], matrix[1:])[0]
    return sorted(
        (
            {"id": d.id, "title": d.title, "score": round(float(s), 4)}
            for d, s in zip(cands, sims)
            if float(s) >= threshold
        ),
        key=lambda m: m["score"],
        reverse=True,
    )
