"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { preload } from "react-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import type { GlobeMethods } from "react-globe.gl";
import { useConnectedSignals } from "./ConnectedSignals";
import { useSwipeGuard } from "./useSwipeGuard";
import TechOrbit from "./TechOrbit";
import signalStyles from "./ConnectedSignals.module.css";

const Globe = dynamic(() => import("./NightEarth"), { ssr: false });
const nightMap = "/orbit/earth-night.jpg";
const cloudMap = "/orbit/clouds.webp";

const arcsData = [
  { startLat: 48.8566, startLng: 2.3522, endLat: 40.7128, endLng: -74.006 },
  { startLat: 35.6762, startLng: 139.6503, endLat: 51.5074, endLng: -0.1278 },
  { startLat: -33.8688, startLng: 151.2093, endLat: 1.3521, endLng: 103.8198 },
  { startLat: 55.7558, startLng: 37.6176, endLat: 19.076, endLng: 72.8777 },
  { startLat: 37.7749, startLng: -122.4194, endLat: 35.6762, endLng: 139.6503 },
  { startLat: 51.5074, startLng: -0.1278, endLat: -23.5505, endLng: -46.6333 },
];

const vietnamCities = [
  { lat: 21.0285, lng: 105.8542, label: "Hà Nội City - Việt Nam" },
  { lat: 10.8231, lng: 106.6297, label: "Hồ Chí Minh City - Việt Nam" },
];

const pointsData = [
  { lat: 48.8566, lng: 2.3522, label: "Paris" },
  { lat: 40.7128, lng: -74.006, label: "New York" },
  { lat: 35.6762, lng: 139.6503, label: "Tokyo" },
  { lat: 51.5074, lng: -0.1278, label: "London" },
  { lat: -33.8688, lng: 151.2093, label: "Sydney" },
  { lat: 37.7749, lng: -122.4194, label: "San Francisco" },
  { lat: 1.3521, lng: 103.8198, label: "Singapore" },
  { lat: 55.7558, lng: 37.6176, label: "Moscow" },
  ...vietnamCities,
];

const homeView = { lat: 18, lng: 107, altitude: 2.09 };
const arcColor = () => ["rgba(133,185,255,0.09)", "rgba(123,148,255,0.05)"];
const pointColor = (city: typeof pointsData[number]) => vietnamCities.includes(city) ? "#a5fbff" : "#ffe4a6";
const pointRadius = (city: typeof pointsData[number]) => vietnamCities.includes(city) ? 0.72 : 0.18;
// Keep the wave bright as it expands, then fade before the two fronts meet.
const ringColor = () => ["#e0ffff", "#73f5ff", "rgba(50,210,255,0.9)", "rgba(50,165,255,0)"];

export default function GlobeComponent() {
  // Match TextureLoader's anonymous CORS mode so it reuses these requests.
  preload(nightMap, { as: "image", crossOrigin: "anonymous" });
  preload(cloudMap, { as: "image", crossOrigin: "anonymous", fetchPriority: "low" });

  const { activeSignal } = useConnectedSignals();
  const dragGuard = useSwipeGuard();
  const globeRef = useRef<GlobeMethods | undefined>(undefined);

  const canvasSlotRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(0);
  const [ready, setReady] = useState(false);
  const revealFrame = useRef(0);
  const zoomTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isZoomed, setIsZoomed] = useState(false);

  useEffect(() => {
    if (!canvasSlotRef.current) return;

    const observer = new ResizeObserver((entries) => {
      const width = entries[0].contentRect.width;

      const newSize = Math.floor(width);

      if (newSize > 0) setSize(newSize);
    });

    observer.observe(canvasSlotRef.current);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(revealFrame.current);
      if (zoomTimerRef.current) clearTimeout(zoomTimerRef.current);
    };
  }, []);

  const revealGlobe = useCallback(() => {
    // Wait for the first textured WebGL frame before fading out the still.
    revealFrame.current = requestAnimationFrame(() => {
      revealFrame.current = requestAnimationFrame(() => setReady(true));
    });
  }, []);

  // The texture can finish before React attaches the imperative ref.
  // Orbit controls and camera are available as soon as the ref is attached.
  const bindGlobe = useCallback((globe: GlobeMethods | null) => {
    globeRef.current = globe ?? undefined;
    if (!globe) return;
    const controls = globe.controls();
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.25;
    controls.enableZoom = false;
    globe.pointOfView(homeView, 0);
  }, []);

  const handleClick = () => {
    if (!ready || !globeRef.current) return;

    const controls = globeRef.current.controls();
    controls.autoRotate = false;

    const target = isZoomed ? homeView : { lat: 16, lng: 108, altitude: 1.94 };
    globeRef.current.pointOfView(target, 2000);

    if (zoomTimerRef.current) clearTimeout(zoomTimerRef.current);
    zoomTimerRef.current = setTimeout(() => {
      controls.autoRotate = true;
      controls.autoRotateSpeed = 0.25;
    }, 2000);

    setIsZoomed(!isZoomed);
  };

  return (
    <div className="globe-stage relative flex w-full items-center justify-center py-6 sm:min-h-[500px] sm:py-8 lg:absolute lg:inset-y-0 lg:left-0 lg:min-h-0 lg:py-0">
      <div className="globe-aura" aria-hidden="true" />
      <div
        className={`${signalStyles.halo} ${activeSignal ? signalStyles[activeSignal] : ""} absolute aspect-square w-4/5 max-w-[500px] min-[1500px]:max-w-[530px] rounded-full sm:w-full`}
        data-signal-active={activeSignal !== null}
        aria-hidden="true"
      />

      <TechOrbit />

      <div ref={canvasSlotRef} className="relative flex aspect-square w-4/5 max-w-[500px] min-[1500px]:max-w-[530px] items-center justify-center sm:w-full">
        <Image
          src="/orbit/earth-preview.webp"
          alt=""
          width={512}
          height={512}
          unoptimized
          loading="eager"
          fetchPriority="high"
          className={`pointer-events-none absolute z-[1] w-[73.35%] transition-opacity duration-200 ${ready ? "opacity-0" : "opacity-100"}`}
        />
        <div
          {...dragGuard}
          onClick={handleClick}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              handleClick();
            }
          }}
          className="globe-interaction absolute inset-0 flex items-center justify-center overflow-hidden rounded-full aria-disabled:pointer-events-none cursor-pointer"
          role="button"
          tabIndex={ready ? 0 : -1}
          aria-disabled={!ready}
          aria-label={isZoomed ? "Zoom globe out" : "Zoom globe in"}
          aria-pressed={isZoomed}
        >
          <Globe
            globeRef={bindGlobe}
            onGlobeReady={revealGlobe}
            globeImageUrl={nightMap}
            cloudMap={cloudMap}
            width={size}
            height={size}
            backgroundColor="rgba(0,0,0,0)"
            arcsData={arcsData}
            arcColor={arcColor}
            arcDashLength={0.4}
            arcDashGap={0.2}
            arcDashAnimateTime={2000}
            arcStroke={0.12}
            arcAltitude={0.25}
            pointsData={pointsData}
            pointLabel="label"
            pointColor={pointColor}
            pointAltitude={0.01}
            pointRadius={pointRadius}
            pointsMerge={false}
            ringsData={vietnamCities}
            ringColor={ringColor}
            ringMaxRadius={4.6}
            ringPropagationSpeed={2.5}
            ringRepeatPeriod={1100}
          />
        </div>
      </div>
    </div>
  );
}
