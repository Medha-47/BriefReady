import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  GitMerge,
  Check,
  X,
  Loader2,
  AlertTriangle,
  History,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import type {
  AnalyzeResponse,
  BriefPoint,
  ChangeLogEntry,
  MergeDiffItem,
  MergeTag,
} from "../types";
import { maskSensitiveText } from "../utils/mask";

const API_URL = `${(import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/+$/, "")}/api/analyze`;

const SAMPLE_REPLY =
  "I need five pages, a payment gateway and an admin dashboard.";

const TAG_STYLES: Record<MergeTag, { label: string; className: string }> = {
  new: {
    label: "NEW",
    className: "bg-[#10B981]/15 text-[#10B981] border-[#10B981]/30",
  },
  resolved: {
    label: "RESOLVED",
    className: "bg-sky-500/15 text-sky-400 border-sky-500/30",
  },
  changed: {
    label: "CHANGED",
    className: "bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/30",
  },
  conflict: {
    label: "CONFLICT",
    className: "bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/30",
  },
  unchanged: {
    label: "UNCHANGED",
    className: "bg-white/5 text-gray-400 border-white/10",
  },
};

function computeMergeDiffs(
  existing: BriefPoint[],
  incoming: BriefPoint[]
): MergeDiffItem[] {
  const diffs: MergeDiffItem[] = [];

  incoming.forEach((inc, idx) => {
    const match = existing.find((e) => e.category === inc.category);
    const taggedIncoming: BriefPoint = {
      ...inc,
      id: `reply-${Date.now()}-${idx}`,
      source: "reply",
    };

    if (!match) {
      diffs.push({
        id: `diff-${idx}-${inc.category}`,
        category: inc.category,
        label: inc.label,
        tag: "new",
        after: taggedIncoming,
        decision: "pending",
      });
      return;
    }

    const sameValue =
      match.value.trim().toLowerCase() === inc.value.trim().toLowerCase();

    if (sameValue && match.status === inc.status) {
      diffs.push({
        id: `diff-${idx}-${inc.category}`,
        category: inc.category,
        label: inc.label,
        tag: "unchanged",
        before: match,
        after: taggedIncoming,
        decision: "accepted",
      });
      return;
    }

    if (match.status === "confirmed" && inc.status === "confirmed" && !sameValue) {
      diffs.push({
        id: `diff-${idx}-${inc.category}`,
        category: inc.category,
        label: inc.label,
        tag: "conflict",
        before: match,
        after: taggedIncoming,
        decision: "pending",
      });
      return;
    }

    if (match.status !== "confirmed" && inc.status === "confirmed") {
      diffs.push({
        id: `diff-${idx}-${inc.category}`,
        category: inc.category,
        label: inc.label,
        tag: "resolved",
        before: match,
        after: taggedIncoming,
        decision: "pending",
      });
      return;
    }

    diffs.push({
      id: `diff-${idx}-${inc.category}`,
      category: inc.category,
      label: inc.label,
      tag: "changed",
      before: match,
      after: taggedIncoming,
      decision: "pending",
    });
  });

  return diffs;
}

interface ReplyMergePanelProps {
  existingPoints: BriefPoint[];
  rulesOnly: boolean;
  changeLog: ChangeLogEntry[];
  onAcceptChange: (diff: MergeDiffItem) => void;
}

