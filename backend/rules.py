import re
from typing import Dict, List, Tuple
from schemas import (
    BriefPoint,
    DecisionCategory,
    DecisionCheckItem,
    LadderQuestion,
    Span,
)

VAGUE_TERMS = [
    "modern",
    "simple",
    "clean",
    "quickly",
    "fast",
    "asap",
    "soon",
    "urgent",
    "nice",
    "sleek",
    "user-friendly",
    "professional",
    "pop",
    "cool",
    "like the last one",
    "similar to",
    "basic",
    "cheap",
    "affordable",
    "scalable",
]

# Ordered by rework risk: Scope first -> Acceptance & Deadline -> Style
DECISIONS_SPEC: List[Tuple[DecisionCategory, str, int, str, str, str]] = [
    (
        "goal",
        "Goal",
        1,
        "scope",
        "What is the main goal this project should achieve?",
        "Prevents building features that do not match the business need.",
    ),
    (
        "features",
        "Features",
        2,
        "scope",
        "What exact features or actions must visitors/users be able to do?",
        "Avoids hidden scope creep like unexpected dashboards or exports.",
    ),
    (
        "pages",
        "Pages / Scope",
        3,
        "scope",
        "How many pages or screens are needed, and what are they?",
        "Defines the core size of the build before quoting.",
    ),
    (
        "users",
        "Target Users",
        4,
        "scope",
        "Who will be using this (customers, admins, internal team)?",
        "Determines permissions, UX, and flow complexity.",
    ),
    (
        "definition_of_done",
        "Definition of Done",
        5,
        "acceptance_and_deadline",
        "What counts as 'done' and how many revision rounds are included?",
        "Stops endless post-delivery tweaks.",
    ),
    (
        "deadline",
        "Deadline",
        6,
        "acceptance_and_deadline",
        "What is the exact calendar launch date or milestone deadline?",
        "Replaces vague words like 'quickly' or 'ASAP'.",
    ),
    (
        "content",
        "Content Owner",
        7,
        "acceptance_and_deadline",
        "Who is providing the text copy, images, and logo?",
        "Missing content is a top cause of project delays.",
    ),
    (
        "responsibilities",
        "Responsibilities",
        8,
        "acceptance_and_deadline",
        "Who handles hosting, domain, deployment, and approvals?",
        "Clarifies handoff and sign-off ownership.",
    ),
    (
        "budget",
        "Budget",
        9,
        "acceptance_and_deadline",
        "What is your target budget range for this project?",
        "Aligns proposed solutions with cost expectations.",
    ),
    (
        "design_reference",
        "Design Reference",
        10,
        "style",
        "Can you share 2–3 reference sites or examples of the look you want?",
        "Turns vague style words like 'modern' into concrete direction.",
    ),
]

CATEGORY_KEYWORDS: Dict[DecisionCategory, List[str]] = {
    "deliverable": [
        "website",
        "site",
        "app",
        "landing page",
        "dashboard",
        "portal",
        "store",
        "web app",
    ],
    "goal": ["goal", "to increase", "to sell", "to showcase", "purpose", "so that"],
    "users": ["customers", "visitors", "admin", "students", "users", "clients", "team"],
    "pages": [
        "page",
        "pages",
        "screen",
        "screens",
        "home",
        "about",
        "contact",
        "pricing",
    ],
    "features": [
        "login",
        "auth",
        "payment",
        "payments",
        "checkout",
        "blog",
        "form",
        "cms",
        "export",
        "csv",
        "filter",
        "dashboard",
        "search",
        "booking",
    ],
    "content": ["copy", "text", "images", "photos", "logo", "content", "assets"],
    "design_reference": [
        "modern",
        "minimal",
        "clean",
        "sleek",
        "dark mode",
        "reference",
        "like ",
        "pop",
        "brand",
    ],
    "deadline": [
        "quickly",
        "asap",
        "soon",
        "by ",
        "before ",
        "deadline",
        "next week",
        "next month",
        "launch",
        "conference",
        "friday",
        "monday",
    ],
    "budget": [
        "budget",
        "price",
        "cost",
        "$",
        "₹",
        "usd",
        "inr",
        "cheap",
        "affordable",
    ],
    "responsibilities": [
        "host",
        "hosting",
        "deploy",
        "domain",
        "maintain",
        "manage",
        "approve",
        "provide",
    ],
    "definition_of_done": [
        "revision",
        "revisions",
        "done",
        "sign-off",
        "approval",
        "acceptance",
        "test",
    ],
    "other": [],
}


