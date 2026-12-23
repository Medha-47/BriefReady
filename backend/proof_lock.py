import re
from typing import List, Tuple
from rules import VAGUE_TERMS, find_all_spans
from schemas import AuditEvent, BriefPoint


def _normalize(text: str) -> str:
    text = text.lower()
    text = text.replace("“", '"').replace("”", '"').replace("‘", "'").replace("’", "'")
    text = re.sub(r"\s+", " ", text).strip()
    return text


def apply_proof_lock(
    original_text: str, points: List[BriefPoint]
) -> Tuple[List[BriefPoint], List[str], List[AuditEvent]]:
    """
    Verifies every point's quote exists verbatim in original_text.
    Emits structured AuditEvents for live telemetry in the Workspace UI.
    """
    norm_original = _normalize(original_text)
    warnings: List[str] = []
    audit_log: List[AuditEvent] = []
    verified_points: List[BriefPoint] = []

    for pt in points:
        if pt.status == "missing":
            pt.proof_verified = False
            pt.spans = []
            verified_points.append(pt)
            continue

        raw_quote = (pt.quote or "").strip().strip('"').strip("'")
        if not raw_quote:
            if pt.status == "confirmed":
                pt.status = "unclear"
                msg = "INTERCEPTED: Downgraded CONFIRMED → UNCLEAR (no supporting quote provided)."
                pt.reason = msg
                pt.intercepted_reason = msg
                warnings.append(f"'{pt.label}' downgraded (missing quote).")
                audit_log.append(
                    AuditEvent(
                        point_id=pt.id, label=pt.label, action="INTERCEPTED", detail=msg
                    )
                )
            pt.proof_verified = False
            pt.spans = []
            verified_points.append(pt)
            continue

        norm_quote = _normalize(raw_quote)
        exists = norm_quote in norm_original

        if not exists:
            pt.status = "unclear"
            pt.proof_verified = False
            pt.spans = []
            msg = f'INTERCEPTED: Quote "{raw_quote}" not found verbatim in client message.'
            pt.reason = msg
            pt.intercepted_reason = msg
            warnings.append(f"'{pt.label}' downgraded (quote not found).")
            audit_log.append(
                AuditEvent(
                    point_id=pt.id, label=pt.label, action="INTERCEPTED", detail=msg
                )
            )
        else:
            pt.proof_verified = True
            pt.spans = find_all_spans(original_text, raw_quote)
            if any(re.search(rf"\b{re.escape(v)}\b", norm_quote) for v in VAGUE_TERMS):
                pt.status = "unclear"
                msg = f'Vague wording detected in "{raw_quote}"; flagged for clarification.'
                if not pt.reason:
                    pt.reason = msg
                pt.intercepted_reason = msg
                audit_log.append(
                    AuditEvent(
                        point_id=pt.id,
                        label=pt.label,
                        action="DOWNGRADED_VAGUE",
                        detail=msg,
                        spans=pt.spans,
                    )
                )
            else:
                span_str = (
                    f"[{pt.spans[0].start}..{pt.spans[0].end}]" if pt.spans else "[]"
                )
                audit_log.append(
                    AuditEvent(
                        point_id=pt.id,
                        label=pt.label,
                        action="VERIFIED",
                        detail=f'Exact match "{raw_quote}" at chars {span_str}.',
                        spans=pt.spans,
                    )
                )

        verified_points.append(pt)

    return verified_points, warnings, audit_log
