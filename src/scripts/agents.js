import { arrival } from "./arrival.js";
import { whenVisible } from "./stage/layout.js";

const PACE = 1.15;
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const clamp = (t) => Math.min(1, Math.max(0, t));
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const land = (t) => 1 - (1 - t) ** 3;
const mix = (a, b, t) => a + (b - a) * t;
const during = (time, start, length) => clamp((time - start) / length);

function openStage(item) {
  const panel = item.querySelector(".services__panel");
  const layer = panel.querySelector("[data-agent]");
  const cursor = layer.querySelector(".agent__cursor");
  const label = cursor.querySelector("span");
  const line = panel.querySelector(".services__line");
  const rest = [panel.querySelector(".services__see"), ...panel.querySelectorAll(".services__offers > div")];

  return {
    panel,
    line,
    rest,
    words: JSON.parse(layer.dataset.agent),
    frame: layer.querySelector(".agent__frame"),
    locate(element) {
      const origin = panel.getBoundingClientRect();
      const { left, top, width, height } = element.getBoundingClientRect();
      return { left: left - origin.left, top: top - origin.top, width, height };
    },
    point(x, y, text) {
      cursor.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      cursor.classList.toggle("is-flipped", x > panel.offsetWidth * 0.7);
      if (label.textContent !== text) label.textContent = text;
    },
    show(visible) {
      cursor.classList.toggle("is-here", visible);
    },
    reveal(time, start) {
      rest.forEach((element, index) => {
        const shown = land(during(time, start + index * 90, 320));
        element.style.opacity = shown;
        element.style.translate = `0 ${(1 - shown) * 18}px`;
      });
    },
    clear() {
      rest.forEach((element) => {
        element.style.opacity = "";
        element.style.translate = "";
      });
      cursor.classList.remove("is-here");
    },
  };
}

function outline(line) {
  const wire = line.cloneNode(true);
  wire.classList.add("services__wire");
  wire.setAttribute("aria-hidden", "true");
  line.before(wire);
  return wire;
}

function draw(stage) {
  const { line, words } = stage;
  const wire = outline(line);
  let box;
  let start;

  return {
    length: 2700,
    measure() {
      box = stage.locate(line);
      start = { x: stage.panel.offsetWidth * 0.85, y: stage.panel.offsetHeight };
    },
    render(time) {
      const arrive = ease(during(time, 0, 380));
      const trace = during(time, 380, 1000);
      const fill = ease(during(time, 1420, 620));
      const wave = 0.5 - 0.42 * Math.cos(trace * Math.PI * 14);
      const level = box.top + box.height * (1 - fill);

      wire.style.clipPath = `inset(-10% ${100 - trace * 100}% -10% 0)`;
      line.style.clipPath = `inset(${110 - fill * 120}% 0 -10% 0)`;
      if (time < 1420) {
        stage.point(mix(start.x, box.left + box.width * trace, arrive), mix(start.y, box.top + box.height * wave, arrive), words.sketch);
      } else stage.point(box.left + box.width, level, words.ink);
      stage.show(time > 0 && time < 2150);
      stage.reveal(time, 1900);
    },
    finish() {
      wire.remove();
      line.style.clipPath = "";
    },
  };
}

function build(stage) {
  const { line, frame } = stage;
  const wire = outline(line);
  const code = `<h2>${line.textContent.trim()}</h2>`;
  let box;
  let start;

  return {
    length: 2800,
    measure() {
      box = stage.locate(line);
      start = { x: stage.panel.offsetWidth * 0.85, y: stage.panel.offsetHeight };
    },
    render(time) {
      const arrive = ease(during(time, 0, 380));
      const pull = ease(during(time, 380, 620));
      const typed = during(time, 1060, 480);
      const paint = ease(during(time, 1560, 520));
      const width = box.width * pull;
      const height = box.height * pull;

      frame.style.transform = `translate3d(${box.left}px, ${box.top}px, 0)`;
      frame.style.width = `${width}px`;
      frame.style.height = `${height}px`;
      frame.classList.toggle("is-here", pull > 0 && paint < 1);
      wire.style.clipPath = `inset(0 ${100 - pull * 100}% ${100 - pull * 100}% 0)`;
      line.style.clipPath = `inset(-10% ${100 - paint * 100}% -10% 0)`;

      if (time < 1060) {
        stage.point(mix(start.x, box.left + width, arrive), mix(start.y, box.top + height, arrive), `${Math.round(width)} × ${Math.round(height)}`);
      } else {
        stage.point(time < 1560 ? box.left + box.width : box.left + box.width * paint, box.top + box.height, code.slice(0, Math.max(1, Math.round(typed * code.length))));
      }
      stage.show(time > 0 && time < 2250);
      stage.reveal(time, 1960);
    },
    finish() {
      wire.remove();
      line.style.clipPath = "";
      frame.classList.remove("is-here");
    },
  };
}

