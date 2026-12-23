const LINES = 7;

export function createVoice(canvas) {
  const context = canvas.getContext("2d");
  const ratio = Math.min(window.devicePixelRatio, 2);
  let width = 0;
  let height = 0;
  let colour = "";

  return {
    fit() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      colour = getComputedStyle(canvas).color;
    },
    draw(time, strength) {
      context.clearRect(0, 0, width, height);
      context.strokeStyle = colour;
      for (let line = 0; line < LINES; line += 1) {
        const middle = (height * (line + 1)) / (LINES + 1);
        context.lineWidth = 0.9 + 0.5 * Math.sin(line * 2.1);
        context.beginPath();
        for (let x = 0; x <= width; x += 4) {
          const along = x / width;
          const swell = Math.sin(along * Math.PI) * strength;
          const bend = Math.sin(along * 9 - time * 6 + line * 0.35) + 0.6 * Math.sin(along * 21 + time * 9 - line * 0.2);
          const y = middle + Math.sin(along * 5 + line * 0.3) * 2 + bend * swell * height * 0.17;
          if (x) context.lineTo(x, y);
          else context.moveTo(x, y);
        }
        context.stroke();
      }
    },
  };
}
