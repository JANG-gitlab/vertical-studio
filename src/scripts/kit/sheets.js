import { barcode, readable } from "./barcode.js";
import { big, block, dice, fitted, lines, measure, motif, rect, safe, sheet, small, stretched } from "./draw.js";

export const PALETTES = [
  { main: "#1f1fff", dark: "#0a0a1f", light: "#ebe7dc", spark: "#ff5b2e" },
  { main: "#e0261b", dark: "#1c0a08", light: "#f6e7d3", spark: "#ffb3c7" },
  { main: "#0b6b3f", dark: "#08211a", light: "#eef0d8", spark: "#d8f24a" },
];

export function board(name, terms, { main, dark, light, spark }) {
  const upper = name.toUpperCase();
  const initial = [...upper][0];
  const guide = (d) => `<path d="${d}" fill="none" stroke="${light}" stroke-width="1.2" stroke-dasharray="5 5" opacity=".75"/>`;
  const swatches = [main, dark, light, spark];
  const art = [
    rect(0, 0, 480, 480, main),
    small(terms.build, 24, 36, { fill: light }),
    `<circle cx="240" cy="258" r="176" fill="none" stroke="${light}" stroke-width="1.2" opacity=".75"/>`,
    `<circle cx="240" cy="258" r="124" fill="none" stroke="${light}" stroke-width="1.2" opacity=".75"/>`,
    guide("M0 134H480M0 382H480M116 60V480M364 60V480M64 82L416 434M416 82L64 434M0 258H480M240 60V480"),
    big(initial, 240, 382, 310, { fill: light, anchor: "middle" }),
    `<path d="M440 134V382M434 134H446M434 382H446" stroke="${spark}" stroke-width="2.5" fill="none"/>`,
    small("8X", 430, 236, { fill: spark, anchor: "end", size: 17 }),
    `<path d="M116 446H364M116 440V452M364 440V452" stroke="${spark}" stroke-width="2.5" fill="none"/>`,
    small("8X", 262, 470, { fill: spark, anchor: "middle", size: 17 }),

    rect(480, 0, 520, 250, light),
    small(terms.clear, 504, 36, { fill: dark }),
    `<rect x="560" y="78" width="360" height="126" fill="none" stroke="${main}" stroke-width="1.2" stroke-dasharray="5 5"/>`,
    ...[[560, 78], [890, 78], [560, 174], [890, 174]].map(([x, y]) => `<g fill="${spark}">${rect(x, y, 30, 30, spark)}</g>${small("X", x + 15, y + 21, { fill: dark, anchor: "middle", size: 15 })}`),
    stretched(upper, 590, 108, 300, 66, { fill: main, widest: 1.4 }),

    rect(480, 250, 260, 230, spark),
    small(terms.type, 504, 286, { fill: dark }),
    big("Aa", 500, 438, 140, { fill: dark }),
    big("Aa", 720, 438, 140, { fill: dark, weight: 200, anchor: "end" }),

    rect(740, 250, 260, 230, dark),
    small(terms.sizes, 764, 286, { fill: light }),
    fitted(upper, 764, 312, 212, 52, { fill: light }),
    fitted(upper, 764, 382, 110, 26, { fill: light }),
    fitted(upper, 764, 424, 56, 14, { fill: light }),
    big(initial, 976, 438, 34, { fill: spark, anchor: "end" }),

    ...swatches.flatMap((colour, index) => [
      rect(index * 130, 480, 130, 160, colour),
      small(colour, index * 130 + 16, 622, { fill: index === 2 || index === 3 ? dark : light, size: 15 }),
    ]),
    motif(dice(name), 520, 480, 6, 2, 80, swatches),
  ].join("");
  return sheet(1000, 640, art, `${terms.build}, ${name}`);
}

export function posterArt(name, terms, { main, dark, light, spark }) {
  const rows = lines(name.toUpperCase());
  const height = Math.min(330, 190 + rows.length * 50);
  const top = 800 - height;
  return [
    rect(0, 0, 600, 850, light),
    motif(dice(name), 0, 62, 4, 3, 150, [main, light, spark, dark]),
    motif(dice(`${name}1`), 0, 512, 4, 1, 150, [light, spark]),
    rect(0, 0, 600, 62, light),
    small(terms.day, 24, 39, { fill: dark, size: 18 }),
    small(terms.time, 300, 39, { fill: dark, size: 18, anchor: "middle" }),
    small(terms.price, 576, 39, { fill: dark, size: 18, anchor: "end" }),
    rect(0, 662, 600, 188, light),
    `<g style="mix-blend-mode:multiply">${block(rows, 24, top, 552, height, { fill: main })}</g>`,
    small(terms.presents, 24, 832, { fill: dark, size: 16 }),
    small(terms.admit, 576, 832, { fill: dark, size: 16, anchor: "end" }),
  ].join("");
}

