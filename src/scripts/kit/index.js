import { PALETTES, board, feed, flyer, poster, ticket, wall } from "./sheets.js";

const nameField = document.querySelector("#brand-name");
const kits = Object.fromEntries([...document.querySelectorAll("[data-kit]")].map((element) => [element.dataset.kit, element]));

if (kits.print) {
  const formats = [poster, flyer, ticket];
  const state = { palette: 0, format: 2 };
  const terms = Object.fromEntries(Object.entries(kits).map(([id, kit]) => [id, JSON.parse(kit.dataset.terms)]));
  const stage = (id) => kits[id].querySelector("[data-stage]");
  const message = kits.social.querySelector("input");
  const calendar = kits.launch.querySelector("input");
  const tear = kits.print.querySelector("[data-tear]");
  const name = () => nameField.value.trim() || nameField.defaultValue;
  const palette = () => PALETTES[state.palette];

  const draw = {
    identity: () => {
      stage("identity").innerHTML = board(name(), terms.identity, palette());
    },
    print: () => {
      stage("print").innerHTML = formats[state.format](name(), terms.print, palette());
      tear.hidden = state.format !== 2;
    },
    social: () => {
      stage("social").innerHTML = feed(name(), message.value, terms.social, palette());
    },
    launch: () => {
      const days = Number(calendar.value);
      const [, step] = terms.launch.steps.findLast(([limit]) => days <= limit);
      stage("launch").innerHTML = wall(name(), { ...terms.print, ...terms.launch }, days, palette());
      kits.launch.querySelector("[data-count]").textContent = days ? `${days} ${terms.launch.days}` : terms.launch.open;
      kits.launch.querySelector("[data-step]").textContent = step;
    },
  };
  const near = new Set();
  const late = new Set(Object.keys(draw));
  const section = document.querySelector(".offers");
  const drawAll = () => {
    const { main, dark, light } = palette();
    section.style.setProperty("--blue", main);
    section.style.setProperty("--night", dark);
    section.style.setProperty("--bone", light);
    late.clear();
    Object.keys(draw).forEach((id) => (near.has(id) ? draw[id]() : late.add(id)));
  };
  const watcher = new IntersectionObserver(
    (entries) =>
      entries.forEach(({ target, isIntersecting }) => {
        const id = target.dataset.kit;
        if (!isIntersecting) near.delete(id);
        else {
          near.add(id);
          if (late.delete(id)) draw[id]();
        }
      }),
    { rootMargin: "60% 0px" },
  );

  const choose = (id, apply) =>
    kits[id].querySelector("[data-choices]").addEventListener("click", ({ currentTarget, target }) => {
      const index = [...currentTarget.children].indexOf(target);
      if (index >= 0) apply(index);
    });
  choose("identity", (index) => {
    state.palette = index;
    drawAll();
  });
  choose("print", (index) => {
    state.format = index;
    draw.print();
  });

  const rip = () => stage("print").querySelector(".ticket")?.classList.toggle("is-torn");
  tear.addEventListener("click", rip);
  stage("print").addEventListener("click", rip);
  message.addEventListener("input", draw.social);
  message.addEventListener("click", () => {
    if (message.value === message.defaultValue) message.select();
  });
  calendar.addEventListener("input", draw.launch);
  nameField.addEventListener("input", drawAll);
  document.fonts.load('900 40px "Big Shoulders Display Variable"').then(() => {
    drawAll();
    Object.values(kits).forEach((kit) => watcher.observe(kit));
    Object.keys(draw).forEach((id, index) => setTimeout(() => late.delete(id) && draw[id](), 200 * (index + 1)));
  });
}
