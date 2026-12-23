const STEPS = [
  ["Paste the client’s message", "Drop in an email or WhatsApp message. Emails, phone numbers and card numbers are masked in your browser before anything is sent."],
  ["Pull out the decisions", "BriefReady checks the request against 10 project decisions, using rules only or AI with Proof Lock."],
  ["Proof Lock checks every claim", "A point is Confirmed only if it carries an exact quote from the client. Vague points are marked Unclear, and unsupported claims are intercepted."],
  ["Ask with the Question Ladder", "Missing and unclear items become questions, ranked by how much rework they could cause. Copy them and send them to the client."],
  ["Fold in the answer with Reply Merge", "Paste the reply, review what is new, resolved, changed or in conflict, and accept the changes you want."],
  ["Export for sign-off", "Share the finished brief so you and the client agree on scope before the build starts."],
];

export function HowItWorks({ onStart }: { onStart: () => void }) {
  return (
    <section id="how-it-works" className="mx-auto mt-16 max-w-2xl scroll-mt-6 text-left">
      <h2 className="text-center text-3xl font-bold text-white">How it works</h2>
      <ol className="mt-8 space-y-4">
        {STEPS.map(([title, text], i) => (
          <li key={title} className="flex gap-4 rounded-2xl border border-white/10 bg-[#111722]/90 p-5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#10B981] font-bold text-[#06090F]">{i + 1}</span>
            <div>
              <h3 className="font-semibold text-white">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-gray-300">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-8 text-center">
        <button type="button" onClick={onStart} className="cursor-pointer rounded-lg bg-[#10B981] px-6 py-3 text-sm font-semibold text-[#06090F] hover:bg-[#34D399]">
          Open Workspace
        </button>
      </div>
    </section>
  );
}
