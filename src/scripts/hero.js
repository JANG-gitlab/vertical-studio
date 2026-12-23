import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { createCube } from "./stage/cube.js";
import { createMovement } from "./stage/movement.js";
import { createFlash } from "./stage/flash.js";
import { announce } from "./arrival.js";
import { read, write } from "./storage.js";
import { cubeHome, fitTitle, gearTrain, isPortrait, whenVisible } from "./stage/layout.js";

gsap.registerPlugin(ScrollTrigger);

const hero = document.querySelector("[data-hero]");
const title = hero.querySelector("[data-title]");
const foot = hero.querySelector("[data-foot]");
const header = document.querySelector("[data-header]");
const services = document.querySelector("#services");
const BURST_AT = 0.35;
const RETURN_AT = 0.3;
const HELD = 0.5;
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const state = {
  gaps: [1, 1, 1, 1, 1, 1],
  sourcePower: 0,
  spin: -Math.PI * 1.5,
  settle: 0,
  punch: 0,
  engage: 0,
  flood: 0,
  power: 0,
  drive: 0,
  scroll: 0,
  burst: 0,
};
const pointer = { x: 0, y: 0, easedX: 0, easedY: 0 };

const mix = (from, to, amount) => from + (to - from) * amount;

function showServices() {
  const shown = state.burst > 0.85 || window.scrollY > hero.offsetHeight - window.innerHeight;
  if (shown === services.classList.contains("is-here")) return;
  services.classList.toggle("is-here", shown);
  if (shown) announce();
}

window.addEventListener("scroll", showServices, { passive: true });
showServices();

function buildOpening() {
  const vertical = title.querySelectorAll(".hero__word--vertical .hero__letter > span");
  const studio = title.querySelectorAll(".hero__word--studio .hero__letter > span");
  const hidden = isPortrait() ? { xPercent: -135 } : { yPercent: 135 };
  const shown = { xPercent: 0, yPercent: 0 };
  const lock = 1.35;

  const timeline = gsap.timeline();
  timeline
    .to(state, { engage: 1, duration: 1.1, ease: "expo.out" }, 0)
    .to(state, { power: 0.55, duration: 1.2, ease: "power1.in" }, 0)
    .to(state, { sourcePower: 1, duration: 0.6, ease: "expo.out" }, 0.05)
    .to(state, { spin: 0, duration: lock, ease: "power2.inOut" }, 0)
    .to(state, { drive: 1.5, duration: lock, ease: "power2.in" }, 0);

  [3, 4, 5, 2, 1, 0].forEach((face, order) => {
    timeline.to(
      state.gaps,
      { [face]: 0, duration: 0.62, ease: "power3.in" },
      lock - 0.62 - (5 - order) * 0.09,
    );
  });

  timeline
    .to(state, { punch: 1, duration: 0.07, ease: "power2.out" }, lock)
    .to(state, { punch: 0, duration: 0.5, ease: "expo.out" }, lock + 0.07)
    .to(state, { power: 1.9, duration: 0.12, ease: "power2.out" }, lock)
    .to(state, { power: 1, duration: 1.3, ease: "power2.out" }, lock + 0.12)
    .to(state, { flood: 1, duration: 1, ease: "power2.inOut" }, lock)
    .to(state, { settle: 1, duration: 0.95, ease: "expo.inOut" }, lock + 0.05)
    .fromTo(vertical, hidden, { ...shown, duration: 0.8, ease: "expo.out", stagger: 0.035 }, lock + 0.3)
    .fromTo(studio, hidden, { ...shown, duration: 0.8, ease: "expo.out", stagger: 0.035 }, lock + 0.42)
    .fromTo(
      title,
      { "--studio-weight": 900 },
      { "--studio-weight": 200, duration: 0.8, ease: "power3.inOut" },
      lock + 0.75,
    )
    .fromTo([header, foot], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, lock + 1.1);
  return timeline;
}

