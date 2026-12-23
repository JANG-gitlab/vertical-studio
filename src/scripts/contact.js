import { erase, read, write } from "./storage.js";

const form = document.querySelector("[data-contact]");
const button = form.querySelector("button");
const status = form.querySelector("[role=status]");
const label = button.textContent;
const copyButton = form.querySelector("[data-copy]");
const sentences = [...form.querySelectorAll(".contact__sentence")];
const fields = sentences.flatMap((sentence) => [...sentence.querySelectorAll("input, select")]);
const entries = [...fields, form.message];
const ruler = document.createElement("span");
ruler.className = "contact__ruler";
form.append(ruler);

const wording = (field) => (field.matches("select") ? field.selectedOptions[0].textContent : field.value);

function resize(field) {
  ruler.textContent = wording(field) || field.placeholder;
  const arrow = parseFloat(getComputedStyle(field).paddingRight);
  field.style.width = `${ruler.offsetWidth + arrow + 6}px`;
}

const resizeAll = () => fields.forEach(resize);
const keep = () =>
  write("contact", JSON.stringify(entries.map((field) => (field.matches("select") ? field.selectedIndex : field.value))));

function restore() {
  const kept = JSON.parse(read("contact") ?? "[]");
  kept.forEach((value, index) => {
    const field = entries[index];
    if (field.matches("select")) field.selectedIndex = value;
    else field.value = value;
  });
}

function letter() {
  const lines = sentences.map((sentence) =>
    [...sentence.childNodes]
      .map((node) => (node.matches?.("input, select") ? wording(node) : node.textContent))
      .join("")
      .replace(/\s+/g, " ")
      .trim(),
  );
  return [...lines, "", form.message.value].join("\r\n").trim();
}

function openMail() {
  const subject = `${form.dataset.subject} ${form.project.value.trim()}`;
  window.location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(letter())}`;
  status.textContent = form.dataset.mail;
  copyButton.scrollIntoView({ block: "nearest" });
}

async function send() {
  button.disabled = true;
  button.textContent = form.dataset.sending;
  status.textContent = "";
  try {
    const response = await fetch(form.dataset.endpoint, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: new FormData(form),
    });
    if (!response.ok) throw new Error(response.statusText);
    status.textContent = form.dataset.sent;
    form.reset();
    erase("contact");
    resizeAll();
  } catch {
    status.textContent = form.dataset.failed;
  }
  button.disabled = false;
  button.textContent = label;
}

async function copyAddress() {
  await navigator.clipboard.writeText(form.dataset.email);
  const wording = copyButton.textContent;
  copyButton.textContent = copyButton.dataset.copied;
  setTimeout(() => {
    copyButton.textContent = wording;
  }, 2500);
}

restore();
copyButton.addEventListener("click", copyAddress);
form.addEventListener("input", ({ target }) => {
  if (fields.includes(target)) resize(target);
  keep();
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (form.dataset.endpoint) send();
  else openMail();
});
document.fonts.ready.then(resizeAll);
window.addEventListener("resize", resizeAll);
