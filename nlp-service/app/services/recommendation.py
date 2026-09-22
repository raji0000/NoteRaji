"""Related-note recommendation service (Report §4.6).

Ranks candidate notes against the open note's TF-IDF vector.
The target itself is always excluded from results.
"""
from ..algorithms.similarity import rank_scores
from ..algorithms.tfidf import doc_text, vectorize


def related_notes(target, candidates: list, top_k: int, min_score: float = 0.0):
    cands = [c for c in candidates if str(c.id) != str(target.id)]
    if (not target.title and not target.text) or not cands:
        return []
    corpus = [doc_text(target.title, target.text)] + [
        doc_text(c.title, c.text) for c in cands
    ]
    matrix, _ = vectorize(corpus)
    return rank_scores(matrix[0], matrix[1:], cands, top_k, min_score)
