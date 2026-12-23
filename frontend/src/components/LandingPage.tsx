import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { ArrowRight, MessageCircle } from "lucide-react";
import { Logo } from "./Logo";
import { HowItWorks } from "./HowItWorks";

interface LandingPageProps {
  onLaunchWorkspace: () => void;
  onNavigate: (page: "proof-lock" | "question-ladder" | "reply-merge") => void;
}

// text, x, y, depth, tilt, faded
const CARDS: [string, number, number, number, number, boolean][] = [
  ["Build a modern website quickly", 120, 55, 90, -10, false],
  ["make it pop ASAP", 215, 110, 140, 12, false],
  ["just need a simple dashboard", 100, 140, 60, 4, false],
  ["can we add payments later?", 190, 200, 110, -10, false],
  ["ready soon", 50, 240, 30, -12, false],
  ["need it by Friday?", 215, 15, -90, 8, true],
  ["something like last time", 40, 90, -120, -6, true],
  ["can you add login too", 180, 275, -60, 10, true],
];

const STREAMS: [string, string][] = [
  ["M0 110 C140 80 260 230 410 180 S620 150 900 175", "#A855F7"],
  ["M0 200 C150 290 250 90 410 180 S650 240 900 200", "#F59E0B"],
  ["M20 270 C180 230 280 190 410 180 S600 110 900 130", "#FB7185"],
  ["M30 60 C190 120 270 160 410 180 S640 190 900 250", "#10B981"],
];

const ROWS = [
  { tag: "Confirmed", text: "Deliverable: a website", cls: "border-[#10B981]/60 bg-[#10B981]/15 text-[#34D399]" },
  { tag: "Unclear", text: "Style: modern", cls: "border-[#F59E0B]/60 bg-[#F59E0B]/15 text-[#FBBF24]" },
  { tag: "Missing", text: "Pages: To be confirmed", cls: "border-[#EF4444]/60 bg-[#EF4444]/15 text-[#F87171]" },
];

const CSS = `
.br-silver{background:linear-gradient(180deg,#fff 30%,#AEB8C4 85%);-webkit-background-clip:text;background-clip:text;color:transparent}
.br-emerald{display:inline-block;padding:0 .08em;font-family:var(--font-display);font-weight:700;letter-spacing:0;background:linear-gradient(110deg,#34D399 0%,#A7F3D0 25%,#10B981 45%,#D1FAE5 60%,#059669 80%,#34D399 100%);background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 18px rgba(16,185,129,.35));animation:br-shine 6s linear infinite}
@keyframes br-shine{to{background-position:-220% 0}}
.br-spark{animation:br-spark 2.8s ease-in-out infinite}
@keyframes br-spark{0%,100%{opacity:.15;transform:scale(.6)}50%{opacity:1;transform:scale(1.1) rotate(25deg)}}
@media (prefers-reduced-motion:reduce){.br-emerald,.br-spark{animation:none}}
.br-flow{stroke-dasharray:160 90;animation:br-flow 3s linear infinite}
@keyframes br-flow{to{stroke-dashoffset:-250}}
@media (prefers-reduced-motion:reduce){.br-flow,.br-sweep{animation:none}}
.br-sweep{animation:br-sweep 3.4s ease-in-out infinite}
@keyframes br-sweep{0%{transform:translateY(-100%)}100%{transform:translateY(400%)}}
`;

function Panel({ title, className, children }: { title: string; className: string; children: ReactNode }) {
  return (
    <div className={`rounded-xl border border-white/15 bg-[#151B27] p-3 shadow-2xl ${className}`}>
      <p className="mb-2 text-[9px] font-semibold uppercase tracking-wider text-gray-400">{title}</p>
      {children}
    </div>
  );
}

