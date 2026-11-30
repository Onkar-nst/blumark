"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

// Coordinates are in the map image's own pixels (1100 × 1129). The image and the SVG
// overlay both use a "contain" fit inside the same box, so they always line up.
const W = 1100;
const H = 1129;
const HQ = { x: 240, y: 695 }; // Mumbai

// Service network. `bend` curves the route (+ bows one way, - the other); `side` puts the label
// to the right (1), left (-1) or above (0) the dot.
const points = [
  { name: "Maharashtra", x: 345, y: 648, bend: -0.25, side: 1 },
  { name: "Gujarat", x: 185, y: 540, bend: 0.3, side: 1 },
  { name: "Madhya Pradesh", x: 395, y: 525, bend: -0.25, side: 1 },
  { name: "Uttar Pradesh", x: 505, y: 410, bend: -0.2, side: 1 },
  { name: "Chhattisgarh", x: 530, y: 605, bend: -0.22, side: 0 },
  { name: "Odisha", x: 640, y: 628, bend: 0.12, side: 1 },
  { name: "Hyderabad", x: 432, y: 752, bend: 0.25, side: 1 },
  { name: "Goa", x: 262, y: 822, bend: 0.35, side: 1 },
  { name: "Bengaluru", x: 345, y: 928, bend: 0.25, side: 1 },
] as const;

// A smooth curve from Mumbai to each point, bowed sideways by `bend` × its length.
const routes = points.map(({ x, y, bend }) => {
  const dx = x - HQ.x;
  const dy = y - HQ.y;
  const px = -dy * bend;
  const py = dx * bend;
  const c1 = `${(HQ.x + dx * 0.3 + px).toFixed(1)} ${(HQ.y + dy * 0.3 + py).toFixed(1)}`;
  const c2 = `${(HQ.x + dx * 0.75 + px).toFixed(1)} ${(HQ.y + dy * 0.75 + py).toFixed(1)}`;
  return `M${HQ.x} ${HQ.y} C${c1}, ${c2}, ${x} ${y}`;
});

// One loop: the dots fly out one after another, rest a moment, then fade and start again.
const DURATION = 1800;
const STAGGER = 160;
const OUT = DURATION + STAGGER * (points.length - 1);
const HOLD = 3200;
const FADE = 600;
const PAUSE = 400;
const CYCLE = OUT + HOLD + FADE + PAUSE;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

// Five-point star for the headquarters
const star = Array.from({ length: 10 }, (_, i) => {
  const a = (Math.PI / 5) * i - Math.PI / 2;
  const r = i % 2 ? 11 : 24;
  return `${(HQ.x + r * Math.cos(a)).toFixed(1)},${(HQ.y + r * Math.sin(a)).toFixed(1)}`;
}).join(" ");

