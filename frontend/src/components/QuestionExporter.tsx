import { useState } from "react";
import { CheckCheck, Copy, Mail, MessageCircle, Hash } from "lucide-react";
import type { LadderQuestion } from "../types";

type ExportChannel = "whatsapp" | "email" | "slack";

interface QuestionExporterProps {
  questions: LadderQuestion[];
  briefHash?: string;
}

export function QuestionExporter({
  questions,
  briefHash,
}: QuestionExporterProps) {
  const [channel, setChannel] = useState<ExportChannel>("whatsapp");
  const [copied, setCopied] = useState(false);

  function formatQuestions(target: ExportChannel): string {
    if (target === "whatsapp") {
      return [
        "Hi! Thanks for sharing the details. Before we kick off, could you quickly confirm these points so we stay aligned?",
        "",
        ...questions.map((q) => `*${q.priority}.* ${q.question}`),
        "",
        "Once these are confirmed, I'll lock the scope and share the timeline!",
      ].join("\n");
    }

    if (target === "slack") {
      return [
        "*Quick scope check before we start:*",
        ...questions.map(
          (q) =>
            `${q.priority}. ${q.question} _(${q.tier.replace(/_/g, " ")})_`
        ),
        briefHash ? `\n_Proof Lock ref: \`${briefHash}\`_` : "",
      ]
        .filter(Boolean)
        .join("\n");
    }

    return [
      "Subject: Quick clarification before we lock your project scope",
      "",
      "Hi,",
      "",
      "Thanks for sending over your project details. To prevent any rework or missed expectations, could you confirm the following points?",
      "",
      ...questions.map(
        (q) => `${q.priority}. ${q.question}\n   Why it matters: ${q.why_it_matters}`
      ),
      "",
      "As soon as you reply, I'll update the brief and lock the timeline.",
      "",
      "Best regards,",
    ].join("\n");
  }

  const formatted = formatQuestions(channel);

  async function handleCopy() {
    await navigator.clipboard.writeText(formatted);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleMailto() {
    const subject = encodeURIComponent(
      "Quick clarification before we lock your project scope"
    );
    const body = encodeURIComponent(
      formatQuestions("email").replace(/^Subject:.*\n\n/, "")
    );
    window.open(`mailto:?subject=${subject}&body=${body}`, "_blank");
  }

  return (
    <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-white/10 bg-[#0B0F17] p-0.5">
          {(
            [
              { id: "whatsapp", label: "WhatsApp", icon: MessageCircle },
              { id: "email", label: "Email", icon: Mail },
              { id: "slack", label: "Slack", icon: Hash },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setChannel(id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                channel === id
                  ? "bg-[#10B981]/15 text-[#10B981]"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <Icon className="h-3 w-3" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {channel === "email" && (
            <button
              type="button"
              onClick={handleMailto}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-gray-200 transition hover:bg-white/10"
            >
              <Mail className="h-3.5 w-3.5" />
              Open Mail
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-1.5 text-xs font-semibold text-[#10B981] transition hover:bg-[#10B981]/20"
          >
            {copied ? (
              <>
                <CheckCheck className="h-3.5 w-3.5" />
                Copied {channel}
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy for {channel}
              </>
            )}
          </button>
        </div>
      </div>

      <pre className="max-h-44 overflow-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-[#0B0F17] p-3 font-mono text-[11px] leading-relaxed text-gray-300">
        {formatted}
      </pre>
    </div>
  );
}