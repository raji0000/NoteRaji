"""TF-IDF pipeline: preprocessing + vectorization.

Report §4.2–4.3. No neural models — transparent term-count math only.
"""
import re

from sklearn.feature_extraction.text import TfidfVectorizer

# Minimal English stop-word list embedded (no NLTK download needed, works
# offline in Docker and in the exam hall). ~120 most common function words.
STOPWORDS = frozenset(
    """
    a an and are as at be but by for from had has have he her hers him his
    i if in into is it its of on or that the their them they this to was were
    will with you your ours ourselves out over own same she should so some
    such than too very can just don should now my me we our ours you your
    yours he him his she her hers it its they them their theirs what which
    who whom why how all any both each few more most other into over after
    before between through during again once here there when where while
    about above below up down under again further then than too very can
    will just don should now need needn might mustn shan won wasn weren
    isn aren couldn didn doesn hadn hasn haven isn ma mightn
    """.split()
)

_TOKEN_RE = re.compile(r"[a-z0-9]+")  # keep alphanumerics only


def light_stem(token: str) -> str:
    """Tiny stemmer: strip common English plural/suffix endings.

    Full Porter stemming is out of scope for BCA; this handles the common
    cases (notes->note, classes->class, running->runn is NOT handled —
    documented limitation, future work: nltk PorterStemmer).
    """
    if len(token) > 4:
        if token.endswith("ies"):
            return token[:-3] + "y"  # stories -> story
        if token.endswith(("sses", "xes", "ches", "shes")):
            return token[:-2]  # classes -> class
        if token.endswith("s") and not token.endswith("ss"):
            return token[:-1]  # notes -> note
    return token


def preprocess(text: str) -> list[str]:
    """Lowercase -> regex-tokenize -> drop stop-words/shorts -> light stem."""
    if not text:
        return []
    tokens = _TOKEN_RE.findall(text.lower())
    return [light_stem(t) for t in tokens if len(t) > 1 and t not in STOPWORDS]


def doc_text(title: str = "", content: str = "") -> str:
    """Title gets double weight by repetition (titles carry topic signal)."""
    return f"{title or ''} {title or ''} {content or ''}".strip()


def vectorize(corpus: list[str]):
    """Fit TF-IDF on corpus with our tokenizer. Returns (matrix, vectorizer).

    TF(t,d) = count(t in d)/|d| ; IDF(t) = log((1+N)/(1+df(t)))+1 (smooth).
    """
    vec = TfidfVectorizer(
        tokenizer=preprocess,
        preprocessor=None,
        lowercase=False,  # preprocess() already lowercases
        token_pattern=None,  # must be None when tokenizer is set
        sublinear_tf=False,
    )
    matrix = vec.fit_transform(corpus)
    return matrix, vec
