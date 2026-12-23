import gsap from "gsap";
import { createCube } from "../stage/cube.js";
import { erase, read, write } from "../storage.js";
import { findAnswer } from "./answers.js";
import { createVoice } from "./voice.js";

const LOGO_UNITS = 2.75;
const READ_TIME = 1600;
const small = window.matchMedia("(max-width: 640px)");
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const guide = document.querySelector("[data-guide]");
const { lines, hello, unknown, contact, answers } = JSON.parse(guide.dataset.guide);
const header = document.querySelector("[data-header]");
const logo = header.querySelector(".logo");
const panel = guide.querySelector(".guide__panel");
const body = guide.querySelector(".guide__body");
const asked = guide.querySelector(".guide__question");
const speech = guide.querySelector(".guide__speech");
const go = guide.querySelector(".guide__go");
const talk = guide.querySelector(".guide__talk");
const asks = guide.querySelector(".guide__asks");
const form = guide.querySelector("form");
const button = guide.querySelector(".guide__cube");
const canvas = button.querySelector("canvas");
const voice = createVoice(guide.querySelector(".guide__voice"));
const hero = document.querySelector("[data-hero]");
const lastService = document.querySelector("[data-service=automation]");
const obstacles = [...document.querySelectorAll("main a, main button, main input, main select, main textarea, .closing a, [data-stage]")];
const grounds = [...document.querySelectorAll("[data-tone]")];
const places = [...document.querySelectorAll("[data-say]")];

const pose = { turn: 0, tilt: 0, talk: 0 };
const pointer = { x: 0, y: 0, easedX: 0, easedY: 0 };
const said = new Set();
let cube;
let size = 0;
let topic;
let present = false;
let moving = false;
let silence = 0;
let noted = 0;
let frame = 0;

const remember = (key) => write(`guide-${key}`, "1");
const recalls = (key) => read(`guide-${key}`) === "1";

function draw(now) {
  const time = now / 1000;
  pointer.easedX += (pointer.x - pointer.easedX) * 0.08;
  pointer.easedY += (pointer.y - pointer.easedY) * 0.08;
  cube?.render({
    x: size / 2,
    y: size / 2 + Math.sin(time * 1.7) * 2,
    unit: size * 0.16,
    turnX: pose.tilt + pointer.easedY * 0.35 + Math.sin(time * 9) * 0.05 * pose.talk,
    turnY: pose.turn + pointer.easedX * 0.55 + Math.sin(time * 5.5) * 0.09 * pose.talk,
    sourcePower: 0.9,
    gaps: Array(6).fill(pose.talk * (0.03 + 0.025 * Math.sin(time * 12))),
    sheen: { x: 0, y: 0 },
    time,
    glow: 1 + pose.talk * 0.5,
  });
  if (!panel.hidden) voice.draw(time, pose.talk);
}

function loop(now) {
  draw(now);
  frame = requestAnimationFrame(loop);
}

function setTone() {
  const { top, height } = button.getBoundingClientRect();
  const line = top + height / 2;
  const ground = grounds.findLast((section) => {
    const box = section.getBoundingClientRect();
    return box.top <= line && box.bottom > line;
  });
  const tone = ground?.dataset.tone ?? "blue";
  if (guide.dataset.on === tone) return;
  guide.dataset.on = tone;
  voice.fit();
}

function hush() {
  clearTimeout(silence);
  clearTimeout(noted);
  panel.hidden = true;
  talk.hidden = true;
  guide.classList.remove("is-brief");
  button.setAttribute("aria-expanded", "false");
}

function say(text, { href, question = "", lasts } = {}) {
  clearTimeout(silence);
  guide.classList.toggle("is-brief", Boolean(lasts));
  asked.textContent = question;
  asked.hidden = !question;
  const words = text.split(" ");
  speech.replaceChildren(
    ...words.flatMap((word, index) => {
      const span = document.createElement("span");
      span.textContent = word;
      span.style.animationDelay = `${index * 55}ms`;
      return [span, " "];
    }),
  );
  go.hidden = !href || href === window.location.pathname;
  if (href) go.href = href;
  panel.hidden = false;
  body.scrollTop = 0;
  voice.fit();
  gsap.killTweensOf(pose, "talk");
  if (!calm) {
    gsap.timeline().to(pose, { talk: 1, duration: 0.25 }).to(pose, { talk: 0, duration: 0.7 }, words.length * 0.055 + 0.3);
  } else voice.draw(0, 0);
  if (lasts) silence = setTimeout(hush, 1800 + words.length * 260);
}

function offer(current) {
  const others = answers.filter(({ ask }) => ask && ask !== current).slice(0, 4);
  asks.replaceChildren(
    ...others.map(({ ask }) => {
      const item = document.createElement("li");
      const choice = document.createElement("button");
      choice.type = "button";
      choice.className = "link";
      choice.textContent = ask;
      choice.addEventListener("click", () => reply(ask));
      item.append(choice);
      return item;
    }),
  );
}

function reply(question) {
  const answer = answers.find(({ ask }) => ask === question) ?? findAnswer(question, answers);
  say(answer?.text ?? unknown, { question, href: answer ? answer.href : contact });
  offer(answer?.ask);
}

