const LIGHT = 200;
const HEAVY = 900;
const mouse = window.matchMedia("(hover: hover)").matches;
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

document.querySelectorAll("[data-weight]").forEach((block) => {
  const letters = [...block.querySelectorAll("i")];
  const state = letters.map(() => ({ weight: HEAVY, goal: HEAVY }));
  let running = false;

  function step() {
    let moving = false;
    letters.forEach((letter, index) => {
      const entry = state[index];
      const gap = entry.goal - entry.weight;
      if (Math.abs(gap) < 1) return;
      entry.weight += gap * 0.16;
      letter.style.fontWeight = Math.round(entry.weight);
      moving = true;
    });
    running = moving;
    if (moving) requestAnimationFrame(step);
  }

  function aim(goalOf) {
    letters.forEach((letter, index) => {
      state[index].goal = goalOf(letter, index);
    });
    if (running) return;
    running = true;
    requestAnimationFrame(step);
  }

  if (calm) return;
  if (mouse) {
    block.addEventListener("pointermove", (event) =>
      aim((letter) => {
        const box = letter.getBoundingClientRect();
        const distance = Math.hypot(event.clientX - (box.left + box.width / 2), event.clientY - (box.top + box.height / 2));
        const near = Math.min(1, distance / (box.height * 1.1));
        return LIGHT + (HEAVY - LIGHT) * near;
      }),
    );
    block.addEventListener("pointerleave", () => aim(() => HEAVY));
    return;
  }

  window.addEventListener(
    "scroll",
    () => {
      const box = block.getBoundingClientRect();
      if (box.bottom < 0 || box.top > innerHeight) return;
      const sweep = (1 - box.top / innerHeight) * letters.length * 1.3;
      aim((_, index) => LIGHT + (HEAVY - LIGHT) * Math.min(1, Math.abs(index - sweep) / 4));
    },
    { passive: true },
  );
});
