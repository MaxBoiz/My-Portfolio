import { animate, motion, useMotionValue, useReducedMotion, useTransform, type PanInfo } from "framer-motion";
import { useLayoutEffect, useRef, useState, type MouseEventHandler } from "react";
import type { IconType } from "react-icons";
import { useSignalInteraction, type SignalChannel } from "./ConnectedSignals";
import styles from "./MissionDeck.module.css";
import { deckAutoStep, deckStep, swipeStep } from "./swipe";
import { useSwipeGuard } from "./useSwipeGuard";

type Mission = {
  number: string;
  label: string;
  channel: SignalChannel;
  title: string;
  copy: string;
  tags: string[];
  featured: boolean;
  icon: IconType;
};

type DeckProps = {
  items: Mission[];
  expanded: boolean;
  onOpen: MouseEventHandler<HTMLButtonElement>;
};

export default function MissionDeck({ items, expanded, onOpen }: DeckProps) {
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState(1);
  const settling = useRef(false);
  // A finger can stay down after the next card has moved to the front.
  const panCommitted = useRef(false);
  const width = useRef(1);
  const reduce = useReducedMotion();
  const guard = useSwipeGuard();
  const { signalInteraction } = useSignalInteraction();
  const deck = useRef<HTMLDivElement>(null);
  const current = items[index];

  // One motion value drives the whole stack. No competing drag snap-back
  // or React state updates on each frame of a swipe.
  const offset = useMotionValue(0);
  const progress = useTransform(offset, (x) => Math.min(1, Math.abs(x) / width.current));
  const rotate = useTransform(offset, (x) => 6 * x / width.current);
  const opacity = useTransform(progress, [0, 0.55, 1], [1, 1, 0]);
  const lift = useTransform(progress, [0, 0.88], [10, 0]);
  const scale = useTransform(progress, [0, 0.88], [0.953, 1]);
  const backLift = useTransform(lift, (y) => y + 10);
  const backScale = useTransform(scale, (s) => s - 0.047);

  useLayoutEffect(() => {
    offset.jump(0);
    settling.current = false;
    return () => offset.stop();
  }, [index, offset]);

  function move(direction: number, velocity = 0) {
    if (!direction || expanded || settling.current) return;
    if (deck.current?.querySelector("article:not([inert])")?.contains(document.activeElement)) {
      deck.current.focus({ preventScroll: true });
    }
    const next = (index + direction + items.length) % items.length;
    if (reduce) {
      setIndex(next);
      return;
    }
    settling.current = true;
    setStep(Math.sign(direction));
    width.current = deck.current?.clientWidth || 1;
    const target = -Math.sign(direction) * width.current * 1.08;
    const distance = Math.abs(target - offset.get());
    animate(offset, target, {
      duration: Math.max(0.12, Math.min(0.32, distance / Math.max(width.current * 3, Math.abs(velocity)))),
      ease: [0.22, 0.61, 0.36, 1],
      onComplete: () => setIndex(next),
    });
  }

  function pan(_: PointerEvent, { offset: delta, velocity }: PanInfo) {
    if (panCommitted.current || expanded || settling.current || Math.abs(delta.x) <= Math.abs(delta.y)) return;
    const autoStep = deckAutoStep(delta, width.current);
    if (!reduce) {
      const direction = delta.x < 0 ? 1 : -1;
      if (!autoStep && direction !== step) setStep(direction);
      offset.set(Math.max(-width.current, Math.min(width.current, delta.x)));
    }
    if (autoStep) {
      panCommitted.current = true;
      move(autoStep, velocity.x);
    }
  }

  function endPan(event: PointerEvent, info: PanInfo) {
    if (panCommitted.current || settling.current || expanded) return;
    const direction = event.type === "pointercancel" ? 0 : swipeStep(info);
    if (direction) move(direction, info.velocity.x);
    else if (offset.get()) animate(offset, 0, { type: "spring", stiffness: 410, damping: 36 });
  }

  return (
    <div
      id="mission-deck"
      ref={deck}
      className={styles.deck}
      role="region"
      aria-roledescription="carousel"
      aria-label="Missions"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        move(event.key === "ArrowRight" ? 1 : -1);
      }}
    >
      <motion.div
        className={styles.stack}
        {...guard}
        onPanStart={() => {
          panCommitted.current = false;
          if (settling.current || expanded) return;
          width.current = deck.current?.clientWidth || 1;
          offset.stop();
        }}
        onPan={pan}
        onPanEnd={endPan}
      >
        {items.map((item, i) => {
          const depth = ((i - index) * step + items.length) % items.length;
          const front = depth === 0;
          const Icon = item.icon;
          return (
            <motion.article
              key={item.number}
              className={styles.card}
              data-channel={item.channel}
              inert={!front}
              aria-label={item.title}
              style={{
                zIndex: items.length - depth,
                x: front ? offset : 0,
                rotate: front ? rotate : 0,
                opacity: front ? opacity : 1,
                y: front ? 0 : depth === 1 ? lift : backLift,
                scale: front ? 1 : depth === 1 ? scale : backScale,
              }}
              {...signalInteraction(item.channel, "deck-" + item.channel)}
            >
              <div className={styles.top}>
                <span>Mission / {item.number}</span>
                <span><Icon aria-hidden="true" /></span>
              </div>
              <div className={styles.art} aria-hidden="true" />
              <p className={styles.kicker}>{item.label}</p>
              <h3>{item.title}</h3>
              <div className={styles.tags}>
                {item.tags.map((tag) => <span key={tag}>{tag}</span>)}
              </div>
              {item.featured ? (
                <button
                  data-report-trigger
                  type="button"
                  onClick={(event) => { if (!settling.current) onOpen(event); }}
                  aria-haspopup="dialog"
                  aria-controls="mission-report-dialog"
                  aria-expanded={expanded}
                  className={styles.open}
                >Open mission report</button>
              ) : <p className={styles.copy}>{item.copy}</p>}
            </motion.article>
          );
        })}
      </motion.div>
      <div className={styles.dots}>
        {items.map((item, i) => (
          <button
            key={item.number}
            type="button"
            aria-label={`Show mission ${item.number}: ${item.title}`}
            aria-pressed={index === i}
            onClick={() => move(deckStep(index, i, items.length))}
          />
        ))}
      </div>
      <span className="sr-only" aria-live="polite">{current.number} / {items.length} {current.title}</span>
    </div>
  );
}
