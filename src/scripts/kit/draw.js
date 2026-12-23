const DISPLAY = "'Big Shoulders Display Variable','Arial Narrow',sans-serif";
const TEXT = "'Space Grotesk Variable',system-ui,sans-serif";
const CAP = 0.8;

let ruler;

export function measure(text, weight) {
  ruler ??= document.createElement("canvas").getContext("2d");
  ruler.font = `${weight} 100px ${DISPLAY}`;
  return ruler.measureText(text).width / 100;
}

export const safe = (text) => text.replace(/[&<>"]/g, (sign) => `&#${sign.charCodeAt(0)};`);

export const rect = (x, y, width, height, fill) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}"/>`;

export function small(text, x, y, { size = 14, fill, anchor = "start", weight = 600, turn = 0 }) {
  const place = turn ? `transform="translate(${x} ${y}) rotate(${turn})"` : `x="${x}" y="${y}"`;
  return `<text ${place} font-family="${TEXT}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${safe(text)}</text>`;
}

export function big(text, x, y, size, { fill, weight = 900, anchor = "start", extra = "" }) {
  return `<text x="${x}" y="${y}" font-family="${DISPLAY}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" ${extra}>${safe(text)}</text>`;
}

export function stretched(text, x, y, width, height, { fill, weight = 900, extra = "", widest = Infinity }) {
  const accent = /[À-Ý]/.test(text) ? 0.2 : 0;
  const size = (height * (1 - accent)) / CAP;
  const natural = measure(text, weight) * size;
  const scale = Math.min(width / natural, widest);
  const left = x + (width - natural * scale) / 2;
  return `<g transform="translate(${left.toFixed(1)} ${y + height}) scale(${scale.toFixed(4)} 1)" ${extra}>${big(text, 0, 0, size, { fill, weight })}</g>`;
}

export function fitted(text, x, y, width, height, options) {
  const { weight = 900 } = options;
  const size = Math.min(height / CAP, width / measure(text, weight));
  return big(text, x, y + size * CAP, size, options);
}

export function lines(text, limit = 9) {
  const rows = [];
  text.split(/\s+/).forEach((word) => {
    const last = rows.at(-1);
    if (last && last.length + word.length < limit) rows[rows.length - 1] = `${last} ${word}`;
    else rows.push(word);
  });
  return rows;
}

export function block(rows, x, y, width, height, options) {
  const gap = height * 0.05;
  const step = (height - gap * (rows.length - 1)) / rows.length;
  return rows.map((row, index) => stretched(row, x, y + index * (step + gap), width, step, options)).join("");
}

export function dice(name) {
  let seed = [...name].reduce((sum, letter) => (sum * 31 + letter.codePointAt(0)) >>> 0, 7);
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SHAPES = [
  (c) => `<path d="M0 0H100A100 100 0 0 1 0 100Z" fill="${c}"/>`,
  (c) => `<path d="M0 0H100A50 50 0 0 1 0 0Z" fill="${c}"/><path d="M0 50H100A50 50 0 0 1 0 50Z" fill="${c}"/>`,
  (c) => `<circle cx="50" cy="50" r="50" fill="${c}"/>`,
  (c, b) => [100, 75, 50, 25].map((r, i) => `<path d="M0 0H${r}A${r} ${r} 0 0 1 0 ${r}Z" fill="${i % 2 ? b : c}"/>`).join(""),
  (c) => [0, 25, 50, 75].map((y) => `<rect y="${y}" width="100" height="12.5" fill="${c}"/>`).join(""),
  (c) => `<path d="M0 0H100L0 100Z" fill="${c}"/>`,
  (c, b) => `<circle cx="50" cy="50" r="50" fill="${c}"/><circle cx="50" cy="50" r="20" fill="${b}"/>`,
  (c) => `<path d="M50 0 61 32 85 15 73 42 100 50 73 58 85 85 61 68 50 100 39 68 15 85 27 58 0 50 27 42 15 15 39 32Z" fill="${c}"/>`,
];

export function motif(roll, x, y, columns, rows, side, colours) {
  let art = "";
  let previous = -1;
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const ground = Math.floor(roll() * colours.length);
      const ink = (ground + 1 + Math.floor(roll() * (colours.length - 1))) % colours.length;
      let shape = Math.floor(roll() * SHAPES.length);
      if (shape === previous) shape = (shape + 1) % SHAPES.length;
      previous = shape;
      const turn = Math.floor(roll() * 4) * 90;
      art += `<g transform="translate(${x + column * side} ${y + row * side}) scale(${side / 100})"><rect width="100.6" height="100.6" fill="${colours[ground]}"/><g transform="rotate(${turn} 50 50)">${SHAPES[shape](colours[ink], colours[ground])}</g></g>`;
    }
  }
  return art;
}

export const sheet = (width, height, art, label, style = "") =>
  `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${safe(label)}" class="${style}">${art}</svg>`;
