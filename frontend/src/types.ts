export type StatusType = "confirmed" | "unclear" | "missing";
export type SourceType = "original" | "reply" | "user";

export interface Span {
  start: number;
  end: number;
}

export interface BriefPoint {
  id: string;
  category: string;
  label: string;
  value: string;
  quote?: string | null;
  source: SourceType;
  status: StatusType;
  proof_verified: boolean;
  reason?: string | null;
  spans: Span[];
  intercepted_reason?: string | null;
  conflict_with?: string | null;
}

export interface DecisionCheckItem {
  category: string;
  title: string;
  settled: boolean;
  status: StatusType;
  risk_rank: number;
}

export interface LadderQuestion {
  id: string;
  category: string;
  priority: number;
  tier: "scope" | "acceptance_and_deadline" | "style";
  question: string;
  why_it_matters: string;
  linked_point_id?: string | null;
}

export interface AnalyzeResponse {
  engine_used: "groq" | "groq_backup" | "rules_only" | "simulated_hallucination";
  original_text: string;
  points: BriefPoint[];
  decisions: DecisionCheckItem[];
  settled_count: number;
  total_decisions: number;
  questions: LadderQuestion[];
  vague_terms_found: string[];
  warnings: string[];
  audit_log?: AuditEvent[];
  brief_hash?: string;
}

export type MergeTag = "new" | "resolved" | "changed" | "conflict" | "unchanged";

export interface MergeDiffItem {
  id: string;
  category: string;
  label: string;
  tag: MergeTag;
  before?: BriefPoint;
  after: BriefPoint;
  decision: "pending" | "accepted" | "rejected";
}

export interface ChangeLogEntry {
  id: string;
  timestamp: string;
  tag: MergeTag;
  label: string;
  summary: string;
  sourceQuote?: string | null;
}

export interface AuditEvent {
  point_id: string;
  label: string;
  action: "VERIFIED" | "INTERCEPTED" | "DOWNGRADED_VAGUE" | "CONFLICT";
  detail: string;
  spans: Span[];
}