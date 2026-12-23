import { useEffect, useMemo, useState } from "react";
import { MotionConfig, motion } from "framer-motion";
import {
  ShieldCheck,
  AlertTriangle,
  HelpCircle,
  Lock,
  ArrowLeft,
  Eye,
  EyeOff,
  Cpu,
  Loader2,
  FileText,
  Pencil,
  Check,
  X,
  Copy,
  CheckCheck,
  Crosshair,
  Terminal,
  ChevronDown,
  ChevronUp,
  Hash,
} from "lucide-react";
import type {
  AnalyzeResponse,
  BriefPoint,
  ChangeLogEntry,
  MergeDiffItem,
  StatusType,
} from "./types";
import { maskSensitiveText } from "./utils/mask";
import { ReplyMergePanel } from "./components/ReplyMergePanel";
import { LandingPage } from "./components/LandingPage";
import { QuestionExporter } from "./components/QuestionExporter";
import { BriefExportModal } from "./components/BriefExportModal";
import { Background } from "./components/Background";
import { Cursor } from "./components/Cursor";
import { Logo } from "./components/Logo";
import { DEMO_PRESETS, type DemoPreset } from "./data/demoPresets";

const API_URL = `${(import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/+$/, "")}/api/analyze`;

const SAMPLE_MESSAGE =
  "Hi, we need a modern website built quickly before the annual conference. Contact me at client@acme.com or +91 98765 43210.";

const STATUS_STYLES: Record<
  StatusType,
  { badge: string; label: string; icon: typeof ShieldCheck; highlight: string }
> = {
  confirmed: {
    badge: "bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30",
    label: "CONFIRMED",
    icon: ShieldCheck,
    highlight: "bg-[#10B981]/25 text-[#ECFDF5] ring-1 ring-[#10B981]/60",
  },
  unclear: {
    badge: "bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30",
    label: "UNCLEAR",
    icon: AlertTriangle,
    highlight: "bg-[#F59E0B]/25 text-[#FFFBEB] ring-1 ring-[#F59E0B]/60",
  },
  missing: {
    badge: "bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/30",
    label: "MISSING",
    icon: HelpCircle,
    highlight: "bg-[#EF4444]/25 text-[#FEF2F2] ring-1 ring-[#EF4444]/60",
  },
};

function renderHighlightedText(
  text: string,
  activePoint: BriefPoint | null,
  vagueTerms: string[]
) {
  const words = vagueTerms.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).filter(Boolean);
  const pattern = words.length ? new RegExp(`\\b(${words.join("|")})\\b`, "gi") : null;
  const plain = (part: string, key: string) =>
    (pattern ? part.split(pattern) : [part]).map((bit, i) =>
      pattern && i % 2 === 1 ? (
        <span key={`${key}-${i}`} title="Vague word" className="underline decoration-[#F59E0B] decoration-dashed decoration-2 underline-offset-4">
          {bit}
          <AlertTriangle className="ml-0.5 inline h-3 w-3 text-[#F59E0B]" />
        </span>
      ) : (
        <span key={`${key}-${i}`}>{bit}</span>
      )
    );

  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  [...(activePoint?.spans ?? [])]
    .filter((s) => s.start >= 0 && s.end > s.start && s.end <= text.length)
    .sort((a, b) => a.start - b.start)
    .forEach((span, idx) => {
      if (!activePoint || span.start < cursor) return;
      nodes.push(...plain(text.slice(cursor, span.start), `t${idx}`));
      nodes.push(
        <span key={`h${idx}`}>
          <mark className={`rounded-md px-1.5 py-0.5 font-bold ${STATUS_STYLES[activePoint.status].highlight}`}>
            {text.slice(span.start, span.end)}
          </mark>
          <span className="mx-1.5 inline-block rounded border border-[#10B981]/40 bg-[#10B981]/10 px-1.5 align-middle text-[10px] leading-4 text-[#6EE7B7]">
            Span: [{span.start}..{span.end}] | {activePoint.label}
          </span>
        </span>
      );
      cursor = span.end;
    });
  nodes.push(...plain(text.slice(cursor), "end"));
  return nodes;
}

