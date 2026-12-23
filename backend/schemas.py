from typing import List, Literal, Optional
from pydantic import BaseModel, Field

StatusType = Literal["confirmed", "unclear", "missing"]
SourceType = Literal["original", "reply", "user"]
DecisionCategory = Literal[
    "goal",
    "users",
    "pages",
    "features",
    "content",
    "design_reference",
    "deadline",
    "budget",
    "responsibilities",
    "definition_of_done",
    "deliverable",
    "other",
]


class Span(BaseModel):
    start: int
    end: int


class AuditEvent(BaseModel):
    point_id: str
    label: str
    action: Literal["VERIFIED", "INTERCEPTED", "DOWNGRADED_VAGUE", "CONFLICT"]
    detail: str
    spans: List[Span] = Field(default_factory=list)


class BriefPoint(BaseModel):
    id: str
    category: DecisionCategory
    label: str
    value: str
    quote: Optional[str] = None
    source: SourceType = "original"
    status: StatusType
    proof_verified: bool = False
    reason: Optional[str] = None
    spans: List[Span] = Field(default_factory=list)
    # --- Slice 6 Telemetry ---
    intercepted_reason: Optional[str] = None
    conflict_with: Optional[str] = None


class DecisionCheckItem(BaseModel):
    category: DecisionCategory
    title: str
    settled: bool
    status: StatusType
    risk_rank: int  # 1 = highest rework risk (scope) -> 10 = lowest


class LadderQuestion(BaseModel):
    id: str
    category: DecisionCategory
    priority: int  # 1 = ask first
    tier: Literal["scope", "acceptance_and_deadline", "style"]
    question: str
    why_it_matters: str
    linked_point_id: Optional[str] = None


class AnalyzeRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=4000)
    mode: Literal["auto", "rules_only", "simulate_hallucination"] = "auto"


class AnalyzeResponse(BaseModel):
    engine_used: Literal["groq", "groq_backup", "rules_only", "simulated_hallucination"]
    original_text: str
    points: List[BriefPoint]
    decisions: List[DecisionCheckItem]
    settled_count: int
    total_decisions: int = 10
    questions: List[LadderQuestion]
    vague_terms_found: List[str]
    warnings: List[str] = Field(default_factory=list)
    # --- Slice 6 Telemetry ---
    audit_log: List[AuditEvent] = Field(default_factory=list)
    brief_hash: str = ""