async function start() {
  const stage = hero.querySelector(".hero__stage");
  await whenVisible(stage);
  const portrait = isPortrait();
  const pixelRatio = Math.min(window.devicePixelRatio, portrait ? 1.75 : 1.5);
  const movement = createMovement(hero.querySelector("[data-movement]"), {
    pixelRatio: Math.min(pixelRatio, 1.25),
  });
  const cube = await createCube(hero.querySelector("[data-cube]"), { pixelRatio, haze: [0.72, 0.78, 1] });
  const flash = createFlash(hero.querySelector("[data-flash]"), { pixelRatio: 1 });
  let width = 0;
  let height = 0;
  let home;

  function resize() {
    if (stage.clientWidth === width && Math.abs(stage.clientHeight - height) < 90) return;
    width = stage.clientWidth;
    height = stage.clientHeight;
    const vertical = isPortrait();
    fitTitle(title, width, height, vertical, foot.offsetHeight);
    home = cubeHome(width, height, vertical, foot.offsetHeight);
    movement.resize(width, height, gearTrain(width, height, vertical));
    cube.resize(width, height);
    flash.resize(width, height);
  }

  function render(time) {
    pointer.easedX += (pointer.x - pointer.easedX) * 0.07;
    pointer.easedY += (pointer.y - pointer.easedY) * 0.07;
    const idle = calm ? 0 : time;
    const center = { x: width / 2, y: height / 2, unit: Math.min(width, height) * 0.19 };
    const entry = mix(state.scroll * HELD, 1, state.burst);
    const approach = entry * entry * (3 - 2 * entry);
    const pull = state.settle * (1 - approach);
    const x = mix(center.x, home.x, pull);
    const y = mix(center.y, home.y, pull);
    const unit = mix(center.unit, home.unit, state.settle) * (1 - state.punch * 0.09);

    const lamp = {
      x: x + width * (0.03 + pointer.easedX * 0.1 + Math.sin(idle * 0.23) * 0.035),
      y: y - height * (0.16 - pointer.easedY * 0.1 + Math.cos(idle * 0.31) * 0.03),
    };

    movement.render({
      turn: state.drive + idle * 0.05 + state.scroll * 1.6,
      engage: state.engage,
      floodAmount: state.flood,
      origin: center,
      lamp,
      power: state.power * (portrait ? 0.78 : 1),
    });
    cube.render({
      x,
      y,
      unit: unit * (1 + entry ** 2.4 * 5),
      turnX: pointer.easedY * 0.22 * (1 - approach) - approach * 0.3035,
      turnY: state.spin + pointer.easedX * 0.34 * (1 - approach) + approach * (Math.PI / 2 + 0.6694),
      sourcePower: state.sourcePower,
      gaps: state.gaps,
      sheen: { x: pointer.easedX * 0.4, y: pointer.easedY * 0.4 },
      time: idle,
      glow: state.power * (1 + entry ** 2 * 2.2),
    });
    stage.inert = entry > 0.6;
    const tone = entry > 0.68 ? "blue" : "bone";
    if (hero.dataset.tone !== tone) {
      hero.dataset.tone = tone;
      window.dispatchEvent(new Event("tonechange"));
    }
    flash.render({ x, y, progress: entry, time: idle });
  }

  resize();
  window.addEventListener("resize", resize);

  const opening = buildOpening().pause();
  if (calm) {
    opening.progress(1);
    render(0);
    window.addEventListener("resize", () => render(0));
    announce();
    return;
  }

  if (read("opened")) opening.timeScale(2.5);
  write("opened", "1");
  opening.progress(1);
  render(0);
  opening.progress(0);
  render(0);
  requestAnimationFrame(() => requestAnimationFrame(() => opening.play()));

  gsap.to(state, {
    scroll: 1,
    ease: "none",
    scrollTrigger: { trigger: hero, start: "top top", end: () => `+=${height * BURST_AT}`, scrub: 0.4, invalidateOnRefresh: true },
  });
  let burst = false;
  const follow = () => {
    const place = window.scrollY / height;
    const wanted = place > (burst ? RETURN_AT : BURST_AT);
    if (wanted !== burst) {
      burst = wanted;
      gsap.to(state, { burst: burst ? 1 : 0, duration: burst ? 0.8 : 0.5, ease: "power1.inOut", overwrite: "auto", onUpdate: showServices });
    }
  };
  window.addEventListener("scroll", follow, { passive: true });
  follow();
  services.addEventListener("focusin", () => {
    if (!burst) services.scrollIntoView();
  });
  window.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    pointer.x = (event.clientX / width) * 2 - 1;
    pointer.y = (event.clientY / height) * 2 - 1;
  });
  ["wheel", "touchmove", "keydown"].forEach((type) =>
    window.addEventListener(type, () => opening.timeScale(4), { once: true, passive: true }),
  );

  const visibility = ScrollTrigger.create({ trigger: hero, start: "top bottom", end: "bottom top" });
  let asleep = false;
  gsap.ticker.add((time) => {
    const covered = state.burst === 1;
    if (!(covered && asleep) && (visibility.isActive || window.scrollY === 0)) render(time);
    asleep = covered;
  });

  if (import.meta.env.DEV) window.heroStage = { opening, state, render };
}

document.fonts
  .load('900 100px "Big Shoulders Display Variable"')
  .then(start)
  .catch((error) => {
    console.error(error);
    document.documentElement.classList.add("no-webgl");
    announce();
  });