function automate(stage) {
  const { words } = stage;
  const word = stage.line.querySelector("b");
  const text = word.textContent;
  const letters = [...text].map((letter) => {
    const span = document.createElement("span");
    span.textContent = letter;
    return span;
  });
  word.replaceChildren(...letters);
  const steps = [];
  let clock = 200;
  letters.forEach((_, index) => {
    const travel = Math.max(240, 620 * 0.78 ** index);
    steps.push({ start: clock, travel });
    clock += index === 0 ? travel + 160 : Math.max(55, travel * 0.62 ** index);
  });
  const done = steps.at(-1).start + steps.at(-1).travel;
  let homes;
  let start;

  return {
    length: done + 1100,
    measure() {
      homes = letters.map(stage.locate);
      start = { x: stage.panel.offsetWidth * 0.8, y: stage.panel.offsetHeight };
    },
    render(time) {
      letters.forEach((letter, index) => {
        const { start: begin, travel } = steps[index];
        const moved = ease(during(time, begin, travel));
        const { left, top } = homes[index];
        const lift = Math.sin(moved * Math.PI) * homes[index].height * 0.25;
        letter.style.transform = moved < 1 ? `translate3d(${(start.x - left) * (1 - moved)}px, ${(start.y - top) * (1 - moved) - lift}px, 0)` : "";
        letter.style.opacity = time > begin ? 1 : 0;
      });
      const [first] = homes;
      const carry = ease(during(time, steps[0].start, steps[0].travel));
      const away = ease(during(time, steps[1].start - 120, 420));
      const last = homes.at(-1);
      const held = { x: mix(start.x, first.left, carry) + first.width * 0.6, y: mix(start.y, first.top, carry) + first.height * 0.8 };
      const aside = { x: Math.min(last.left + last.width, stage.panel.offsetWidth - 40), y: last.top + last.height };
      stage.point(mix(held.x, aside.x, away), mix(held.y, aside.y, away), away > 0 ? words.alone : words.hand);
      stage.show(time > 0 && time < done + 700);
      stage.reveal(time, done - 80);
    },
    finish() {
      word.textContent = text;
    },
  };
}

function prepare(name, create) {
  const item = document.querySelector(`[data-service="${name}"]`);
  const stage = openStage(item);
  const scene = create(stage);
  const { innerWidth } = window;
  let started = 0;
  let over = false;
  scene.measure();
  scene.render(0);

  const stop = () => {
    if (over) return;
    over = true;
    watcher.disconnect();
    scene.finish();
    stage.clear();
  };
  const tick = (now) => {
    if (over) return;
    const time = Math.max(0, now - started) * PACE;
    if (time >= scene.length || item.getBoundingClientRect().bottom < window.innerHeight * 0.6) {
      stop();
      return;
    }
    scene.render(time);
    requestAnimationFrame(tick);
  };
  const watcher = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting && !started) {
        started = performance.now();
        requestAnimationFrame(tick);
      } else if (entry.boundingClientRect.bottom < 0) stop();
    },
    { rootMargin: "0px 0px -65% 0px" },
  );
  arrival.then(() => watcher.observe(item));
  item.addEventListener("focusin", stop);
  window.addEventListener("resize", () => {
    if (window.innerWidth !== innerWidth) stop();
  });
}

if (!calm) {
  Promise.all([document.fonts.ready, whenVisible(document.querySelector("#services"))]).then(() => {
    prepare("design", draw);
    prepare("web", build);
    prepare("automation", automate);
  });
}
