import { lines } from "../kit/draw.js";

const root = document.querySelector("[data-names]");
const input = root.querySelector("input");
const ring = root.querySelector("svg");
const stack = root.querySelector(".names__poster--stack");
const fallback = input.defaultValue;

function fill(element) {
  const box = element.parentElement;
  const limit = { width: box.clientWidth * 0.88, height: box.clientHeight * 0.86 };
  element.style.transform = `translate(-50%, -50%) scale(${limit.width / element.offsetWidth}, ${limit.height / element.offsetHeight})`;
}

function drawRing(name) {
  const letters = [...name.toUpperCase()];
  const phrase = Array.from({ length: Math.max(1, Math.round(18 / (letters.length + 1))) }, () => [...letters, " "]).flat();
  ring.replaceChildren(
    ...phrase.map((letter, index) => {
      const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
      text.textContent = letter;
      text.setAttribute("transform", `rotate(${(index / phrase.length) * 360} 200 200) translate(200 118)`);
      return text;
    }),
  );
  const initial = document.createElementNS("http://www.w3.org/2000/svg", "text");
  initial.textContent = letters[0];
  initial.setAttribute("class", "names__initial");
  initial.setAttribute("x", 200);
  initial.setAttribute("y", 262);
  ring.append(initial);
}

function drawStack(name) {
  stack.replaceChildren(
    ...[200, 400, 650, 900].map((weight) => {
      const line = document.createElement("span");
      line.textContent = name;
      line.style.fontWeight = weight;
      return line;
    }),
  );
  const widest = Math.max(...[...stack.children].map((line) => line.offsetWidth));
  const size = parseFloat(getComputedStyle(stack).fontSize);
  stack.style.fontSize = `${Math.min((size * stack.clientWidth * 0.88) / widest, stack.clientHeight * 0.29)}px`;
}

function update() {
  const name = input.value.trim() || fallback;
  root.querySelectorAll("[data-name]").forEach((element) => {
    const rows = lines(name, 14);
    element.textContent = rows.join("\n");
    element.style.lineHeight = rows.length > 1 ? 0.98 : "";
    fill(element);
  });
  drawRing(name);
  drawStack(name);
}

input.addEventListener("input", update);
input.addEventListener("click", () => {
  if (input.value === fallback) input.select();
});
window.addEventListener("resize", update);
document.fonts.load('900 40px "Big Shoulders Display Variable"').then(update);
