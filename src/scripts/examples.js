import "./kit/index.js";

const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

document.querySelectorAll("[data-choices]").forEach((group) => {
  const root = group.parentElement;
  const buttons = [...group.children];

  function choose(index) {
    buttons.forEach((button, place) => button.setAttribute("aria-pressed", place === index));
    root.dataset.choice = index;
    root.querySelectorAll("[data-answer]").forEach((answer, place) => {
      answer.hidden = place !== index;
    });
    if (root.dataset.booking) {
      root.querySelector("b").textContent = root.dataset.booking.replace("{slot}", buttons[index].textContent);
    }
  }

  buttons.forEach((button, index) => button.addEventListener("click", () => choose(index)));
  if (root.dataset.choice) choose(Number(root.dataset.choice));
});

if (!calm) {
  document.querySelectorAll("[data-sequence]").forEach((sequence) => {
    sequence.classList.add("is-waiting");
    new IntersectionObserver(([entry]) => entry.isIntersecting && sequence.classList.remove("is-waiting"), { threshold: 0.45 }).observe(sequence);
  });
}

document.querySelectorAll("[data-clock]").forEach((clock) => {
  const show = () => {
    const now = new Date();
    const open = now.getHours() >= 9 && now.getHours() < 19;
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const [hour, half] = [now.getHours() % 12 || 12, now.getHours() < 12 ? "am" : "pm"];
    clock.querySelector("time").textContent = document.documentElement.lang === "fr" ? `${now.getHours()} h ${minutes}` : `${hour}:${minutes} ${half}`;
    clock.querySelector("[data-clock-state]").textContent = open ? clock.dataset.open : clock.dataset.closed;
  };
  show();
  setInterval(show, 15000);
});

document.querySelectorAll("[data-track]").forEach((track) => {
  const bars = [...track.querySelectorAll("i")];
  const slider = track.querySelector("input");
  const time = track.querySelector("[data-track-time]");
  const show = () => {
    const place = slider.value / 100;
    const seconds = Math.round(place * track.dataset.length);
    bars.forEach((bar, index) => bar.classList.toggle("is-played", index / bars.length < place));
    time.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  };
  slider.addEventListener("input", show);
  show();
});

document.querySelectorAll("[data-solid]").forEach((solid) => {
  const slider = solid.querySelector("input");
  const turn = () => solid.style.setProperty("--turn", `${slider.value}deg`);
  slider.addEventListener("input", turn);
  turn();
});
