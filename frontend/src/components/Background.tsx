import type { CSSProperties } from "react";

const CSS = `
.br-grid{animation:br-grid 2.4s linear infinite}
@keyframes br-grid{to{transform:translate(var(--x),var(--y))}}
.br-cloud{animation:br-cloud 18s ease-in-out infinite alternate}
@keyframes br-cloud{to{transform:translate(9vw,7vh) scale(1.25)}}
.br-star{opacity:0;animation:br-star linear infinite}
@keyframes br-star{50%{opacity:.8}to{transform:translateY(-60px)}}
@media (prefers-reduced-motion:reduce){.br-flow,.br-sweep,.br-grid,.br-cloud,.br-star{animation:none}.br-star{opacity:.4}}
`;

const STARS = Array.from({ length: 36 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  top: (i * 53 + 7) % 100,
  size: 1 + (i % 3),
  duration: 5 + (i % 7),
}));

// plane position, size, fold, and the direction its grid travels (toward the viewer)
const PLANES: [string, string, string, string][] = [
  ["left-0 bottom-0 h-[1400px] w-full origin-bottom", "rotateX(90deg)", "0px", "80px"],
  ["left-0 top-0 h-[1400px] w-full origin-top", "rotateX(-90deg)", "0px", "-80px"],
  ["left-0 top-0 h-full w-[1400px] origin-left", "rotateY(90deg)", "-80px", "0px"],
  ["right-0 top-0 h-full w-[1400px] origin-right", "rotateY(-90deg)", "80px", "0px"],
];

const GRID =
  "linear-gradient(rgba(94,234,212,.17) 1px, transparent 1px), linear-gradient(90deg, rgba(94,234,212,.17) 1px, transparent 1px)";

export function Background() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden bg-[#080D16]">
      <style>{CSS}</style>
      <div className="absolute inset-0" style={{ perspective: 600 }}>
        {PLANES.map(([pos, transform, x, y]) => (
          <div key={transform} className={`absolute overflow-hidden ${pos}`} style={{ transform }}>
            <div
              className="br-grid absolute -inset-[80px]"
              style={{ backgroundImage: GRID, backgroundSize: "80px 80px", "--x": x, "--y": y } as CSSProperties}
            />
          </div>
        ))}
        <div
          className="absolute inset-0"
          style={{ transform: "translateZ(-1400px)", backgroundImage: GRID, backgroundSize: "80px 80px" }}
        />
      </div>

      {/* depth fog, then drifting colour clouds */}
      <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at center, #080D16 12%, transparent 70%)" }} />
      {[
        ["rgba(16,185,129,.28)", "-10%", "5%", "0s"],
        ["rgba(56,130,246,.20)", "55%", "10%", "-6s"],
        ["rgba(168,85,247,.18)", "8%", "55%", "-11s"],
        ["rgba(245,158,11,.14)", "55%", "55%", "-3s"],
      ].map(([color, left, top, delay]) => (
        <div
          key={color}
          className="br-cloud absolute h-[55vh] w-[55vw] rounded-full"
          style={{ left, top, animationDelay: delay, background: `radial-gradient(closest-side, ${color}, transparent)` }}
        />
      ))}

      {STARS.map((star, i) => (
        <span
          key={i}
          className="br-star absolute rounded-full bg-emerald-100"
          style={{
            left: `${star.left}%`,
            top: `${star.top}%`,
            width: star.size,
            height: star.size,
            animationDuration: `${star.duration}s`,
            animationDelay: `-${i % 9}s`,
          }}
        />
      ))}
    </div>
  );
}

