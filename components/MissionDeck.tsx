import { motion, useReducedMotion, type PanInfo } from "framer-motion";
import { useRef, useState, type MouseEventHandler } from "react";
import type { IconType } from "react-icons";
import { useSignalInteraction, type SignalChannel } from "./ConnectedSignals";
import styles from "./MissionDeck.module.css";
import { swipeStep } from "./swipe";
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
  const [leaving, setLeaving] = useState<{ step: number; x: number } | null>(null);
  const reduce = useReducedMotion();
  const guard = useSwipeGuard();
  const { signalInteraction } = useSignalInteraction();
  const deck = useRef<HTMLDivElement>(null);
  const current = items[index];

  function move(step: number) {
    if (!step || expanded || leaving) return;
    if (deck.current?.querySelector("article:not([inert])")?.contains(document.activeElement)) {
      deck.current.focus({ preventScroll: true });
    }
    const width = deck.current?.clientWidth ?? 0;
    setLeaving({ step, x: reduce ? 0 : -Math.sign(step) * width * 1.15 });
  }

  function advance(step: number) {
    setLeaving(null);
    setIndex((i) => (i + step + items.length) % items.length);
  }

  function endDrag(_: PointerEvent | TouchEvent | MouseEvent, info: PanInfo) {
    move(swipeStep(info));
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
      <div className={styles.stack} {...guard}>
        {items.map((item, i) => {
          const depth = (i - index + items.length) % items.length;
          const front = depth === 0;
          const outgoing = front && leaving;
          const Icon = item.icon;
          return (
            <motion.article
              key={item.number}
              className={styles.card}
              data-channel={item.channel}
              inert={!front}
              aria-label={item.title}
              style={{ zIndex: items.length - depth }}
              initial={false}
              animate={outgoing
                ? { x: outgoing.x, rotate: reduce ? 0 : -12 * Math.sign(outgoing.step), opacity: 0 }
                : { x: 0, y: depth * 10, scale: 1 - depth * 0.047, rotate: 0, opacity: 1 }}
              transition={reduce ? { duration: 0.08 } : outgoing
                ? { duration: 0.24, ease: "easeOut" }
                : { type: "spring", stiffness: 340, damping: 30, x: { duration: 0 }, rotate: { duration: 0 } }}
              onAnimationComplete={(target) => {
                if (outgoing && typeof target === "object" && "opacity" in target && target.opacity === 0) {
                  advance(outgoing.step);
                }
              }}
              drag={front && !expanded && !outgoing ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={reduce ? 0 : 0.85}
              dragMomentum={false}
              whileDrag={reduce ? undefined : { rotate: -5, cursor: "grabbing" }}
              onDragEnd={endDrag}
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
                  onClick={outgoing ? undefined : onOpen}
                  aria-haspopup="dialog"
                  aria-controls="mission-report-dialog"
                  aria-expanded={expanded}
                  className={styles.open}
                >Open mission report</button>
              ) : <p className={styles.copy}>{item.copy}</p>}
            </motion.article>
          );
        })}
      </div>
      <div className={styles.dots}>
        {items.map((item, i) => (
          <button
            key={item.number}
            type="button"
            aria-label={`Show mission ${item.number}: ${item.title}`}
            aria-pressed={index === i}
            onClick={() => move(i - index)}
          />
        ))}
      </div>
      <span className="sr-only" aria-live="polite">{current.number} / {items.length} {current.title}</span>
    </div>
  );
}
