const titles = [...document.querySelectorAll("[data-fit]")];

function fit() {
  titles.forEach((title) => {
    const line = title.firstElementChild;
    title.style.fontSize = "100px";
    const byWidth = (title.clientWidth / line.getBoundingClientRect().width) * 100;
    title.style.fontSize = `${Math.min(byWidth, window.innerHeight * 0.74)}px`;
  });
}

document.fonts.load('900 100px "Big Shoulders Display Variable"').then(fit);
window.addEventListener("resize", fit);
