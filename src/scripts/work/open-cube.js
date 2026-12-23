import { createCube } from "../stage/cube.js";
import { isPortrait } from "../stage/layout.js";
import { whileVisible } from "../visible.js";

const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

async function start(article) {
  const canvas = article.querySelector("canvas");
  const slider = article.querySelector("input");
  const cube = await createCube(canvas, { pixelRatio: Math.min(window.devicePixelRatio, 1.5) });
  const pointer = { x: 0, y: 0 };
  let opening = 0;
  let turn = 0;

  const resize = () => cube.resize(canvas.clientWidth, canvas.clientHeight);
  resize();
  window.addEventListener("resize", resize);

  canvas.addEventListener("pointermove", (event) => {
    pointer.x = (event.offsetX / canvas.clientWidth) * 2 - 1;
    pointer.y = (event.offsetY / canvas.clientHeight) * 2 - 1;
  });

  whileVisible(article, (time) => {
    const { clientWidth: width, clientHeight: height } = canvas;
    const portrait = isPortrait();
    opening += (slider.value / 100 - opening) * 0.09;
    turn += (pointer.x * 0.5 - turn) * 0.06;
    cube.render({
      x: width * (portrait ? 0.5 : 0.68),
      y: height * (portrait ? 0.3 : 0.5),
      unit: Math.min(height * 0.2, width * (portrait ? 0.21 : 0.13)) * (1 - opening * 0.32),
      turnX: pointer.y * 0.2,
      turnY: turn + opening * 0.9 + (calm ? 0 : Math.sin(time * 0.3) * 0.12),
      sourcePower: 1.1,
      gaps: Array(6).fill(opening * 0.16),
      sheen: { x: 0, y: 0 },
      time: calm ? 0 : time,
      glow: 1 + opening * 0.4,
    });
  });
}

document.querySelectorAll("[data-open-cube]").forEach((article) => {
  const near = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      start(article).catch(() => article.remove());
    },
    { rootMargin: "100% 0px" },
  );
  near.observe(article);
});
