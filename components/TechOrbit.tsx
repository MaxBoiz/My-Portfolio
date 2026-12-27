"use client";

import { useEffect, useRef } from "react";
import { useSignalInteraction } from "./ConnectedSignals";
import signals from "./ConnectedSignals.module.css";
import { orbitBounds, starPosition } from "./orbit";
import styles from "./TechOrbit.module.css";

const stars = [
  { label: "React Native", channel: "mobile", code: "MOB-01", angle: 234, color: "#50cdff" },
  { label: "Next.js", channel: "web", code: "WEB-02", angle: 312, color: "#699aff" },
  { label: "Ruby", channel: "systems", code: "RUB-06", angle: 358, color: "#50cdff" },
  { label: "Node.js", channel: "systems", code: "SYS-04", angle: 46, color: "#ae76ff" },
  { label: "TypeScript", channel: "web", code: "TYP-03", angle: 138, color: "#50cdff" },
  { label: "Flutter", channel: "mobile", code: "MOB-05", angle: 184, color: "#a07aff" },
] as const;

const duration = 108000;
const translate = (x: number, y: number) => `translate(${x}px, ${y}px)`;

// Compute the paths only when the available space changes. The browser animates
// transforms between samples, independent of React and the globe render loop.
function animateOrbit(root: HTMLElement, elapsed: number) {
  const bounds = orbitBounds(root.clientWidth, window.innerWidth);
  const animations: Animation[] = [];

  for (const star of root.querySelectorAll<HTMLElement>("[data-angle]")) {
    const name = star.querySelector<HTMLElement>(".globe-tech-name")!;
    const trail = star.querySelector("svg")!;
    const nameWidth = name.offsetWidth;
    const start = Number(star.dataset.angle);
    const path = [];
    const labels = [];
    for (let degree = 0; degree <= 360; degree += 4) {
      const { x, y, dx, dy } = starPosition(bounds, start + degree, nameWidth);
      path.push({ transform: translate(x, y) });
      labels.push({ transform: translate(dx, dy) });
    }
    const timing = { duration, iterations: Infinity };
    animations.push(
      star.animate(path, timing),
      name.animate(labels, timing),
      trail.animate([{ transform: `rotate(${start + 90}deg)` }, { transform: `rotate(${start + 450}deg)` }], timing)
    );
  }
  for (const animation of animations) animation.currentTime = elapsed;
  return animations;
}

export default function TechOrbit() {
  const { activeSignal, signalInteraction } = useSignalInteraction();
  const orbit = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = orbit.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let animations: Animation[] = [];
    const canHover = window.matchMedia("(hover: hover)");
    const playback = () => {
      const paused = reduced.matches || document.hidden ||
        root.querySelector(":focus-visible") || (canHover.matches && root.matches(":hover"));
      for (const animation of animations) {
        if (paused) animation.pause();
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
    root.querySelectorAll(".globe-tech-name").forEach((name) => observer.observe(name));
    const events = ["pointerenter", "pointerleave", "focusin", "focusout"];
    events.forEach((event) => root.addEventListener(event, playback));
    document.addEventListener("visibilitychange", playback);
    reduced.addEventListener("change", playback);
    return () => {
      observer.disconnect();
      animations.forEach((a) => a.cancel());
      events.forEach((event) => root.removeEventListener(event, playback));
      document.removeEventListener("visibilitychange", playback);
      reduced.removeEventListener("change", playback);
    };
  }, []);

  return (
    <div ref={orbit} className={styles.orbit}>
      {stars.map(({ label, code, channel, angle, color }) => (
        <div
          key={code}
          data-angle={angle}
          style={{ color }}
          className={`${styles.star} globe-tech-label ${signals.label} ${signals[channel]}`}
          tabIndex={0}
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
          <i aria-hidden="true" className={styles.spark} />
          <span className="globe-tech-name">{label}</span>
          <span className="globe-tech-telemetry" aria-hidden="true">
            <span>Stack detected</span>
            <strong><i />{code} · Active</strong>
          </span>
        </div>
      ))}
    </div>
  );
}
