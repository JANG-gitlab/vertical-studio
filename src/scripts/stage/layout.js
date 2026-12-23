export function whenVisible(element) {
  return new Promise((resolve) => {
    new ResizeObserver((_, observer) => {
      if (!element.clientWidth) return;
      observer.disconnect();
      resolve();
    }).observe(element);
  });
}

export const isPortrait = () => window.matchMedia("(max-aspect-ratio: 4/5)").matches;

function mesh(parent, { teeth, angle, ...rest }) {
  const { module } = parent;
  const distance = ((parent.teeth + teeth) * module) / 2;
  const ratio = (-parent.ratio * parent.teeth) / teeth;
  const contact = (angle * Math.PI) / 180;
  const phase =
    contact + Math.PI + Math.PI / teeth + ((contact - parent.phase) * parent.teeth) / teeth;
  return {
    module,
    teeth,
    ratio,
    phase,
    x: parent.x + Math.cos(contact) * distance,
    y: parent.y + Math.sin(contact) * distance,
    ...rest,
  };
}

export function gearTrain(width, height, portrait) {
  const reach = Math.max(width, height);
  const drive = portrait
    ? { x: width * 0.36, y: -height * 0.07, teeth: 36, module: height * 0.0135 }
    : { x: width * 0.3, y: -height * 0.1, teeth: 56, module: height * 0.0205 };
  const first = { ...drive, ratio: 1, phase: 0, spokes: 6, from: [reach, 0] };
  const second = mesh(first, {
    teeth: 22,
    angle: portrait ? 75 : 166,
    spokes: 4,
    from: [0, -reach],
  });
  if (portrait) return [first, second];
  const third = mesh(second, {
    teeth: 38,
    angle: 118,
    spokes: 5,
    from: [-reach, 0],
  });
  return [first, second, third];
}

export function cubeHome(width, height, portrait, foot) {
  const unit = width * 0.2;
  return portrait
    ? { x: width * 0.655, y: Math.min(height * 0.65, height - foot - 28 - unit * 1.7), unit }
    : { x: width * 0.745, y: height * 0.645, unit: Math.min(height * 0.192, width * 0.13) };
}

export function fitTitle(title, width, height, portrait, foot) {
  const { style } = document.documentElement;
  const word = title.querySelector(".hero__word--vertical");
  const gutter = parseFloat(getComputedStyle(title).left);
  style.setProperty("--title-size", "100px");
  const box = word.getBoundingClientRect();
  const available = portrait ? height - foot - 125 : width - gutter * 2;
  const byLength = (available / (portrait ? box.height : box.width)) * 100;
  const byDepth = portrait ? (width - gutter * 2) / 1.5 : (height - foot - 160) / 1.62;
  style.setProperty("--title-size", `${Math.min(byLength, byDepth)}px`);
  style.setProperty("--title-top", portrait ? "64px" : "88px");
}
