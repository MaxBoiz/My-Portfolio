import styles from "./MissionReportSequence.module.css";

export const missionCode = "TEST";

// The sequence is decorative and does not perform authentication or a download.
export function runMissionReportSequence(card: HTMLElement, onComplete: () => void) {
  function required<T extends Element>(selector: string): T {
    const element = card.querySelector<T>(selector);
    if (!element) throw new Error("Missing mission sequence element: " + selector);
    return element;
  }

  const entryStage = required<HTMLElement>("[data-vault-entry]");
  const tiles = [...card.querySelectorAll<HTMLElement>("[data-vault-digit]")];
  const row = required<HTMLElement>("[data-vault-digits]");
  const cardFooter = required<HTMLElement>("[data-vault-footer]");
  const progressValue = required<SVGCircleElement>("[data-vault-progress-value]");
  const progressNumber = required<HTMLElement>("[data-vault-progress-number]");
  const progressShell = required<HTMLElement>("[data-vault-progress]");
  const successOrb = required<HTMLElement>("[data-vault-success-orb]");
  const verifyStage = required<HTMLElement>("[data-vault-verify]");
  const successStage = required<HTMLElement>("[data-vault-success]");
  const particles = required<HTMLElement>("[data-vault-particles]");
  const CIRCUMFERENCE = 2 * Math.PI * 47;
  let state: 'entry' | 'scatter' | 'verifying' | 'success' | 'cancelled' = 'entry';
  let timers: ReturnType<typeof setTimeout>[] = [];
  let animationFrame = 0;
  let activeAnimations: Animation[] = [];

  function later(fn: () => void, delay: number) {
    const id = setTimeout(fn, delay);
    timers.push(id);
    return id;
  }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function stopAnimations() {
    activeAnimations.forEach(a => { try { a.cancel(); } catch {} });
    activeAnimations = [];
    cancelAnimationFrame(animationFrame);
  }
  function play(el: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
    const a = el.animate(frames, { fill: 'forwards', ...options });
    activeAnimations.push(a);
    return a;
  }
  function beginVerification() {
    if (state !== 'entry') return;
    state = 'scatter';

    // Measure the stationary row once. Keep the same tiles for the entire spiral.
    const bounds = row.getBoundingClientRect();
    const rects = tiles.map(tile => tile.getBoundingClientRect());
    const duration = 1550;
    tiles.forEach((tile, index) => {
      const rect = rects[index];
      const center = bounds.left + bounds.width / 2 - (rect.left + rect.width / 2);
      const x = index % 2 ? 38 : -38;
      const y = index < 2 ? -24 : 24;
      const sign = index % 2 ? -1 : 1;

      // Matching transform lists let the browser interpolate the arc itself.
      // The second rotation controls the tile's own spin independently.
      function pose(dx: number, angle: number, radius: number, spin: number, scale: number) {
        return [
          `translate3d(${dx}px,0,0) rotate(${angle}deg)`,
          `translate3d(${x * radius}px,${y * radius}px,0)`,
          `rotate(${sign * spin - angle}deg) scale(${scale})`,
        ].join(" ");
      }

      play(tile, [
        { offset: 0, transform: pose(0, 0, 0, 0, 1), opacity: 1, easing: 'cubic-bezier(.42,0,.58,1)' },
        { offset: .36, transform: pose(center, 0, 1, 18, .98), opacity: 1, easing: 'cubic-bezier(.38,0,.62,.68)' },
        { offset: .84, transform: pose(center, 279, .52, 210, .78), opacity: 1, easing: 'cubic-bezier(.33,.32,.65,1)' },
        { offset: 1, transform: pose(center, 369, 0, 270, .14), opacity: 0 },
      ], { duration });
    });

    play(cardFooter,
      [{opacity:1, transform:'translateY(0)'},{opacity:.42, transform:'translateY(2px)'}],
      { duration:500, easing:'cubic-bezier(.22,.8,.2,1)' }
    );
    later(showVerifyStage, duration);
  }

  function showVerifyStage() {
    if (state !== 'scatter') return;
    state = 'verifying';
    verifyStage.style.visibility = 'visible';
    verifyStage.setAttribute('aria-hidden','false');

    // Cross-fade headings instead of snapping visibility.
    play(entryStage.querySelector<HTMLElement>('[data-vault-copy]')!,
      [{opacity:1, transform:'translateY(0) scale(1)'},{opacity:0, transform:'translateY(-4px) scale(.992)'}],
      {duration:240,easing:'cubic-bezier(.4,0,.6,1)'}
    );
    play(verifyStage,
      [{opacity:0},{opacity:1}],
      {duration:320,easing:'ease-out'}
    );
    play(verifyStage.querySelector<HTMLElement>('[data-vault-copy]')!,
      [{opacity:0, transform:'translateY(4px)'},{opacity:1, transform:'translateY(0)'}],
      {duration:420,easing:'cubic-bezier(.16,1,.3,1)'}
    );
    play(progressShell,
      [{opacity:0, transform:'translate3d(-50%,6px,0) scale(.88)'},{opacity:1, transform:'translate3d(-50%,0,0) scale(1)'}],
      {duration:460,easing:'cubic-bezier(.16,1,.3,1)',delay:70}
    );

    later(runProgress, 120);
  }

  function setProgress(value: number) {
    const bounded = Math.max(0, Math.min(100, value));
    progressNumber.textContent = String(Math.round(bounded));
    progressValue.style.strokeDashoffset = String(CIRCUMFERENCE * (1 - bounded/100));
  }

  function runProgress() {
    if (state !== 'verifying') return;
    const start = performance.now();
    const duration = 1780;

    // The video moves quickly at first and naturally settles near 99.
    function progressCurve(t: number) {
      const fast = 1 - Math.exp(-4.9*t);
      return Math.min(99, fast*102.2);
    }

    function frame(now: number) {
      if (state !== 'verifying') return;
      const t = Math.min(1,(now-start)/duration);
      setProgress(progressCurve(t));
      if (t < 1) animationFrame = requestAnimationFrame(frame);
      else {
        setProgress(99);
        later(showVerificationPulse, 120);
      }
    }
    animationFrame = requestAnimationFrame(frame);
  }

  function showVerificationPulse() {
    if (state !== 'verifying') return;

    play(progressShell,
      [
        {opacity:1, transform:'translate3d(-50%,0,0) scale(1)', filter:'blur(0px)'},
        {opacity:.12, transform:'translate3d(-50%,0,0) scale(.72)', filter:'blur(1px)'},
        {opacity:0, transform:'translate3d(-50%,0,0) scale(.52)', filter:'blur(2px)'}
      ],
      {duration:300,easing:'cubic-bezier(.4,0,1,1)'}
    );

    play(successOrb,
      [
        {opacity:0, transform:'scale(.16)', filter:'blur(3px)'},
        {opacity:1, transform:'scale(1.18)', filter:'blur(0px)', offset:.72},
        {opacity:1, transform:'scale(1)', filter:'blur(0px)'}
      ],
      {duration:560,easing:'cubic-bezier(.16,1,.3,1)',delay:70}
    );
    play(successOrb.querySelector<HTMLElement>('[data-vault-check]')!,
      [{opacity:0, transform:'scale(.55)'},{opacity:1, transform:'scale(1)'}],
      {duration:300,easing:'cubic-bezier(.16,1,.3,1)',delay:270}
    );

    later(showSuccess, 430);
  }

  function showSuccess() {
    if (state !== 'verifying') return;
    state = 'success';
    card.classList.add(styles.isSuccess);
    successStage.style.visibility = 'visible';
    successStage.setAttribute('aria-hidden','false');

    buildParticles();

    play(verifyStage.querySelector<HTMLElement>('[data-vault-copy]')!,
      [{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-3px)'}],
      {duration:200,easing:'ease-in'}
    );
    play(verifyStage,
      [{opacity:1},{opacity:0}],
      {duration:240,easing:'ease-in'}
    );
    play(successStage,
      [{opacity:0},{opacity:1}],
      {duration:330,easing:'ease-out',delay:80}
    );
    play(successStage.querySelector<HTMLElement>('[data-vault-copy]')!,
      [{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],
      {duration:430,easing:'cubic-bezier(.16,1,.3,1)',delay:80}
    );
    play(successStage.querySelector<HTMLElement>('[data-vault-success-core]')!,
      [
        {opacity:0,transform:'scale(.52)'},
        {opacity:1,transform:'scale(1.09)',offset:.72},
        {opacity:1,transform:'scale(1)'}
      ],
      {duration:560,easing:'cubic-bezier(.16,1,.3,1)',delay:170}
    );
    play(successStage.querySelector<HTMLElement>('[data-vault-pill]')!,
      [{opacity:0,transform:'translate3d(-50%,7px,0)'},{opacity:1,transform:'translate3d(-50%,0,0)'}],
      {duration:400,easing:'cubic-bezier(.16,1,.3,1)',delay:500}
    );
    play(cardFooter,[{opacity:.42},{opacity:0}],{duration:250,easing:'ease-out'});
    later(onComplete, 1700);
  }

  function buildParticles() {
    particles.replaceChildren();
    const points = [
      [8,18,-10,-20],[18,52,-18,8],[24,82,-20,22],[35,30,-12,-25],
      [39,72,-6,22],[47,11,0,-26],[52,89,0,27],[61,24,10,-22],
      [65,73,12,21],[74,44,17,-4],[82,18,18,-18],[89,68,22,14],
      [12,66,-17,15],[30,49,-13,1],[70,57,14,5],[92,34,22,-9]
    ];
    points.forEach(([x,y,dx,dy],index) => {
      const dot = document.createElement('i');
      dot.className = styles.particle;
      dot.style.left = `${x}%`;
      dot.style.top = `${y}%`;
      particles.appendChild(dot);
      play(dot,
        [
          {opacity:0,transform:'translate3d(0,7px,0) scale(.45)'},
          {opacity:.72,transform:`translate3d(${dx*.25}px,${dy*.25}px,0) scale(1)`,offset:.22},
          {opacity:0,transform:`translate3d(${dx}px,${dy}px,0) scale(.15)`}
        ],
        {duration:920+index*8,easing:'cubic-bezier(.2,.75,.25,1)',delay:170+index*24}
      );
    });
  }


  const interval = 420;
  const revealDuration = 120;
  tiles.forEach((tile, index) => {
    // Keep the glyph stationary until the whole tile starts to spiral.
    play(tile.firstElementChild!, [
      { opacity: 0 },
      { opacity: 1 },
    ], { delay: (index + 1) * interval, duration: revealDuration, easing: 'ease-out' });
  });
  later(beginVerification, tiles.length * interval + revealDuration);

  return () => {
    state = "cancelled";
    clearTimers();
    stopAnimations();
    card.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
    card.classList.remove(styles.isSuccess);
    particles.replaceChildren();
    verifyStage.style.visibility = "hidden";
    successStage.style.visibility = "hidden";
    verifyStage.setAttribute("aria-hidden", "true");
    successStage.setAttribute("aria-hidden", "true");
    setProgress(0);
  };
}
