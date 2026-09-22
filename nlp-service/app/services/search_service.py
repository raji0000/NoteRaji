"""Intelligent search service (Report §4.5).

Ranks the caller's notes by TF-IDF cosine against the query vector.
"""
from ..algorithms.similarity import rank_scores
from ..algorithms.tfidf import doc_text, vectorize


def intelligent_search(query: str, documents: list, top_k: int):
    corpus = [doc_text(d.title, d.text) for d in documents]
    matrix, _ = vectorize([query] + corpus)
    # Row 0 is the query; rows 1.. are the notes.
    return rank_scores(matrix[0], matrix[1:], documents, top_k)
