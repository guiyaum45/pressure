// Sliders (valeur en haut à droite, partie parcourue, points de graduation) et info-bulle

import { $ } from "./dom.js";

// Affiche la valeur et la position du curseur
export function syncSlider(input) {
  $(input.id + "Out").textContent = input.value;
  input.parentElement.style.setProperty("--p", (input.value - input.min) / (input.max - input.min));
}

// Un point par pas, derrière le curseur (sans effet si le slider n'a pas de .ticks)
function buildTicks(input) {
  const count = Math.round((input.max - input.min) / input.step);
  input.parentElement.querySelector(".ticks")?.replaceChildren(
    ...Array.from({ length: count + 1 }, () => Object.assign(document.createElement("span"), { className: "tick" }))
  );
}

export function setSliderRange(input, min, max) {
  input.min = min;
  input.max = max;
  buildTicks(input);
  syncSlider(input);
}

export function initSliders(ids) {
  for (const id of ids) {
    const input = $(id);
    buildTicks(input);
    syncSlider(input);
    input.addEventListener("input", () => syncSlider(input));
  }
}

// Info-bulle : s'ouvre au clic sur « ? », se ferme au clic ailleurs ou avec Échap
export function initInfoTooltip() {
  const toggle = (show) => {
    $("widthInfo").hidden = !show;
    $("widthInfoBtn").setAttribute("aria-expanded", String(show));
  };
  $("widthInfoBtn").addEventListener("click", (event) => {
    event.stopPropagation();
    toggle($("widthInfo").hidden);
  });
  document.addEventListener("click", () => toggle(false));
  document.addEventListener("keydown", (event) => event.key === "Escape" && toggle(false));
}