function Scene() {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-14, 14]), { stiffness: 90, damping: 18 });
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [9, -9]), { stiffness: 90, damping: 18 });

  useEffect(() => {
    if (!box.current) return;
    const ro = new ResizeObserver(([e]) => setScale(Math.min(1.15, e.contentRect.width / 900)));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  function onMove(e: PointerEvent<HTMLDivElement>) {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  }

  return (
    <div
      ref={box}
      onPointerMove={onMove}
      onPointerLeave={() => { mx.set(0); my.set(0); }}
      className="relative w-full"
      style={{ height: 380 * scale }}
    >
      <div
        className="absolute left-1/2 top-0 h-[380px] w-[900px]"
        style={{ transform: `translateX(-50%) scale(${scale})`, transformOrigin: "top center", perspective: 1100 }}
      >
        <motion.div className="relative h-full w-full" style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}>
          <svg viewBox="0 0 900 360" className="absolute left-0 top-0 h-[360px] w-[900px] overflow-visible" fill="none">
            {STREAMS.map(([d, c], i) => (
              <g key={c} stroke={c}>
                <path d={d} strokeWidth="7" opacity="0.12" />
                <path d={d} strokeWidth="2" className="br-flow" style={{ animationDelay: `${-i * 0.7}s` }} />
              </g>
            ))}
          </svg>

          {CARDS.map(([text, x, y, z, tilt, faded], i) => (
            <motion.div
              key={i}
              className={`absolute flex w-max max-w-[170px] items-center gap-2 rounded-lg px-3 py-2 text-[11px] font-medium leading-tight text-[#0B0F17] shadow-2xl ${faded ? "bg-slate-400/50" : "bg-white"}`}
              style={{ left: x, top: y, z, rotate: tilt }}
              animate={{ y: [-6, 7, -6], rotateY: [-10, 12, -10] }}
              transition={{ duration: 4.5 + (i % 4) * 0.6, delay: i * 0.25, repeat: Infinity, ease: "easeInOut" }}
            >
              <MessageCircle className="h-3.5 w-3.5 shrink-0 fill-[#22C55E] text-[#22C55E]" />
              {text}
            </motion.div>
          ))}

          {/* Glass slab: back, side, top and front faces */}
          <motion.div
            className="absolute left-[360px] top-[25px] h-[310px] w-[120px]"
            style={{ transformStyle: "preserve-3d", z: 60 }}
            animate={{ rotateY: [-52, -38, -52] }}
            transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
          >
            <div className="absolute inset-0 border border-purple-300/50 bg-purple-500/10" style={{ transform: "translateZ(-9px)" }} />
            <div className="absolute left-[111px] top-0 h-full w-[18px] bg-gradient-to-b from-purple-300/80 via-[#10B981]/60 to-[#F59E0B]/80" style={{ transform: "rotateY(90deg)" }} />
            <div className="absolute left-0 top-[-9px] h-[18px] w-full bg-emerald-100/60" style={{ transform: "rotateX(90deg)" }} />
            <div
              className="absolute inset-0 overflow-hidden border-2 border-[#6EE7B7] bg-gradient-to-br from-[#10B981]/40 via-[#0EA5E9]/15 to-[#F59E0B]/35 shadow-[0_0_60px_rgba(16,185,129,0.55)]"
              style={{ transform: "translateZ(9px)" }}
            >
              <div className="br-sweep h-1/4 w-full bg-gradient-to-b from-transparent via-white/45 to-transparent" />
              <div className="absolute inset-y-0 left-1/2 w-[3px] bg-white/80 shadow-[0_0_24px_8px_rgba(167,243,208,0.7)]" />
            </div>
          </motion.div>

          {/* Brief window with three floating panels */}
          <div className="absolute left-[480px] top-[55px] h-[260px] w-[405px] rounded-2xl border border-white/15 bg-[#111722]/90 shadow-2xl" style={{ transform: "translateZ(10px)" }}>
            <p className="border-b border-white/10 px-4 py-2.5 text-left text-sm font-semibold text-white">BriefReady</p>
          </div>

          <motion.div className="absolute left-[462px] top-[104px] w-[112px] text-left" style={{ z: 80 }}>
            <Panel title="Original request" className="">
              <p className="rounded bg-[#F59E0B]/20 p-1 text-[11px] leading-snug text-gray-100">&ldquo;Build a modern website quickly&rdquo;</p>
            </Panel>
          </motion.div>

          <motion.div className="absolute left-[584px] top-[104px] w-[152px] text-left" style={{ z: 55 }}>
            <Panel title="Draft brief" className="space-y-1.5">
              {ROWS.map((row, i) => (
                <motion.div
                  key={row.tag}
                  initial={{ opacity: 0, x: -50, scale: 1.15 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  transition={{ delay: 0.9 + i * 0.55, type: "spring", stiffness: 200, damping: 18 }}
                  className={`rounded-lg border p-2 ${row.cls}`}
                >
                  <p className="text-[8px] font-bold uppercase">{row.tag}</p>
                  <p className="text-[10px] text-gray-100">{row.text}</p>
                </motion.div>
              ))}
            </Panel>
          </motion.div>

          <motion.div className="absolute left-[746px] top-[104px] w-[148px] text-left" style={{ z: 100 }}>
            <Panel title="Question ladder" className="">
              <ol className="list-decimal space-y-2 pl-3 text-[10px] leading-snug text-gray-300">
                <li>What must the site let visitors do?</li>
                <li>Which pages do you need?</li>
                <li>What date do you mean by &lsquo;quickly&rsquo;?</li>
              </ol>
            </Panel>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

export function LandingPage({ onLaunchWorkspace, onNavigate }: LandingPageProps) {
  const [showHow, setShowHow] = useState(false);

  // Scroll once the section has been rendered.
  useEffect(() => {
    if (showHow) document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" });
  }, [showHow]);

  function openHow() {
    if (showHow) document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" });
    else setShowHow(true);
  }

  const primary =
    "rounded-lg bg-[#10B981] font-semibold text-[#06090F] shadow-[0_0_30px_rgba(16,185,129,0.4)] transition hover:bg-[#34D399]";

  return (
    <div className="relative min-h-screen overflow-hidden text-gray-100">
      <style>{CSS}</style>
      <header className="relative z-20 mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-6">
        <Logo />
        <nav aria-label="Features" className="flex flex-wrap items-center justify-end gap-x-6 gap-y-2 text-sm text-gray-300">
          {([["proof-lock", "Proof Lock"], ["question-ladder", "Question Ladder"], ["reply-merge", "Reply Merge"]] as const).map(([id, name]) => (
            <button key={id} type="button" onClick={() => onNavigate(id)} className="cursor-pointer hover:text-[#34D399]">{name}</button>
          ))}
          <span className="text-gray-500">Team UNCODED</span>
        </nav>
      </header>

      <main className="relative z-10 mx-auto max-w-5xl px-4 pb-16 pt-8 text-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-gray-300">
          <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
          ProofLock Engine · Version 2.4
        </div>
        <h1 className="br-silver text-5xl font-extrabold leading-[1.12] tracking-tight sm:text-6xl lg:text-[76px]">
          No quote,
          <br />
          no{" "}
          <span className="relative inline-block whitespace-nowrap">
            <span className="br-emerald">&lsquo;Confirmed&rsquo;</span>
            <span aria-hidden className="absolute -bottom-1 left-[8%] right-[8%] h-px bg-[#5EEAD4]/70" />
            <span aria-hidden className="absolute -bottom-[5px] left-[8%] h-[9px] w-px bg-[#5EEAD4]" />
            <span aria-hidden className="absolute -bottom-[5px] right-[8%] h-[9px] w-px bg-[#5EEAD4]" />
            <span aria-hidden className="br-spark absolute left-[12%] top-[8%] text-base text-white">✦</span>
            <span aria-hidden className="br-spark absolute right-[6%] top-0 text-xl text-white" style={{ animationDelay: "-1.4s" }}>✦</span>
          </span>
          .
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-gray-400">
          Stop mid-build rework before the first line of code. BriefReady extracts, masks, and proof-locks
          client requests against exact verbatim quotes&mdash;automatically downgrading unverified assumptions.
        </p>
        <div className="relative z-20 mt-7 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={onLaunchWorkspace} className={`${primary} inline-flex items-center gap-2 px-6 py-3 text-sm`}>
            Open Workspace <ArrowRight className="h-4 w-4" />
          </button>
          <button type="button" onClick={openHow} aria-expanded={showHow} className="cursor-pointer rounded-lg border border-white/15 bg-white/[0.04] px-6 py-3 text-sm font-medium hover:bg-white/10">
            See How It Works
          </button>
        </div>
        <section id="proof-prism" className="mt-8">
          <Scene />
        </section>
        {showHow && <HowItWorks onStart={onLaunchWorkspace} />}
      </main>

      <div className="pointer-events-none fixed bottom-4 right-4 z-20 rounded-lg border border-white/10 bg-[#151B27] px-3 py-1.5 text-[11px] font-semibold text-white">
        ⚡ Made by Team UNCODED
      </div>
    </div>
  );
}