export function ReplyMergePanel({
  existingPoints,
  rulesOnly,
  changeLog,
  onAcceptChange,
}: ReplyMergePanelProps) {
  const [replyText, setReplyText] = useState(SAMPLE_REPLY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [diffs, setDiffs] = useState<MergeDiffItem[]>([]);

  async function handleCompare() {
    if (!replyText.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const masked = maskSensitiveText(replyText).maskedText;
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: masked,
          mode: rulesOnly ? "rules_only" : "auto",
        }),
      });
      if (!res.ok) throw new Error(`API returned ${res.status}`);
      const data: AnalyzeResponse = await res.json();
      setDiffs(computeMergeDiffs(existingPoints, data.points));
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message} — Make sure FastAPI is running on port 8000.`
          : "Could not analyze reply."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleDecision(id: string, decision: "accepted" | "rejected") {
    const target = diffs.find((d) => d.id === id);
    if (!target || target.decision !== "pending") return;

    setDiffs((prev) =>
      prev.map((d) => (d.id === id ? { ...d, decision } : d))
    );

    if (decision === "accepted") {
      onAcceptChange(target);
    }
  }

  const actionableDiffs = diffs.filter((d) => d.tag !== "unchanged");

  return (
    <div className="space-y-5">
      {/* Input Box */}
      <div className="rounded-2xl border border-white/10 bg-[#111722]/90 p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
            <GitMerge className="h-4 w-4 text-[#10B981]" />
            Reply Merge
          </h2>
          <span className="text-[11px] text-gray-400">
            Nothing changes until you click Accept
          </span>
        </div>

        <textarea
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
          rows={3}
          maxLength={4000}
          placeholder="Paste the client's follow-up reply here..."
          className="w-full resize-none rounded-xl border border-white/10 bg-[#0B0F17] p-3.5 text-sm leading-relaxed text-gray-100 placeholder-gray-500 outline-none transition focus:border-[#10B981]/50"
        />

        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs text-gray-400">
            Sensitive details are masked in browser before comparison.
          </span>
          <button
            type="button"
            onClick={handleCompare}
            disabled={loading || !replyText.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#0B0F17] transition hover:bg-[#34D399] disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Comparing...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Compare Reply
              </>
            )}
          </button>
        </div>

        {error && (
          <p className="mt-3 rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#EF4444]">
            {error}
          </p>
        )}
      </div>

      {/* Diff Cards */}
      <AnimatePresence>
        {diffs.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="rounded-2xl border border-white/10 bg-[#111722]/90 p-5"
          >
            <h3 className="mb-3 text-sm font-semibold text-white">
              Detected Changes ({actionableDiffs.length} to review)
            </h3>

            <div className="space-y-3">
              {diffs.map((diff) => {
                const tagStyle = TAG_STYLES[diff.tag];
                const isConflict = diff.tag === "conflict";

                return (
                  <motion.div
                    layout
                    key={diff.id}
                    className={`rounded-xl border p-4 ${
                      isConflict
                        ? "border-[#EF4444]/40 bg-[#EF4444]/[0.05]"
                        : "border-white/10 bg-[#0B0F17]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide ${tagStyle.className}`}
                        >
                          {tagStyle.label}
                        </span>
                        <span className="text-sm font-medium text-white">
                          {diff.label}
                        </span>
                        {isConflict && (
                          <AlertTriangle className="h-3.5 w-3.5 text-[#EF4444]" />
                        )}
                      </div>

                      {diff.decision === "pending" ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDecision(diff.id, "rejected")}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-gray-300 transition hover:bg-white/10"
                          >
                            <X className="h-3 w-3" /> Reject
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDecision(diff.id, "accepted")}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#10B981] px-2.5 py-1 text-xs font-semibold text-[#0B0F17] transition hover:bg-[#34D399]"
                          >
                            <Check className="h-3 w-3" /> Accept
                          </button>
                        </div>
                      ) : (
                        <span
                          className={`text-xs font-medium ${
                            diff.decision === "accepted"
                              ? "text-[#10B981]"
                              : "text-gray-500"
                          }`}
                        >
                          {diff.decision === "accepted"
                            ? "Accepted into brief"
                            : "Rejected"}
                        </span>
                      )}
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-11 sm:items-center">
                      <div className="rounded-lg border border-white/5 bg-[#111722]/90 p-2.5 text-xs text-gray-300 sm:col-span-5">
                        <p className="mb-0.5 text-[10px] uppercase tracking-wider text-gray-500">
                          Before
                        </p>
                        {diff.before ? (
                          <p>{diff.before.value}</p>
                        ) : (
                          <p className="italic text-gray-500">Not listed</p>
                        )}
                      </div>

                      <div className="flex justify-center sm:col-span-1">
                        <ArrowRight className="h-4 w-4 text-gray-500" />
                      </div>

                      <div className="rounded-lg border border-[#10B981]/20 bg-[#10B981]/[0.04] p-2.5 text-xs text-gray-100 sm:col-span-5">
                        <p className="mb-0.5 text-[10px] uppercase tracking-wider text-[#10B981]">
                          From Reply
                        </p>
                        <p>{diff.after.value}</p>
                        {diff.after.quote && (
                          <p className="mt-1 italic text-gray-400">
                            &ldquo;{diff.after.quote}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Change Log */}
      {changeLog.length > 0 && (
        <div className="rounded-2xl border border-white/10 bg-[#111722]/90 p-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
            <History className="h-4 w-4 text-[#10B981]" />
            Change Log ({changeLog.length})
          </h3>
          <ul className="space-y-2">
            {changeLog.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/5 bg-[#0B0F17] px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase ${TAG_STYLES[entry.tag].className}`}
                  >
                    {entry.tag}
                  </span>
                  <span className="text-gray-200">{entry.summary}</span>
                </div>
                <span className="text-[11px] text-gray-500">
                  {entry.timestamp}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}