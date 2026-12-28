import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const source = readFileSync(new URL("../components/mission-report-sequence.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;

function loadSwipe() {
  const swipe = readFileSync(new URL("../components/swipe.ts", import.meta.url), "utf8");
  const exports = {};
  runInNewContext(ts.transpileModule(swipe, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText, { exports });
  return exports;
}

test("deck commits a horizontal drag at 70% in either direction before release", () => {
  const { deckAutoStep } = loadSwipe();
  for (const width of [280, 343, 440]) {
    const threshold = width * 0.7;
    for (const direction of [-1, 1]) {
      const x = -direction * threshold;
      assert.equal(deckAutoStep({ x: x + direction, y: 0 }, width), 0);
      assert.equal(deckAutoStep({ x, y: 16 }, width), direction);
      assert.equal(deckAutoStep({ x: x * 1.3, y: 0 }, width), direction);
      assert.equal(deckAutoStep({ x, y: width }, width), 0);
    }
  }
});

test("horizontal swipes navigate, vertical scrolls and small taps do not", () => {
  const exports = loadSwipe();
  const move = (x, y, speed = 0) => exports.swipeStep({ offset: { x, y }, velocity: { x: speed } });
  assert.equal(move(-60, 4), 1);
  assert.equal(move(88, -18), -1);
  assert.equal(move(-20, 0, -600), 1);
  assert.equal(move(-51, 110, -500), 0);
  assert.equal(move(6, 0, 900), 0);
  assert.equal(move(26, 2, 18), 0);
  for (let from = 0; from < 3; from++) {
    for (let to = 0; to < 3; to++) {
      const step = exports.deckStep(from, to, 3);
      assert.ok(Math.abs(step) <= 1);
      assert.equal((from + step + 3) % 3, to);
    }
  }
});

test("technology names stay clear of the zoomed globe across a complete orbit", () => {
  const orbit = readFileSync(new URL("../components/orbit.ts", import.meta.url), "utf8");
  const exports = {};
  runInNewContext(ts.transpileModule(orbit, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText, { exports });

  // Viewport, available stage width, canvas, font and longest label in CSS pixels.
  for (const [viewport, width, canvas, font, longest] of [
    [320, 273, 218, 10, 56], [390, 343, 274, 11, 64], [640, 545, 500, 16, 94],
    [768, 673, 500, 18, 106], [1024, 398, 398, 13, 76], [1280, 482, 482, 14.5, 86],
    [1440, 543, 500, 18, 106], [1586, 561, 530, 18, 106],
  ]) {
    const bounds = exports.orbitBounds(width, viewport);
    for (let degree = 0; degree < 360; degree++) {
      for (const name of [longest, longest * 0.7, longest * 0.4]) {
        const { x, y, dx, dy } = exports.starPosition(bounds, degree, name);
        const context = `${viewport}px at ${degree} degrees`;
        const half = name / 2;
        assert.ok(x + dx - half >= -bounds.left - 0.01, context);
        assert.ok(x + dx + half <= bounds.right + 0.01, context);
        const distance = (a, b) => Math.hypot(Math.max(0, Math.abs(a) - half), Math.max(0, Math.abs(b) - font / 2));
        assert.ok(distance(x + dx, y + dy) > canvas * 0.387, context);
        assert.ok(distance(dx, dy) >= 4, context);
      }
    }
  }
});

// Test sequence timing and cancellation without WebGL, a browser or real delays.
function fixture() {
  let time = 0;
  let nextId = 0;
  const pending = new Map();
  const animations = [];
  const schedule = (callback, delay = 0) => {
    const id = ++nextId;
    pending.set(id, { at: time + delay, callback });
    return id;
  };
  const cancel = (id) => pending.delete(id);

  class Element {
    constructor(rect = { left: 0, top: 0, width: 456, height: 464 }) {
      this.rect = rect;
      this.style = {};
      this.dataset = {};
      this.children = [];
      this.selectors = new Map();
      const classes = new Set();
      this.classList = { add: (...items) => items.forEach(item => classes.add(item)), remove: (...items) => items.forEach(item => classes.delete(item)) };
    }
    querySelector(selector) {
      if (!this.selectors.has(selector)) this.selectors.set(selector, new Element());
      return this.selectors.get(selector);
    }
    querySelectorAll() { return tiles; }
    getBoundingClientRect() { return this.rect; }
    setAttribute() {}
    replaceChildren() { this.children = []; }
    appendChild(child) { this.children.push(child); }
    getAnimations() { return animations; }
    animate(frames, options) {
      const animation = { target: this, frames, options, cancelled: false, cancel() { this.cancelled = true; } };
      animations.push(animation);
      return animation;
    }
  }

  const card = new Element();
  const exports = {};
  const styles = { isSuccess: "isSuccess", particle: "particle" };
  runInNewContext(compiled, {
    exports,
    require: (name) => {
      assert.ok(name.endsWith(".module.css"));
      return { default: styles };
    },
    document: { createElement: () => new Element() },
    performance: { now: () => time },
    setTimeout: schedule,
    clearTimeout: cancel,
    requestAnimationFrame: (callback) => schedule(() => callback(time), 16),
    cancelAnimationFrame: cancel,
  });

  card.querySelector("[data-vault-digits]").rect = { left: 0, top: 220, width: 255, height: 66 };
  const tiles = Array.from(exports.missionCode, (letter, index) => {
    const tile = new Element({ left: index * 66, top: 220, width: 57, height: 66 });
    tile.firstElementChild = new Element();
    tile.firstElementChild.textContent = letter;
    return tile;
  });
  return {
    card, tiles, animations, pending,
    run: exports.runMissionReportSequence,
    advance(duration) {
      const end = time + duration;
      let steps = 0;
      while (pending.size) {
        const [id, task] = [...pending].sort((a, b) => a[1].at - b[1].at)[0];
        if (task.at > end) break;
        assert.ok(++steps < 10000, "Animation must not leave an unbounded render loop");
        time = task.at;
        pending.delete(id);
        task.callback();
      }
      time = end;
    },
  };
}

test("normal mission sequence shows TEST and completes exactly once", () => {
  const f = fixture();
  let completed = 0;
  const cleanup = f.run(f.card, () => completed++);
  f.advance(10000);
  assert.deepEqual(f.tiles.map(tile => tile.firstElementChild.textContent), ["T", "E", "S", "T"]);
  assert.equal(completed, 1);
  assert.ok(f.animations.length > 0);
  assert.equal(f.pending.size, 0);
  cleanup();
  assert.ok(f.animations.every(animation => animation.cancelled));
});

test("TEST letters fade in without moving before the spiral", () => {
  const f = fixture();
  const cleanup = f.run(f.card, () => {});
  f.advance(1799);
  for (const [i, tile] of f.tiles.entries()) {
    const reveal = f.animations.find(a => a.target === tile.firstElementChild);
    assert.equal(reveal.options.delay, (i + 1) * 420);
    assert.deepEqual(Array.from(reveal.frames, frame => ({ ...frame })), [{ opacity: 0 }, { opacity: 1 }]);
    assert.ok(!f.animations.some(a => a.target === tile));
  }
  cleanup();
});

test("the same four TEST tiles spiral into the center", () => {
  const f = fixture();
  const cleanup = f.run(f.card, () => {});
  f.advance(1800);
  for (const [i, tile] of f.tiles.entries()) {
    const spiral = f.animations.find(a => a.target === tile);
    assert.equal(spiral.options.duration, 1550);
    assert.ok(spiral.frames.every(frame => !("filter" in frame)));
    assert.equal(spiral.frames[0].opacity, 1);
    const last = spiral.frames.at(-1);
    assert.equal(last.opacity, 0);
    assert.ok(last.transform.startsWith(`translate3d(${99 - i * 66}px,0,0)`));
  }
  cleanup();
});

test("closing during the spiral cancels frames, timers and completion", () => {
  const f = fixture();
  let completed = 0;
  const cleanup = f.run(f.card, () => completed++);
  f.advance(2200);
  assert.ok(f.animations.length > 0);
  cleanup();
  f.advance(10000);
  assert.equal(completed, 0);
  assert.equal(f.pending.size, 0);
  assert.ok(f.animations.every(animation => animation.cancelled));
});