const PAGES = {
  "proof-lock": "Proof Lock",
  "question-ladder": "Question Ladder",
  "reply-merge": "Reply Merge",
} as const;
type Page = keyof typeof PAGES;

function readPage(): Page | "home" {
  const id = window.location.hash.slice(1);
  return id in PAGES ? (id as Page) : "home";
}

export default function App() {
  // Each page has its own address, so the browser's Back button works too.
  const [view, setView] = useState(readPage);
  const [depth, setDepth] = useState(0);
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    const onHash = () => {
      setView(readPage());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  function go(page: Page | "home") {
    setDepth((d) => d + 1);
    window.location.hash = page === "home" ? "" : page;
  }

  function goBack() {
    if (depth > 0) {
      setDepth((d) => d - 1);
      window.history.back();
    } else {
      window.location.hash = "";
    }
  }

  const [input, setInput] = useState(SAMPLE_MESSAGE);
  const [rulesOnly, setRulesOnly] = useState(true);
  const [showMaskedPreview, setShowMaskedPreview] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);

  // Slice 3 state: Proof Lens, Inline Edit, Copy feedback
  const [activePointId, setActivePointId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [editStatus, setEditStatus] = useState<StatusType>("confirmed");
  const [copiedType, setCopiedType] = useState<"brief" | "questions" | null>(
    null
  );

  // Slice 4 state: Reply Merge
  const [changeLog, setChangeLog] = useState<ChangeLogEntry[]>([]);

  // Slice 7 state: Audit Log drawer
  const [showAuditLog, setShowAuditLog] = useState(true);

  // Slice 8 state: Sign-Off Export Modal
  const [showExportModal, setShowExportModal] = useState(false);

  const maskInfo = useMemo(() => maskSensitiveText(input), [input]);

  const activePoint = useMemo(() => {
    if (!result || !activePointId) return null;
    return result.points.find((p) => p.id === activePointId) ?? null;
  }, [result, activePointId]);

  // Recompute settled count dynamically when user edits or merges points
  const settledCount = useMemo(() => {
    if (!result) return 0;
    const confirmedCategories = new Set(
      result.points
        .filter((p) => p.status === "confirmed")
        .map((p) => p.category)
    );
    return result.decisions.filter(
      (d) => d.settled || confirmedCategories.has(d.category)
    ).length;
  }, [result]);

  async function handleAnalyze(
    textOverride?: string,
    modeOverride?: "rules_only" | "auto" | "simulate_hallucination"
  ) {
    const rawText = textOverride ?? input;
    const modeToUse = modeOverride ?? (rulesOnly ? "rules_only" : "auto");
    if (!rawText.trim()) return;

    setLoading(true);
    setError(null);
    setActivePointId(null);
    setEditingId(null);

    try {
      const maskedToSend = maskSensitiveText(rawText).maskedText;
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: maskedToSend,
          mode: modeToUse,
        }),
      });

      if (!res.ok) {
        throw new Error(`API returned ${res.status}`);
      }

      const data: AnalyzeResponse = await res.json();
      setResult(data);
      setRunId((n) => n + 1);
      const firstWithSpan = data.points.find(
        (p) => p.spans && p.spans.length > 0
      );
      if (firstWithSpan) {
        setActivePointId(firstWithSpan.id);
        setShowMaskedPreview(true);
      }
      if (data.engine_used === "simulated_hallucination") {
        setShowAuditLog(true);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message} — Make sure FastAPI is running on port 8000.`
          : "Could not reach BriefReady API."
      );
    } finally {
      setLoading(false);
    }
  }

  function applyPreset(preset: DemoPreset) {
    setInput(preset.text);
    if (preset.mode === "rules_only") setRulesOnly(true);
    setShowMaskedPreview(false);
    handleAnalyze(preset.text, preset.mode);
  }

  function startEdit(pt: BriefPoint) {
    setEditingId(pt.id);
    setEditValue(pt.value);
    setEditStatus(pt.status);
  }

  function saveEdit(ptId: string) {
    if (!result) return;
    const updatedPoints = result.points.map((p) =>
      p.id === ptId
        ? {
            ...p,
            value: editValue.trim() || p.value,
            status: editStatus,
            source: "user" as const,
            reason:
              editStatus === "confirmed"
                ? undefined
                : p.reason || "Updated manually during review.",
          }
        : p
    );
    setResult({ ...result, points: updatedPoints });
    setEditingId(null);
  }

  function handleAcceptChange(diff: MergeDiffItem) {
    if (!result) return;
    const existsIdx = result.points.findIndex(
      (p) => p.category === diff.category
    );

    const updatedPoints =
      existsIdx >= 0
        ? result.points.map((p, i) => (i === existsIdx ? diff.after : p))
        : [...result.points, diff.after];

    setResult({ ...result, points: updatedPoints });

    const entry: ChangeLogEntry = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      tag: diff.tag,
      label: diff.label,
      summary: `${diff.label}: ${diff.after.value}`,
      sourceQuote: diff.after.quote,
    };
    setChangeLog((prev) => [entry, ...prev]);
  }

  async function copyToClipboard(type: "brief" | "questions") {
    if (!result) return;
    let text = "";

    if (type === "brief") {
      const confirmed = result.points.filter((p) => p.status === "confirmed");
      const unclear = result.points.filter((p) => p.status === "unclear");
      const missing = result.decisions.filter(
        (d) =>
          !confirmed.some((c) => c.category === d.category) &&
          !unclear.some((u) => u.category === d.category)
      );

      text = [
        "# Draft Project Brief (BriefReady)",
        `Decisions settled: ${settledCount} / ${result.total_decisions}`,
        result.brief_hash ? `Verification Hash: ${result.brief_hash}` : "",
        "",
        "## Confirmed",
        ...(confirmed.length
          ? confirmed.map(
              (p) =>
                `- **${p.label}:** ${p.value} ${
                  p.source === "user"
                    ? "(Edited by you)"
                    : p.quote
                    ? `— "${p.quote}"`
                    : ""
                }`
            )
          : ["- None yet."]),
        "",
        "## Unclear (Needs Clarification)",
        ...(unclear.length
          ? unclear.map(
              (p) =>
                `- **${p.label}:** ${p.value} ${
                  p.quote ? `— "${p.quote}"` : ""
                }`
            )
          : ["- None."]),
        "",
        "## Missing (To be confirmed)",
        ...(missing.length
          ? missing.map((d) => `- ${d.title}: To be confirmed`)
          : ["- All 10 decisions covered."]),
      ].join("\n");
    } else {
      text = [
        "Hi! Thanks for sharing the details. Before I start, could you clarify a few quick things so we're fully aligned?",
        "",
        ...result.questions.map((q) => `${q.priority}. ${q.question}`),
        "",
        "Once we confirm these, I'll lock the scope and share the timeline!",
      ].join("\n");
    }

    await navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 1800);
  }

  const readinessPct = result
    ? Math.round((settledCount / result.total_decisions) * 100)
    : 0;

  return (
    <MotionConfig reducedMotion="user">
      <Background />
      <Cursor />
      <div className="relative z-10">
        {view === "home" ? (
          <LandingPage onLaunchWorkspace={() => go("proof-lock")} onNavigate={go} />
        ) : (
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className={view === "reply-merge" ? "text-gray-100" : "min-h-screen text-gray-100"}
          >
            <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0B0F17]/85 backdrop-blur-md">
              <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-3">
                <div className="flex items-center gap-4">
                  <button type="button" onClick={goBack} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-sm font-medium hover:bg-white/10">
                    <ArrowLeft className="h-4 w-4" /> Back
                  </button>
                  <button type="button" onClick={() => go("home")} className="cursor-pointer" aria-label="BriefReady home">
                    <Logo />
                  </button>
                </div>
                <nav aria-label="Features" className="flex gap-1">
                  {(Object.keys(PAGES) as Page[]).map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => go(id)}
                      aria-current={view === id ? "page" : undefined}
                      className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-semibold ${view === id ? "bg-[#10B981]/15 text-[#34D399]" : "text-gray-400 hover:text-white"}`}
                    >
                      {PAGES[id]}
                      {id === "reply-merge" && changeLog.length > 0 && ` (${changeLog.length})`}
                    </button>
                  ))}
                </nav>
                {result && (
                  <div className="flex items-center gap-3">
                    {result.brief_hash && (
                      <span className="hidden items-center gap-1 rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono text-[11px] text-gray-300 md:inline-flex">
                        <Hash className="h-3 w-3 text-[#10B981]" />
                        {result.brief_hash}
                      </span>
                    )}
                    <span className="hidden rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-gray-300 sm:inline-flex">
                      Engine:{" "}
                      <span className="ml-1 text-white">
                        {result.engine_used === "rules_only"
                          ? "Rules-Only"
                          : result.engine_used === "simulated_hallucination"
                          ? "Stress Test"
                          : result.engine_used}
                      </span>
                    </span>
                    <div className="rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-1 text-xs font-semibold text-[#10B981]">
                      Decisions settled: {settledCount} /{" "}
                      {result.total_decisions}
                    </div>
                  </div>
                )}
              </div>
            </header>

            <div className="mx-auto max-w-7xl px-6 pt-8">
              <h1 className="text-3xl font-bold text-white">{PAGES[view]}</h1>
              <p className="mt-1 text-sm text-gray-400">
                {view === "proof-lock"
                  ? "Check every point against the client’s exact words."
                  : view === "question-ladder"
                  ? "Ask the questions that prevent the most rework first."
                  : "Fold the client’s reply into your brief."}
              </p>
            </div>

            {/* Two-Panel Workspace */}
            <main className={`mx-auto max-w-7xl gap-6 px-6 py-8 ${view === "proof-lock" ? "grid grid-cols-1 lg:grid-cols-12" : "hidden"}`}>
              {/* LEFT PANEL: Original Request + Proof Lens Highlight View */}
              <section className="lg:col-span-5">
                <div className="br-glass sticky top-24 rounded-2xl p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                      <FileText className="h-4 w-4 text-[#10B981]" />
                      {activePoint ? "Proof Lens Active" : "Client Request"}
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        if (showMaskedPreview) setActivePointId(null);
                        setShowMaskedPreview((v) => !v);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-gray-300 transition hover:bg-white/10"
                    >
                      {showMaskedPreview ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" /> Edit raw
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" /> Preview masked
                        </>
                      )}
                    </button>
                  </div>

                  {/* Demo presets */}
                  <div className="mb-3 flex flex-wrap gap-2">
                    {DEMO_PRESETS.map((preset) => {
                      const tone =
                        preset.mode === "simulate_hallucination"
                          ? "border-[#EF4444]/60 bg-[#EF4444]/15 text-[#FCA5A5]"
                          : preset.id === "scope-creep"
                          ? "border-[#F59E0B]/60 bg-[#F59E0B]/15 text-[#FBBF24]"
                          : "border-white/20 bg-white/5 text-gray-200";
                      const selected = input === preset.text;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => applyPreset(preset)}
                          title={preset.description}
                          aria-pressed={selected}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition hover:brightness-125 ${tone} ${selected ? "shadow-[0_0_14px_rgba(16,185,129,.45)]" : ""}`}
                        >
                          {preset.mode === "simulate_hallucination" ? "⚡ " : ""}
                          {preset.label}
                          {selected && <Check className="h-3.5 w-3.5 rounded-full bg-[#10B981] p-0.5 text-[#06090F]" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded-2xl bg-gradient-to-br from-[#10B981]/70 via-[#10B981]/15 to-[#10B981]/60 p-px shadow-[0_0_28px_rgba(16,185,129,.25)]">
                    {showMaskedPreview ? (
                      <div className="min-h-[220px] whitespace-pre-wrap rounded-2xl bg-[#0C1519] p-4 text-[15px] leading-8 text-gray-100">
                        {result && activePoint
                          ? renderHighlightedText(result.original_text, activePoint, result.vague_terms_found)
                          : result && result.original_text === maskInfo.maskedText
                          ? renderHighlightedText(result.original_text, null, result.vague_terms_found)
                          : maskInfo.maskedText || "Nothing to preview yet."}
                      </div>
                    ) : (
                      <textarea
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        maxLength={4000}
                        rows={8}
                        placeholder="Paste the client's email or WhatsApp message here..."
                        className="block min-h-[220px] w-full resize-none rounded-2xl bg-[#0C1519] p-4 text-[15px] leading-8 text-gray-100 placeholder-gray-500 outline-none"
                      />
                    )}
                  </div>

                  {activePoint && (
                    <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs text-gray-300">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <Crosshair className="h-4 w-4 text-[#10B981]" />
                        Highlighting:
                        <strong className="text-white">
                          {activePoint.label}
                          {activePoint.quote ? ` • [${activePoint.quote}]` : ""}
                        </strong>
                        {activePoint.proof_verified && (
                          <span className="rounded-md border border-[#10B981]/40 bg-[#10B981]/10 px-1.5 py-0.5 text-[10px] text-[#34D399]">Verified Match</span>
                        )}
                      </span>
                      <button type="button" onClick={() => setActivePointId(null)} className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-white/15 px-2 py-1 hover:bg-white/10">
                        <X className="h-3 w-3" /> Clear
                      </button>
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-start justify-between gap-2 text-xs text-gray-400">
                    <span className={`inline-flex items-center gap-1.5 ${maskInfo.total > 0 ? "text-[#34D399]" : ""}`}>
                      <Lock className="h-3.5 w-3.5" />
                      {maskInfo.total > 0
                        ? `Masked ${maskInfo.total} sensitive item${maskInfo.total > 1 ? "s" : ""} in browser`
                        : "No emails, phones, or cards detected."}
                    </span>
                    <div className="flex flex-col items-end gap-1 text-[10px]">
                      <span className="flex items-center gap-2">
                        <span className="h-1 w-16 overflow-hidden rounded-full bg-white/10">
                          <span className="block h-full bg-[#10B981]" style={{ width: `${input.length / 40}%` }} />
                        </span>
                        {input.length} / 4000 CHARACTERS
                      </span>
                      {result?.brief_hash && <span className="font-mono">HASH: {result.brief_hash}</span>}
                    </div>
                  </div>

                  <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={!rulesOnly}
                      onClick={() => setRulesOnly((v) => !v)}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-medium text-gray-100"
                    >
                      <Cpu className="h-4 w-4 text-[#10B981]" />
                      {rulesOnly ? "Rules-Only Mode (No AI)" : "AI + Proof Lock Engine"}
                      <span className={`flex h-5 w-9 rounded-full p-0.5 transition ${rulesOnly ? "justify-start bg-white/20" : "justify-end bg-[#10B981]"}`}>
                        <span className="h-4 w-4 rounded-full bg-white" />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAnalyze()}
                      disabled={loading || !input.trim()}
                      className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#6EE7B7] bg-gradient-to-r from-[#059669] to-[#10B981] px-5 py-3 text-sm font-bold uppercase text-white shadow-[0_0_24px_rgba(16,185,129,.55)] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                      {loading ? "Analyzing..." : "Analyze Brief →"}
                    </button>
                  </div>

                  {error && (
                    <p className="mt-3 rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#EF4444]">
                      {error}
                    </p>
                  )}
                </div>
              </section>

              {/* RIGHT PANEL: Tabs for Draft Brief / Question Ladder & Reply Merge */}
              <section className="space-y-6 lg:col-span-7">
                  {!result ? (
                    <motion.div
                      key="empty"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#111722]/90 p-8 text-center"
                    >
                      <Lock className="mb-3 h-8 w-8 text-gray-500" />
                      <p className="text-sm font-medium text-gray-300">
                        Paste a request and click{" "}
                        <span className="text-[#10B981]">Analyze Brief</span>
                      </p>
                      <p className="mt-1 max-w-sm text-xs text-gray-500">
                        Every Confirmed point must carry a verified verbatim
                        quote from the client&apos;s own message.
                      </p>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="results"
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.35,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="space-y-6"
                    >
                          {/* Animated 10-Decision Readiness Meter */}
                          <div className="rounded-2xl border border-white/10 bg-[#111722]/90 p-5">
                            <div className="mb-2 flex items-center justify-between">
                              <h2 className="text-sm font-semibold text-white">
                                Readiness Meter
                              </h2>
                              <span className="text-xs font-semibold text-[#10B981]">
                                {settledCount} of {result.total_decisions}{" "}
                                decisions settled
                              </span>
                            </div>
                            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${readinessPct}%` }}
                                transition={{
                                  type: "spring",
                                  stiffness: 140,
                                  damping: 20,
                                }}
                                className="h-full rounded-full bg-[#10B981]"
                              />
                            </div>
                            <div className="mt-4 flex flex-wrap gap-2">
                              {result.decisions.map((d) => {
                                const isSettled =
                                  d.settled ||
                                  result.points.some(
                                    (p) =>
                                      p.category === d.category &&
                                      p.status === "confirmed"
                                  );
                                return (
                                  <span
                                    key={d.category}
                                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                                      isSettled
                                        ? "border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]"
                                        : d.status === "unclear"
                                        ? "border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#F59E0B]"
                                        : "border-white/10 bg-white/5 text-gray-400"
                                    }`}
                                  >
                                    {isSettled ? "✓ " : ""}
                                    {d.title}
                                  </span>
                                );
                              })}
                            </div>
                          </div>

                          {/* Slice 7: Collapsible Proof Lock Engine Audit Log */}
                          {result.audit_log && result.audit_log.length > 0 && (
                            <div className="rounded-2xl border border-white/10 bg-[#111722]/90 p-4">
                              <button
                                type="button"
                                onClick={() => setShowAuditLog((v) => !v)}
                                className="flex w-full items-center justify-between text-left"
                              >
                                <span className="flex items-center gap-2 text-xs font-semibold text-white">
                                  <Terminal className="h-4 w-4 text-[#10B981]" />
                                  Proof Lock Engine Audit Log (
                                  {result.audit_log.length} events)
                                </span>
                                <span className="inline-flex items-center gap-2 text-[11px] text-gray-400">
                                  {result.audit_log.some(
                                    (e) => e.action === "INTERCEPTED"
                                  ) && (
                                    <span className="rounded-full border border-[#EF4444]/40 bg-[#EF4444]/15 px-2 py-0.5 text-[10px] font-semibold text-[#FCA5A5]">
                                      {
                                        result.audit_log.filter(
                                          (e) => e.action === "INTERCEPTED"
                                        ).length
                                      }{" "}
                                      INTERCEPTED
                                    </span>
                                  )}
                                  {showAuditLog ? (
                                    <ChevronUp className="h-4 w-4" />
                                  ) : (
                                    <ChevronDown className="h-4 w-4" />
                                  )}
                                </span>
                              </button>

                              {showAuditLog && (
                                <ul className="mt-3 space-y-2 border-t border-white/10 pt-3 font-mono text-[11px]">
                                  {result.audit_log.map((ev, i) => (
                                    <li
                                      key={`${ev.point_id}-${i}`}
                                      className={`flex flex-wrap items-start justify-between gap-2 rounded-lg border px-3 py-2 ${
                                        ev.action === "INTERCEPTED"
                                          ? "border-[#EF4444]/40 bg-[#EF4444]/10 text-[#FECACA]"
                                          : ev.action === "DOWNGRADED_VAGUE"
                                          ? "border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#FDE68A]"
                                          : "border-[#10B981]/30 bg-[#10B981]/10 text-[#A7F3D0]"
                                      }`}
                                    >
                                      <span>
                                        <strong className="mr-2">
                                          [{ev.action}]
                                        </strong>
                                        <span className="text-white">
                                          {ev.label}:
                                        </span>{" "}
                                        {ev.detail}
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}

                          {/* Extracted Points (Click for Proof Lens, Edit Inline) */}
                          <div className="rounded-2xl border border-white/10 bg-[#111722]/90 p-5">
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <h2 className="text-sm font-semibold text-white">
                                  Draft Brief ({result.points.length} extracted)
                                </h2>
                                <p className="text-[11px] text-gray-400">
                                  Click any card to highlight its source phrase
                                  on the left.
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setShowExportModal(true)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-1.5 text-xs font-semibold text-[#10B981] transition hover:bg-[#10B981]/20"
                                >
                                  <ShieldCheck className="h-3.5 w-3.5" />
                                  Export Sign-Off
                                </button>
                                <button
                                  type="button"
                                  onClick={() => copyToClipboard("brief")}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-gray-200 transition hover:bg-white/10"
                                >
                                  {copiedType === "brief" ? (
                                    <>
                                      <CheckCheck className="h-3.5 w-3.5 text-[#10B981]" />
                                      Copied
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3.5 w-3.5" />
                                      Copy brief
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>

                            <div className="space-y-3">
                              {result.points.map((pt) => {
                                const style = STATUS_STYLES[pt.status];
                                const Icon = style.icon;
                                const isActive = activePointId === pt.id;
                                const isEditing = editingId === pt.id;

                                return (
                                  <div
                                    key={pt.id}
                                    onClick={() => {
                                      if (isEditing) return;
                                      setActivePointId(pt.id);
                                      setShowMaskedPreview(true);
                                    }}
                                    className={`cursor-pointer rounded-xl border p-4 transition ${
                                      isActive
                                        ? "border-[#10B981]/60 bg-[#10B981]/[0.06]"
                                        : "border-white/10 bg-[#0B0F17] hover:border-white/25"
                                    }`}
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <div className="flex items-center gap-2">
                                        <span
                                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${style.badge}`}
                                        >
                                          <Icon className="h-3 w-3" />
                                          {style.label}
                                        </span>
                                        {pt.source === "user" && (
                                          <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-medium text-gray-200">
                                            Edited by you
                                          </span>
                                        )}
                                        {pt.source === "reply" && (
                                          <span className="rounded-full border border-sky-500/30 bg-sky-500/15 px-2 py-0.5 text-[10px] font-medium text-sky-400">
                                            From reply
                                          </span>
                                        )}
                                      </div>

                                      <div className="flex items-center gap-2">
                                        <span className="text-[11px] text-gray-400">
                                          {pt.proof_verified
                                            ? "Proof Lock verified"
                                            : "No verified quote"}
                                        </span>
                                        {!isEditing && (
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              startEdit(pt);
                                            }}
                                            className="rounded-md p-1 text-gray-400 transition hover:bg-white/10 hover:text-white"
                                            title="Edit point"
                                          >
                                            <Pencil className="h-3.5 w-3.5" />
                                          </button>
                                        )}
                                      </div>
                                    </div>

                                    {isEditing ? (
                                      <div
                                        className="mt-3 space-y-2.5"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <input
                                          type="text"
                                          value={editValue}
                                          onChange={(e) =>
                                            setEditValue(e.target.value)
                                          }
                                          className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-sm text-white outline-none focus:border-[#10B981]/50"
                                        />
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          <select
                                            value={editStatus}
                                            onChange={(e) =>
                                              setEditStatus(
                                                e.target.value as StatusType
                                              )
                                            }
                                            className="rounded-lg border border-white/15 bg-[#0B0F17] px-2.5 py-1 text-xs text-gray-200 outline-none"
                                          >
                                            <option value="confirmed">
                                              CONFIRMED
                                            </option>
                                            <option value="unclear">
                                              UNCLEAR
                                            </option>
                                            <option value="missing">
                                              MISSING
                                            </option>
                                          </select>
                                          <div className="flex items-center gap-2">
                                            <button
                                              type="button"
                                              onClick={() => setEditingId(null)}
                                              className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-xs text-gray-300 hover:bg-white/10"
                                            >
                                              <X className="h-3 w-3" /> Cancel
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => saveEdit(pt.id)}
                                              className="inline-flex items-center gap-1 rounded-lg bg-[#10B981] px-2.5 py-1 text-xs font-semibold text-[#0B0F17] hover:bg-[#34D399]"
                                            >
                                              <Check className="h-3 w-3" /> Save
                                            </button>
                                          </div>
                                        </div>
                                      </div>
                                    ) : (
                                      <>
                                        <p className="mt-2 text-sm font-medium text-white">
                                          {pt.label}:{" "}
                                          <span className="font-normal text-gray-300">
                                            {pt.value}
                                          </span>
                                        </p>
                                        {pt.quote && (
                                          <p className="mt-1.5 text-xs italic text-gray-400">
                                            &ldquo;{pt.quote}&rdquo;
                                          </p>
                                        )}
                                        {pt.reason && (
                                          <p className="mt-1 text-xs text-[#F59E0B]">
                                            {pt.reason}
                                          </p>
                                        )}
                                      </>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                    </motion.div>
                  )}
              </section>
            </main>

            {view !== "proof-lock" && !result && (
              <div className="mx-auto max-w-3xl px-6 py-10">
                <div className="rounded-2xl border border-white/10 bg-[#111722]/90 p-8 text-center">
                  <p className="text-sm text-gray-300">
                    {view === "question-ladder" ? "Questions appear" : "Reply merging opens"} after you analyze a client request.
                  </p>
                  <button type="button" onClick={() => go("proof-lock")} className="mt-4 cursor-pointer rounded-xl bg-[#10B981] px-5 py-2.5 text-sm font-semibold text-[#0B0F17] hover:bg-[#34D399]">
                    Analyze a request
                  </button>
                </div>
              </div>
            )}

            {view === "question-ladder" && result && (
              <main className="mx-auto max-w-4xl px-6 py-8">
                          {/* Question Ladder */}
                          <div className="rounded-2xl border border-white/10 bg-[#111722]/90 p-5">
                            <div className="mb-4 flex items-center justify-between gap-2">
                              <h2 className="text-sm font-semibold text-white">
                                Question Ladder ({result.questions.length}{" "}
                                ranked by rework risk)
                              </h2>
                              <button
                                type="button"
                                onClick={() => copyToClipboard("questions")}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-1.5 text-xs font-semibold text-[#10B981] transition hover:bg-[#10B981]/20"
                              >
                                {copiedType === "questions" ? (
                                  <>
                                    <CheckCheck className="h-3.5 w-3.5" />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3.5 w-3.5" />
                                    Copy questions
                                  </>
                                )}
                              </button>
                            </div>
                            <ol className="space-y-2.5">
                              {result.questions.map((q) => (
                                <li
                                  key={q.id}
                                  className="rounded-xl border border-white/10 bg-[#0B0F17] p-3.5"
                                >
                                  <div className="flex items-start justify-between gap-3">
                                    <p className="text-sm text-gray-100">
                                      <span className="mr-2 font-semibold text-[#10B981]">
                                        {q.priority}.
                                      </span>
                                      {q.question}
                                    </p>
                                    <span className="shrink-0 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] uppercase tracking-wider text-gray-400">
                                      {q.tier.replace(/_/g, " ")}
                                    </span>
                                  </div>
                                  <p className="mt-1 pl-5 text-xs text-gray-400">
                                    {q.why_it_matters}
                                  </p>
                                </li>
                              ))}
                            </ol>

                            {/* Slice 8: Multi-Channel Client Clarifier */}
                            <QuestionExporter
                              questions={result.questions}
                              briefHash={result.brief_hash}
                            />
                          </div>
              </main>
            )}
          </motion.div>
        )}

        {/* Stays mounted so an unfinished reply survives moving between pages */}
        {result && (
          <main className={view === "reply-merge" ? "mx-auto max-w-4xl px-6 pb-12 pt-6 text-gray-100" : "hidden"}>
            <ReplyMergePanel
              key={runId}
              existingPoints={result.points}
              rulesOnly={rulesOnly}
              changeLog={changeLog}
              onAcceptChange={handleAcceptChange}
            />
          </main>
        )}
      </div>

      {/* Slice 8: Verified Sign-Off Export Modal */}
      {result && (
        <BriefExportModal
          open={showExportModal}
          onClose={() => setShowExportModal(false)}
          result={result}
          settledCount={settledCount}
        />
      )}
    </MotionConfig>
  );
}