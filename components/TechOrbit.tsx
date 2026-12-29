"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useSignalInteraction } from "./ConnectedSignals";
import { orbitBounds, starPosition } from "./orbit";
import styles from "./TechOrbit.module.css";

const stars = [
  { label: "React Native", channel: "mobile", code: "MOB-01", angle: 234, color: "#50cdff" },
  { label: "Next.js", channel: "web", code: "WEB-02", angle: 312, color: "#ffca68" },
  { label: "Ruby", channel: "systems", code: "RUB-06", angle: 358, color: "#ff6081" },
  { label: "Node.js", channel: "systems", code: "SYS-04", angle: 46, color: "#55e69b" },
  { label: "TypeScript", channel: "web", code: "TYP-03", angle: 138, color: "#658dff" },
  { label: "Flutter", channel: "mobile", code: "MOB-05", angle: 184, color: "#b17aff" },
] as const;

const duration = 108000;
const translate = (x: number, y: number) => `translate(${x}px, ${y}px)`;

// Compute the paths only when the available space changes. The browser animates
// transforms between samples, independent of React and the globe render loop.
function animateOrbit(root: HTMLElement, elapsed: number) {
  const bounds = orbitBounds(root.clientWidth, window.innerWidth);
  const animations: Animation[] = [];

  for (const star of root.querySelectorAll<HTMLElement>("[data-angle]")) {
    const trail = star.querySelector("svg")!;
    const tooltip = star.querySelector<HTMLElement>(".globe-tech-telemetry")!;
    const limit = Math.max(0, (root.clientWidth - tooltip.offsetWidth) / 2);
    const start = Number(star.dataset.angle);
    const path = [];
    const tooltipPath = [];
    for (let degree = 0; degree <= 360; degree += 4) {
      const { x, y } = starPosition(bounds, start + degree);
      path.push({ transform: translate(x, y) });
      // Keep the tooltip inside the orbit even as the selected star moves.
      const shift = Math.max(-limit, Math.min(limit, x)) - x;
      tooltipPath.push({ transform: translate(shift, 0) });
    }
    const timing = { duration, iterations: Infinity };
    animations.push(
      star.animate(path, timing),
      tooltip.animate(tooltipPath, timing),
      trail.animate([{ transform: `rotate(${start + 90}deg)` }, { transform: `rotate(${start + 450}deg)` }], timing)
    );
  }
  for (const animation of animations) animation.currentTime = elapsed;
  return animations;
}

export default function TechOrbit() {
  const { activeSignal, signalInteraction } = useSignalInteraction();
  const orbit = useRef<HTMLDivElement>(null);
  const [visibleStar, setVisibleStar] = useState<string | null>(null);

  useEffect(() => {
    if (!visibleStar) return;
    const dismiss = (event: PointerEvent) => {
      if (!orbit.current?.contains(event.target as Node)) setVisibleStar(null);
    };
    document.addEventListener("pointerdown", dismiss, true);
    return () => document.removeEventListener("pointerdown", dismiss, true);
  }, [visibleStar]);

  useEffect(() => {
    const root = orbit.current!;
    let animations: Animation[] = [];
    const playback = () => {
      for (const animation of animations) {
        if (document.hidden) animation.pause();
        else animation.play();
      }
    };
    const resize = () => {
      const elapsed = Number(animations[0]?.currentTime ?? 0) % duration;
      animations.forEach((a) => a.cancel());
      animations = animateOrbit(root, elapsed);
      root.dataset.ready = "true";
      playback();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(root);
    observer.observe(root.querySelector(".globe-tech-telemetry")!);
    document.addEventListener("visibilitychange", playback);
    return () => {
      observer.disconnect();
      animations.forEach((a) => a.cancel());
      document.removeEventListener("visibilitychange", playback);
    };
  }, []);

  return (
    <div ref={orbit} className={styles.orbit}>
      {stars.map(({ label, code, channel, angle, color }) => (
        <div
          key={code}
          data-angle={angle}
          style={{ "--star-color": color } as CSSProperties}
          className={`${styles.star} globe-tech-label`}
          data-open={visibleStar === code}
          data-signal-channel={channel}
          data-signal-active={activeSignal === channel}
          {...signalInteraction(channel, `stack-${code}`)}
        >
          <svg aria-hidden="true" className={styles.trail} viewBox="0 0 120 40" fill="none">
            <defs>
              <linearGradient id={code} x1="0" x2="1" y1="0" y2="0">
                <stop stopColor="currentColor" stopOpacity="0" />
                <stop offset=".78" stopColor="currentColor" />
                <stop offset="1" stopColor="white" />
              </linearGradient>
            </defs>
            <g stroke={`url(#${code})`} strokeLinecap="round">
              <path d="M0 36 Q48 0 120 0" strokeWidth="1.3" />
              <path transform="translate(162 0) scale(-0.35 0.22)" d="M0 32 Q48 0 120 0" strokeWidth="3" />
              <path d="M1 38 Q52 -1 120 0 M16 22 Q53 0 118 0" strokeDasharray=".3 3 1 2 .5 4" />
              <path d="M9 35 Q58 -5 119 0 M26 24 Q53 3 120 0 M3 32 Q56 -6 116 0" opacity=".9" strokeDasharray=".1 7 .6 4" />
            </g>
          </svg>
          <button
            type="button"
            className={styles.target}
            aria-label={label}
            onPointerEnter={(event) => {
              if (event.pointerType !== "touch") setVisibleStar(code);
            }}
            onPointerLeave={(event) => {
              if (event.pointerType !== "touch") setVisibleStar(null);
            }}
            onClick={() => setVisibleStar(code)}
            onFocus={(event) => {
              if (event.currentTarget.matches(":focus-visible")) setVisibleStar(code);
            }}
            onBlur={() => setVisibleStar(current => current === code ? null : current)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setVisibleStar(null);
            }}
          >
            <i aria-hidden="true" className={styles.spark} />
          </button>
          <span className="globe-tech-telemetry" aria-hidden="true">
            <span>{label}</span>
            <strong><i />{code} · Active</strong>
          </span>
        </div>
      ))}
    </div>
  );
}
