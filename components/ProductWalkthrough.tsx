import { motion } from "framer-motion";
import { useState } from "react";
import { swipeStep } from "./swipe";
import { useSwipeGuard } from "./useSwipeGuard";
import styles from "./ProductWalkthrough.module.css";

const models = [
  { name: "VF 8", color: "Pearl white", body: "SUV", paint: "#eef1f5" },
  { name: "VF 9", color: "Midnight blue", body: "SUV", paint: "#264974" },
];

const steps = [
  { label: "Browse", title: "Browse cars", copy: "Pick a model to explore." },
  { label: "Compare", title: "Compare models", copy: "Select a car to see its details." },
  { label: "View details", title: "Model details", copy: "Switch models to see another finish." },
];

export default function ProductWalkthrough() {
  const [step, setStep] = useState(0);
  const [model, setModel] = useState(0);
  const guard = useSwipeGuard();
  const active = models[model];
  const current = steps[step];
  const compare = step === 1;
  const details = step === 2;

  function navigate(next: number) {
    setStep(Math.min(steps.length - 1, Math.max(0, next)));
  }

  return (
    <motion.section
      className={styles.tour}
      aria-label="Product walkthrough demo"
      {...guard}
      onPanEnd={(event, info) => {
        if (event.type !== "pointercancel") navigate(step + swipeStep(info));
      }}
      onKeyDown={(event) => {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        event.preventDefault();
        navigate(step + (event.key === "ArrowRight" ? 1 : -1));
      }}
    >
      <div className={styles.guide}>
        <p className="mission-report-label">Product walkthrough <span>Demo</span></p>
        <div aria-live="polite">
          <h3 key={current.title}>{current.title}</h3>
          <p className={styles.copy}>{current.copy}</p>
        </div>
        <div className={styles.steps} role="group" aria-label="Walkthrough steps">
          {steps.map(({ label }, i) => (
            <button key={label} type="button" aria-pressed={step === i} onClick={() => navigate(i)}>
              <span aria-hidden="true">0{i + 1}</span>{label}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.phone}>
        <div className={styles.screen}>
          <h4 key={step}>{compare ? "Compare" : details ? active.name : "Explore"}</h4>
          <div className={styles.content} data-compare={compare}>
            {models.map((car, i) => (
              <button
                key={car.name}
                type="button"
                className={styles.model}
                aria-label={`Select ${car.name}`}
                aria-pressed={model === i}
                onClick={() => setModel(i)}
              >
                {car.name}
                {compare && <span className={styles.car} data-model={i} />}
              </button>
            ))}
            {!compare && (
              <div className={styles.feature}>
                <div className={styles.preview} role="img" aria-label={active.color + " " + active.name}>
                  {models.map((car, i) => (
                    <span key={car.name} className={styles.car} data-model={i} data-active={model === i} />
                  ))}
                </div>
                {details ? (
                  <dl>
                    <div><dt>Body</dt><dd>{active.body}</dd></div>
                    <div><dt>Finish</dt><dd>{active.color}</dd></div>
                  </dl>
                ) : <p><i style={{ background: active.paint }} />{active.color}</p>}
              </div>
            )}
          </div>
          <button className={styles.action} type="button" onClick={() => navigate((step + 1) % steps.length)}>
            {details ? "Back to browse" : steps[step + 1].label}
          </button>
        </div>
      </div>
    </motion.section>
  );
}
