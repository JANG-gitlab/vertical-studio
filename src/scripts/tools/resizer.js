import gsap from "gsap";

const root = document.querySelector("[data-resizer]");
const room = root.querySelector(".resizer__room");
const screen = root.querySelector(".resizer__screen");
const handle = root.querySelector("[data-handle]");
const frame = root.querySelector("iframe");
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const state = { width: 0 };
let grab = null;

const smallest = () => Math.min(300, room.clientWidth * 0.62);
const largest = () => room.clientWidth - handle.offsetWidth;

function apply(width) {
  state.width = gsap.utils.clamp(smallest(), largest(), width);
  screen.style.width = `${state.width}px`;
  handle.setAttribute("aria-valuemin", Math.round(smallest()));
  handle.setAttribute("aria-valuemax", Math.round(largest()));
  handle.setAttribute("aria-valuenow", Math.round(state.width));
}

handle.addEventListener("pointerdown", (event) => {
  gsap.killTweensOf(state);
  handle.setPointerCapture(event.pointerId);
  grab = event.clientX - state.width;
});
handle.addEventListener("pointermove", (event) => {
  if (grab !== null) apply(event.clientX - grab);
});
["pointerup", "pointercancel"].forEach((type) =>
  handle.addEventListener(type, () => {
    grab = null;
  }),
);
handle.addEventListener("keydown", (event) => {
  const direction = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
  if (!direction) return;
  event.preventDefault();
  gsap.killTweensOf(state);
  apply(state.width + direction * 40);
});
function cutLinks() {
  frame.contentDocument.addEventListener(
    "click",
    (event) => {
      if (event.target.closest("a")) event.preventDefault();
    },
    true,
  );
}

frame.addEventListener("load", cutLinks);
cutLinks();
window.addEventListener("resize", () => apply(state.width));

apply(calm ? largest() : smallest());
if (!calm) {
  const seen = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      gsap.to(state, {
        width: smallest() + (largest() - smallest()) * 0.86,
        duration: 1.8,
        ease: "power3.inOut",
        onUpdate: () => apply(state.width),
      });
    },
    { threshold: 0.6 },
  );
  seen.observe(room);
}