def find_vague_terms(text: str) -> List[str]:
    lower = text.lower()
    found = []
    for term in VAGUE_TERMS:
        if re.search(rf"\b{re.escape(term)}\b", lower):
            found.append(term)
    return found


def find_all_spans(text: str, phrase: str) -> List[Span]:
    if not phrase:
        return []
    spans: List[Span] = []
    pattern = re.compile(re.escape(phrase), re.IGNORECASE)
    for match in pattern.finditer(text):
        spans.append(Span(start=match.start(), end=match.end()))
    return spans


def run_rules_extraction(text: str) -> List[BriefPoint]:
    points: List[BriefPoint] = []
    lower = text.lower()
    idx = 1

    # Flag deliverable if detected
    for kw in CATEGORY_KEYWORDS["deliverable"]:
        spans = find_all_spans(text, kw)
        if spans:
            points.append(
                BriefPoint(
                    id=f"pt-{idx}",
                    category="deliverable",
                    label="Deliverable",
                    value=kw,
                    quote=text[spans[0].start : spans[0].end],
                    source="original",
                    status="confirmed",
                    proof_verified=True,
                    spans=spans,
                )
            )
            idx += 1
            break

    # Flag vague words as Unclear
    for term in find_vague_terms(text):
        spans = find_all_spans(text, term)
        if not spans:
            continue
        cat: DecisionCategory = (
            "design_reference"
            if term in ("modern", "clean", "sleek", "nice", "pop", "cool")
            else (
                "deadline"
                if term in ("quickly", "fast", "asap", "soon", "urgent")
                else "other"
            )
        )
        points.append(
            BriefPoint(
                id=f"pt-{idx}",
                category=cat,
                label="Vague Term" if cat == "other" else cat.replace("_", " ").title(),
                value=term,
                quote=text[spans[0].start : spans[0].end],
                source="original",
                status="unclear",
                proof_verified=True,
                reason=f"'{term}' is subjective/vague and needs a concrete definition.",
                spans=spans,
            )
        )
        idx += 1

    return points


def build_decision_checklist(
    points: List[BriefPoint],
) -> Tuple[List[DecisionCheckItem], int]:
    checklist: List[DecisionCheckItem] = []
    settled_count = 0

    for cat, title, risk_rank, _tier, _q, _why in DECISIONS_SPEC:
        cat_points = [p for p in points if p.category == cat]
        if any(p.status == "confirmed" for p in cat_points):
            status = "confirmed"
            settled = True
            settled_count += 1
        elif any(p.status == "unclear" for p in cat_points):
            status = "unclear"
            settled = False
        else:
            status = "missing"
            settled = False

        checklist.append(
            DecisionCheckItem(
                category=cat,
                title=title,
                settled=settled,
                status=status,
                risk_rank=risk_rank,
            )
        )

    return checklist, settled_count


def build_question_ladder(
    points: List[BriefPoint], checklist: List[DecisionCheckItem]
) -> List[LadderQuestion]:
    questions: List[LadderQuestion] = []
    priority = 1

    # Add specific follow-ups for unclear points first
    for pt in points:
        if pt.status == "unclear" and pt.quote and pt.proof_verified:
            tier = (
                "style"
                if pt.category == "design_reference"
                else "acceptance_and_deadline" if pt.category == "deadline" else "scope"
            )
            questions.append(
                LadderQuestion(
                    id=f"q-{priority}",
                    category=pt.category,
                    priority=priority,
                    tier=tier,
                    question=f'What specifically do you mean by "{pt.quote}"?',
                    why_it_matters=pt.reason
                    or "Vague terms lead to mismatched expectations.",
                    linked_point_id=pt.id,
                )
            )
            priority += 1

    # Add questions for unsettled 10-decision items ordered by rework risk
    spec_map = {item[0]: item for item in DECISIONS_SPEC}
    for item in sorted(checklist, key=lambda x: x.risk_rank):
        if item.status == "missing":
            cat, _title, _rank, tier, q_text, why = spec_map[item.category]
            questions.append(
                LadderQuestion(
                    id=f"q-{priority}",
                    category=cat,
                    priority=priority,
                    tier=tier,  # type: ignore[arg-type]
                    question=q_text,
                    why_it_matters=why,
                )
            )
            priority += 1

    return questions