export const poster = (name, terms, palette) => sheet(600, 850, posterArt(name, terms, palette), name, "is-poster");

export function flyer(name, terms, palette) {
  const { main, dark, light, spark } = palette;
  const upper = name.toUpperCase();
  const front = [
    rect(0, 0, 420, 595, dark),
    motif(dice(`${name}2`), 210, 0, 2, 6, 105, [spark, light, main]),
    `<g transform="translate(24 571) rotate(-90)">${block(lines(upper, 14), 0, 0, 547, 152, { fill: light })}</g>`,
  ].join("");
  const back = [
    rect(0, 0, 420, 595, spark),
    small(terms.presents, 24, 42, { fill: dark, size: 16 }),
    fitted(upper, 24, 58, 372, 64, { fill: dark }),
    ...terms.programme.flatMap(([hour, what], index) => {
      const y = 158 + index * 62;
      return [rect(24, y, 372, 2.5, dark), small(hour, 24, y + 38, { fill: dark, size: 17 }), big(what, 130, y + 45, 42, { fill: dark, weight: index === 2 ? 900 : 300 })];
    }),
    rect(24, 406, 372, 2.5, dark),
    big(terms.number, 16, 570, 190, { fill: dark, weight: 900 }),
    big(terms.month, 24 + measure(terms.number, 900) * 190, 570, 58, { fill: dark, weight: 200 }),
    big(terms.time, 396, 570, 58, { fill: dark, anchor: "end" }),
  ].join("");
  return `<div class="flyer">${sheet(420, 595, front, name)}${sheet(420, 595, back, terms.day)}</div>`;
}

function scallops(x, bulge) {
  const step = 380 / 19;
  let path = "";
  for (let index = 0; index < 19; index += 1) {
    path += index % 2 ? `a10 10 0 0 ${bulge} 0 ${-step}` : `v${-step}`;
  }
  return `L${x} 380${path}`;
}

export function ticket(name, terms, { main, dark, light, spark }) {
  const upper = name.toUpperCase();
  const { bars, total } = barcode(name);
  const unit = 316 / total;
  const serial = `N° ${String(Math.floor(dice(name)() * 900000) + 100000)}`;
  const band = `${safe(terms.admit)}  ●  ${safe(name)}  ●  `.repeat(12);
  const body = [
    `<clipPath id="ticket-body"><path d="M0 0H722A18 18 0 0 0 740 18V362A18 18 0 0 0 722 380${scallops(0, 1)}Z"/></clipPath>`,
    `<g clip-path="url(#ticket-body)">`,
    rect(0, 0, 740, 380, light),
    motif(dice(name), 0, 0, 2, 4, 95, [main, light, spark, dark]),
    small(terms.presents, 214, 38, { fill: dark, size: 16 }),
    small(serial, 712, 38, { fill: main, size: 16, anchor: "end" }),
    block(lines(upper, 12), 214, 56, 498, 158, { fill: main }),
    rect(214, 234, 498, 3, dark),
    ...terms.fields.flatMap(([label, value], index) => {
      const x = 214 + index * 128;
      return [
        small(label, x, 260, { fill: dark, size: 14 }),
        big(value, x, 314, 50, { fill: dark, weight: index ? 300 : 900 }),
        index ? rect(x - 14, 246, 1.5, 76, dark) : "",
      ];
    }),
    rect(190, 338, 550, 42, dark),
    `<text x="200" y="365" font-family="'Space Grotesk Variable',sans-serif" font-size="14" font-weight="600" fill="${spark}" xml:space="preserve">${band}</text>`,
    "</g>",
  ].join("");
  const stub = [
    `<clipPath id="ticket-stub"><path d="M758 0H1000V380H758A18 18 0 0 0 740 362V18A18 18 0 0 0 758 0Z"/></clipPath>`,
    `<g clip-path="url(#ticket-stub)">`,
    rect(740, 0, 260, 380, spark),
    rect(876, 0, 124, 380, light),
    ...bars.map(([place, width]) => rect(894, (32 + place * unit).toFixed(2), 76, (width * unit).toFixed(2), dark)),
    small(readable(name), 988, 190, { fill: dark, size: 11, anchor: "middle", turn: 90 }),
    `<g transform="translate(766 356) rotate(-90)">${fitted(upper, 0, 0, 332, 50, { fill: dark })}</g>`,
    `<g transform="translate(836 356) rotate(-90)">${small(`${terms.day}, ${terms.time}`, 0, 12, { fill: dark, size: 16 })}${small(terms.price, 332, 12, { fill: dark, size: 16, anchor: "end" })}</g>`,
    "</g>",
  ].join("");
  return sheet(
    1000,
    380,
    `<g class="ticket__body">${body}</g><g class="ticket__stub">${stub}</g><path class="ticket__holes" d="M740 26V356" stroke="${dark}" stroke-width="3" stroke-dasharray="3 9"/>`,
    `${terms.admit}, ${name}`,
    "ticket",
  );
}

