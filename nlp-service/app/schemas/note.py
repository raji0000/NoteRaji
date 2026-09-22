"""Pydantic schemas for the NLP API (one place for all request shapes)."""
from pydantic import BaseModel, Field


class Doc(BaseModel):
    id: int | str
    title: str = ""
    text: str = ""  # note content (title passed separately for weighting)


class SearchRequest(BaseModel):
    query: str
    documents: list[Doc] = Field(default_factory=list)
    top_k: int = Field(default=10, ge=1, le=50)


class SimilarityRequest(BaseModel):
    target: Doc
    candidates: list[Doc] = Field(default_factory=list)
    top_k: int = Field(default=5, ge=1, le=50)
    min_score: float = Field(default=0.0, ge=0.0, le=1.0)


class DuplicateCheckRequest(BaseModel):
    title: str = ""
    content: str = ""
    existing: list[Doc] = Field(default_factory=list)
    threshold: float = Field(default=0.75, ge=0.0, le=1.0)
    exclude_id: int | str | None = None  # skip self on note update


class KeywordsRequest(BaseModel):
    title: str = ""
    content: str = ""
    top_n: int = Field(default=8, ge=1, le=20)


class AnalyzeRequest(BaseModel):
    title: str = ""
    content: str = ""
