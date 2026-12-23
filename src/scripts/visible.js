export function whileVisible(element, draw) {
  let frame = 0;
  const loop = (time) => {
    draw(time / 1000);
    frame = requestAnimationFrame(loop);
  };
  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry.isIntersecting) frame = requestAnimationFrame(loop);
  }).observe(element);
}