export default function NetworkMap() {
  const rootRef = useRef<HTMLDivElement>(null);
  const fadeRef = useRef<SVGGElement>(null);
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const revealRefs = useRef<(SVGPathElement | null)[]>([]);
  const dotRefs = useRef<(SVGGElement | null)[]>([]);

  useEffect(() => {
    const root = rootRef.current;
    const fade = fadeRef.current;
    if (!root || !fade) return;

    const paths = pathRefs.current.filter((p): p is SVGPathElement => !!p);
    const lengths = paths.map((p) => p.getTotalLength());

    // t = 0 → the dot sits on Mumbai with no line; t = 1 → the dot is at its destination.
    const draw = (i: number, t: number) => {
      const p = paths[i].getPointAtLength(lengths[i] * t);
      dotRefs.current[i]?.setAttribute("transform", `translate(${p.x - HQ.x} ${p.y - HQ.y})`);
      revealRefs.current[i]?.setAttribute("stroke-dashoffset", `${1 - t}`);
    };
    const setDone = (done: boolean) => {
      if (done) root.dataset.done = "";
      else delete root.dataset.done;
    };

    paths.forEach((_, i) => draw(i, 0));

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      paths.forEach((_, i) => draw(i, 1));
      setDone(true);
      return;
    }

    let frame = 0;
    let start = 0;
    const tick = (now: number) => {
      const e = (now - start) % CYCLE;
      if (e < OUT) {
        setDone(false);
        fade.style.opacity = "1";
        paths.forEach((_, i) => draw(i, ease(Math.min(Math.max((e - i * STAGGER) / DURATION, 0), 1))));
      } else if (e < OUT + HOLD) {
        paths.forEach((_, i) => draw(i, 1));
        setDone(true);
      } else {
        // Fade everything out, then reset to Mumbai for the next loop
        fade.style.opacity = `${Math.max(0, 1 - (e - OUT - HOLD) / FADE)}`;
        if (e >= OUT + HOLD + FADE) paths.forEach((_, i) => draw(i, 0));
      }
      frame = requestAnimationFrame(tick);
    };

    // Only animate while the map is on screen; start from the beginning each time it comes back.
    const io = new IntersectionObserver(
      ([entry]) => {
        cancelAnimationFrame(frame);
        if (!entry.isIntersecting) return;
        start = performance.now();
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.3 },
    );
    io.observe(root);

    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className="group/map absolute inset-0 bg-gradient-to-b from-[#d5d8d4] via-[#ebece9] to-[#fbfbf9]"
    >
      {/* The whole map, at 90% of the panel, with its edges blended into the panel */}
      <div className="absolute inset-[5%]">
        <Image
          src="/images/site/network-map-clean.webp"
          alt="Map of India showing the Blumark service network: headquarters in Mumbai, with service in Maharashtra, Gujarat, Goa, Madhya Pradesh, Uttar Pradesh, Chhattisgarh, Odisha, Hyderabad and Bengaluru"
          fill
          sizes="(min-width: 1024px) 560px, 90vw"
          className="object-contain [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,black_3%,black_97%,transparent),linear-gradient(to_bottom,transparent,black_3%,black_97%,transparent)]"
        />
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="xMidYMid meet"
          className="absolute inset-0 size-full overflow-visible"
          aria-hidden
        >
          <defs>
            {routes.map((d, i) => (
              <mask key={d} id={`route-${i}`} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
                <path
                  ref={(el) => {
                    revealRefs.current[i] = el;
                  }}
                  d={d}
                  pathLength={1}
                  strokeDasharray="1 1"
                  strokeDashoffset="1"
                  fill="none"
                  stroke="white"
                  strokeWidth="8"
                />
              </mask>
            ))}
          </defs>

          <g ref={fadeRef}>
            {/* Dashed routes, revealed by their mask as each dot travels */}
            {routes.map((d, i) => (
              <path
                key={d}
                ref={(el) => {
                  pathRefs.current[i] = el;
                }}
                d={d}
                fill="none"
                stroke="var(--color-brand-400)"
                strokeWidth="3"
                strokeDasharray="14 9"
                strokeLinecap="round"
                mask={`url(#route-${i})`}
              />
            ))}

            {/* Service points start stacked on Mumbai, then fly out and show their name */}
            {points.map((pt, i) => (
              <g
                key={pt.name}
                ref={(el) => {
                  dotRefs.current[i] = el;
                }}
              >
                <circle
                  cx={HQ.x}
                  cy={HQ.y}
                  r="14"
                  fill="var(--color-brand-400)"
                  className="origin-center opacity-0 [transform-box:fill-box] group-data-done/map:animate-ping-once"
                />
                <circle cx={HQ.x} cy={HQ.y} r="12" fill="var(--color-brand-400)" stroke="var(--color-brand)" strokeWidth="3" />
                <text
                  x={HQ.x + 20 * pt.side}
                  y={pt.side ? HQ.y + 9 : HQ.y - 22}
                  textAnchor={pt.side > 0 ? "start" : pt.side < 0 ? "end" : "middle"}
                  className="fill-ink text-[26px] font-semibold opacity-0 transition-opacity duration-500 [paint-order:stroke] [stroke:white] [stroke-width:5px] group-data-done/map:opacity-100"
                >
                  {pt.name}
                </text>
              </g>
            ))}
          </g>

          {/* Headquarters */}
          <circle
            cx={HQ.x}
            cy={HQ.y}
            r="26"
            fill="var(--color-brand)"
            className="origin-center animate-pulse-ring [transform-box:fill-box]"
          />
          <polygon points={star} fill="var(--color-brand)" stroke="white" strokeWidth="3" strokeLinejoin="round" />
          <text
            x={HQ.x - 32}
            y={HQ.y + 9}
            textAnchor="end"
            className="fill-brand text-[27px] font-bold [paint-order:stroke] [stroke:white] [stroke-width:5px]"
          >
            Mumbai HQ
          </text>
        </svg>
      </div>
    </div>
  );
}
