"""Keyword extraction (Report §4.7).

Single-note mode: IDF needs a corpus, so we rank by normalised term
frequency after stop-word removal. The frontend offers these as
Accept/Reject tag suggestions.
"""
from .tfidf import doc_text, preprocess


def extract_keywords(title: str = "", content: str = "", top_n: int = 8):
    tokens = preprocess(doc_text(title, content))
    if not tokens:
        return []
    freq: dict[str, int] = {}
    for t in tokens:
        freq[t] = freq.get(t, 0) + 1
    total = len(tokens)
    ranked = sorted(freq.items(), key=lambda kv: kv[1], reverse=True)[:top_n]
    return [{"term": term, "score": round(count / total, 4)} for term, count in ranked]
