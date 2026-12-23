import { useEffect, useRef } from "react";

// A dot with a trailing ring. The ring changes shape with what is underneath.
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const d = dot.current!, r = ring.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let x = -100, y = -100, rx = x, ry = y, frame = 0;
    document.documentElement.classList.add("br-cursor-on");

    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      const t = e.target as Element;
      const mode = t.closest("textarea, input") ? "text"
        : t.closest("button:disabled") ? "off"
        : t.closest("button, a, select, .cursor-pointer") ? "link" : "idle";
      d.dataset.mode = r.dataset.mode = mode;
    };
    const tick = () => {
      rx += (x - rx) * (still ? 1 : 0.18);
      ry += (y - ry) * (still ? 1 : 0.18);
      d.style.transform = `translate(${x}px, ${y}px)`;
      r.style.transform = `translate(${rx}px, ${ry}px)`;
      frame = requestAnimationFrame(tick);
    };
    const down = () => {
      r.firstElementChild?.animate([{ boxShadow: "0 0 0 0 rgba(52,211,153,.7)" }, { boxShadow: "0 0 0 22px rgba(52,211,153,0)" }], 450);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", down);
    tick();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      document.documentElement.classList.remove("br-cursor-on");
    };
  }, []);

  return (
    <>
      <div ref={ring} aria-hidden className="br-ring"><span /></div>
      <div ref={dot} aria-hidden className="br-dot"><span /></div>
    </>
  );
}
