const DAYS_PER_YEAR = 5 * 47;
const root = document.querySelector("[data-hours]");
const total = root.querySelector("output");
const sliders = [...root.querySelectorAll("input")];
const format = new Intl.NumberFormat(root.dataset.lang);

function update() {
  const minutes = sliders.reduce((sum, slider) => sum + Number(slider.value), 0);
  const hours = Math.round((minutes * DAYS_PER_YEAR) / 60);
  total.textContent = format.format(hours);
  total.style.fontWeight = Math.round(200 + 700 * Math.min(1, hours / 900));
}

sliders.forEach((slider) =>
  slider.addEventListener("input", () => {
    slider.closest("label").querySelector("b").textContent = slider.value;
    update();
  }),
);
update();
