const header = document.querySelector("[data-header]");
const sections = [...document.querySelectorAll("[data-tone]")];
let queued = false;
let last = window.scrollY;

function groundOf(section) {
  for (let element = section; element !== document.body; element = element.parentElement) {
    const { backgroundColor } = getComputedStyle(element);
    if (backgroundColor !== "rgba(0, 0, 0, 0)") return backgroundColor;
  }
  return section.dataset.tone === "blue" ? "var(--bone)" : "transparent";
}

function update() {
  queued = false;
  const line = header.offsetHeight / 2;
  const current = sections.findLast((section) => section.getBoundingClientRect().top <= line);
  if (current) {
    header.dataset.on = current.dataset.tone;
    const bare = window.scrollY < 80 || current.matches("[data-hero]");
    header.style.backgroundColor = bare ? "transparent" : groundOf(current);
  }

  const moved = window.scrollY - last;
  if (Math.abs(moved) < 6) return;
  last = window.scrollY;
  header.classList.toggle("is-away", moved > 0 && last > 80);
}

function queue() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(update);
}

window.addEventListener("scroll", queue, { passive: true });
window.addEventListener("resize", queue);
window.addEventListener("tonechange", queue);
update();