function converse() {
  if (!talk.hidden) {
    hush();
    return;
  }
  topic = undefined;
  erase("guide-quiet");
  say(hello);
  offer();
  talk.hidden = false;
  button.setAttribute("aria-expanded", "true");
}

function overlaps(area, element) {
  const box = element.getBoundingClientRect();
  return box.width > 0 && box.left < area.right && box.right > area.left && box.top < area.bottom && box.bottom > area.top;
}

function covers() {
  const { left, bottom } = button.getBoundingClientRect();
  const width = small.matches ? left - 12 : 390;
  const area = { left: left - width, right: left, top: bottom - 140, bottom };
  return obstacles.some((element) => overlaps(area, element));
}

function inReach(place) {
  const target = place.querySelector("input[type=range], [data-handle], [data-tear]");
  if (!target) return true;
  const { top, bottom } = target.getBoundingClientRect();
  return top > 0 && bottom < window.innerHeight;
}

function comment() {
  if (!present || moving || !talk.hidden || recalls("quiet")) return;
  const middle = window.innerHeight * 0.55;
  const place = places.findLast((section) => {
    const box = section.getBoundingClientRect();
    return box.top <= middle && box.bottom > middle;
  });
  const key = place?.dataset.say;
  if (topic && key !== topic) {
    topic = undefined;
    hush();
  }
  if (topic) {
    if (!panel.hidden && covers()) hush();
    return;
  }
  if (!key || said.has(key) || recalls(`said-${key}`) || (small.matches && said.size)) return;
  if (!inReach(place) || covers()) return;
  say(lines[key], { lasts: true });
  topic = key;
  noted = setTimeout(() => {
    said.add(key);
    remember(`said-${key}`);
  }, READ_TIME);
}

function leaveLogo() {
  present = true;
  guide.hidden = false;
  setTone();
  cancelAnimationFrame(frame);
  if (calm) draw(0);
  else frame = requestAnimationFrame(loop);

  if (calm || recalls("met")) {
    comment();
    return;
  }
  remember("met");
  moving = true;
  header.classList.add("is-calling");
  const from = logo.getBoundingClientRect();
  const to = button.getBoundingClientRect();
  const scale = from.width / (size * 0.16 * LOGO_UNITS);
  const start = {
    x: from.left + from.width / 2 - to.left - to.width / 2,
    y: from.top + from.height / 2 - to.top - to.height / 2,
  };
  gsap
    .timeline({
      onComplete() {
        moving = false;
        gsap.set(button, { clearProps: "transform" });
        header.classList.remove("is-calling");
        comment();
      },
    })
    .set(button, { x: start.x, y: start.y, scale })
    .set(logo, { autoAlpha: 0 })
    .to(button, { y: start.y + 26, scale: scale * 1.35, duration: 0.45, ease: "back.out(2.5)" }, 0.1)
    .to(button, { x: 0, duration: 1.15, ease: "power2.inOut" }, 0.6)
    .to(button, { y: 0, scale: 1, duration: 1.15, ease: "back.inOut(1.25)" }, 0.6)
    .fromTo(pose, { turn: 0 }, { turn: Math.PI * 2, duration: 1.4, ease: "power3.inOut" }, 0.5)
    .set(logo, { autoAlpha: 1 }, 1.5)
    .fromTo(logo, { clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)", duration: 0.5, ease: "power2.out", clearProps: "clipPath" }, 1.5);
}

function goHome() {
  if (moving) return;
  present = false;
  hush();
  guide.hidden = true;
  cancelAnimationFrame(frame);
}

function update() {
  const past = !hero || lastService.getBoundingClientRect().top < window.innerHeight * -0.6;
  if (past && !present) leaveLogo();
  else if (!past && present) goHome();
  if (!present) return;
  setTone();
  comment();
}

async function start() {
  hush();
  guide.hidden = false;
  size = canvas.clientWidth;
  guide.hidden = true;
  try {
    cube = await createCube(canvas, { pixelRatio: Math.min(window.devicePixelRatio, 2) });
    cube.resize(size, size);
    draw(0);
    button.classList.add("is-alive");
  } catch {
    canvas.remove();
  }

  button.addEventListener("click", converse);
  guide.querySelector(".guide__close").addEventListener("click", () => {
    remember("quiet");
    hush();
    button.focus({ preventScroll: true });
  });
  window.addEventListener("keydown", ({ key }) => {
    if (key !== "Escape" || panel.hidden) return;
    const inside = guide.contains(document.activeElement);
    hush();
    if (inside) button.focus({ preventScroll: true });
  });
  document.addEventListener("pointerdown", ({ target }) => {
    if (!talk.hidden && !guide.contains(target)) hush();
  });
  go.addEventListener("click", hush);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const question = form.question.value.trim();
    if (!question) return;
    form.reset();
    reply(question);
  });
  window.addEventListener("pointermove", ({ clientX, clientY, pointerType }) => {
    if (pointerType !== "mouse" || !present || calm) return;
    pointer.x = clientX / window.innerWidth - 0.85;
    pointer.y = clientY / window.innerHeight - 0.85;
  });

  let queued = false;
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      update();
    });
  };
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  setTimeout(update, hero || recalls("met") ? 0 : 1100);
}

if (window.self === window.top) start();
