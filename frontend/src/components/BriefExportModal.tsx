import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCheck,
  Copy,
  Download,
  Hash,
  ShieldCheck,
  X,
} from "lucide-react";
import type { AnalyzeResponse } from "../types";

interface BriefExportModalProps {
  open: boolean;
  onClose: () => void;
  result: AnalyzeResponse;
  settledCount: number;
}

export function BriefExportModal({
  open,
  onClose,
  result,
  settledCount,
}: BriefExportModalProps) {
  const [copied, setCopied] = useState(false);

  const confirmed = result.points.filter((p) => p.status === "confirmed");
  const unclear = result.points.filter((p) => p.status === "unclear");
  const missing = result.decisions.filter(
    (d) =>
      !confirmed.some((c) => c.category === d.category) &&
      !unclear.some((u) => u.category === d.category)
  );

  const markdown = [
    "# BriefReady Sign-Off Specification",
    "",
    `- **Decisions Settled:** ${settledCount} / ${result.total_decisions}`,
    result.brief_hash ? `- **SHA-256 Proof Hash:** \`${result.brief_hash}\`` : "",
    `- **Engine:** ${result.engine_used}`,
    `- **Generated:** ${new Date().toLocaleString()}`,
    "",
    "## Confirmed Scope (Proof-Locked)",
    ...(confirmed.length
      ? confirmed.map(
          (p) =>
            `- **${p.label}:** ${p.value} ${
              p.source === "user"
                ? "_(Manually verified)_"
                : p.quote
                ? `— "${p.quote}"`
                : ""
            }`
        )
      : ["- None confirmed yet."]),
    "",
    "## Unclear (Needs Clarification)",
    ...(unclear.length
      ? unclear.map(
          (p) =>
            `- **${p.label}:** ${p.value} ${p.quote ? `— "${p.quote}"` : ""}`
        )
      : ["- None."]),
    "",
    "## Missing Decisions",
    ...(missing.length
      ? missing.map((d) => `- ${d.title}: To be confirmed`)
      : ["- All 10 decisions covered."]),
  ]
    .filter((line) => line !== undefined)
    .join("\n");

  async function handleCopy() {
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleDownload() {
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `briefready-${result.brief_hash || "signoff"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl border border-white/15 bg-[#111827] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <h2 className="flex items-center gap-2 text-base font-semibold text-white">
                  <ShieldCheck className="h-5 w-5 text-[#10B981]" />
                  Verified Brief Sign-Off
                </h2>
                <p className="mt-1 text-xs text-gray-400">
                  {settledCount} / {result.total_decisions} decisions settled ·{" "}
                  {confirmed.length} confirmed · {unclear.length} unclear ·{" "}
                  {missing.length} missing
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-gray-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {result.brief_hash && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-2 font-mono text-xs text-[#A7F3D0]">
                <Hash className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                <span className="truncate">
                  Proof Lock Hash: <strong>{result.brief_hash}</strong>
                </span>
              </div>
            )}

            <pre className="mt-4 max-h-72 overflow-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-[#0B0F17] p-4 font-mono text-[11px] leading-relaxed text-gray-300">
              {markdown}
            </pre>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-gray-100 transition hover:bg-white/10"
              >
                {copied ? (
                  <>
                    <CheckCheck className="h-3.5 w-3.5 text-[#10B981]" />
                    Copied Markdown
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Markdown
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#0B0F17] transition hover:bg-[#34D399]"
              >
                <Download className="h-3.5 w-3.5" />
                Download .md
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}