export function feed(name, message, terms, { main, dark, light, spark }) {
  const upper = name.toUpperCase();
  const rows = lines((message.trim() || name).toUpperCase(), 7);
  const roll = dice(`${name}3`);
  const art = [
    rect(0, 0, 600, 600, spark),
    small(name, 28, 48, { fill: dark, size: 20 }),
    small(terms.day, 572, 48, { fill: dark, size: 20, anchor: "end" }),
    rect(28, 66, 544, 4, dark),
    block(rows, 28, 94, 544, 478, { fill: dark }),

    motif(roll, 600, 0, 2, 2, 150, [main, light, dark, spark]),

    rect(600, 300, 300, 300, main),
    block(lines(terms.soon.toUpperCase(), 8), 622, 322, 256, 256, { fill: light }),

    rect(0, 600, 300, 300, dark),
    `<g clip-path="url(#feed-initial)">${big([...upper][0], 150, 960, 520, { fill: main, anchor: "middle" })}</g>`,
    `<clipPath id="feed-initial"><rect y="600" width="300" height="300"/></clipPath>`,

    rect(300, 600, 300, 300, light),
    ...[200, 400, 650, 900].map((weight, index) => stretched(upper, 322, 622 + index * 66, 256, 54, { fill: main, weight })),

    motif(roll, 600, 600, 1, 1, 300, [spark, main]),
    `<g transform="rotate(-8 750 750)">${rect(590, 706, 320, 88, light)}${stretched(terms.full.toUpperCase(), 622, 722, 256, 56, { fill: dark })}</g>`,
  ].join("");
  return sheet(900, 900, art, message);
}

export function wall(name, terms, days, palette) {
  const { main, dark, light, spark } = palette;
  const upper = name.toUpperCase();
  const roll = dice(`${name}4`);
  const pasted = Math.round(((30 - days) / 30) * 14);
  const order = Array.from({ length: 14 }, (_, index) => index)
    .map((index) => [roll(), index])
    .sort((a, b) => a[0] - b[0])
    .map(([, index]) => index);
  const faces = [
    `<use href="#wall-poster"/>`,
    rect(0, 0, 600, 850, main) + `<g transform="translate(60 800) rotate(-90)">${block(lines(upper, 14), 0, 0, 750, 480, { fill: light })}</g>`,
    motif(dice(`${name}5`), 0, 0, 3, 5, 200, [spark, dark, light, main]),
    rect(0, 0, 600, 850, spark) + big(terms.number, 300, 610, 560, { fill: dark, anchor: "middle" }) + stretched(terms.month.toUpperCase(), 40, 680, 520, 120, { fill: dark, weight: 300 }),
  ];
  const places = order.slice(0, pasted).map((index) => {
    const x = (index % 7) * 143 + 2;
    const y = 74 + Math.floor(index / 7) * 201;
    const tilt = (((index * 37) % 11) - 5) * 0.32;
    return `<g transform="translate(${x} ${y}) rotate(${tilt} 70 99) scale(.2333)"><svg width="600" height="850" viewBox="0 0 600 850">${faces[(index + Math.floor(index / 7)) % 4]}</svg></g>`;
  });
  const art = [
    `<defs><symbol id="wall-poster" viewBox="0 0 600 850">${posterArt(name, terms, palette)}</symbol></defs>`,
    rect(0, 0, 1000, 480, "#2b2b44"),
    ...Array.from({ length: 24 }, (_, index) => rect(index * 42, 66, 1.5, 414, "#1d1d33")),
    rect(0, 0, 1000, 64, main),
    stretched(upper, 24, 14, Math.min(400, upper.length * 34), 36, { fill: light }),
    ...places,
    days === 0 ? `<g transform="rotate(-5 500 280)">${rect(120, 190, 760, 180, spark)}${stretched(terms.open.toUpperCase(), 160, 220, 680, 120, { fill: dark })}</g>` : "",
  ].join("");
  return sheet(1000, 480, art, terms.steps.findLast(([limit]) => days <= limit)[1]);
}
