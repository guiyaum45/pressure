// Point d'entrée : calcul, réglages, thème, démarrage

import { $, setStatus, NOTE_STORAGE, NOTE_NO_STORAGE } from "./dom.js";
import { DEFAULTS, settings, store } from "./storage.js";
import { loadData, computePressures, toBar, formatPressure } from "./data.js";
import { initSliders, initInfoTooltip, setSliderRange, syncSlider } from "./sliders.js";
import { renderProfiles, askProfileName, initProfiles } from "./profiles.js";
import { loadNotes, loadCopyright } from "./content.js";

const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
let lastResult = null;  // dernier calcul affiché

// --- Calcul --------------------------------------------------------------

function showResult() {
  if (!lastResult) return;
  const show = (psi) => formatPressure(settings.unit === "bar" ? toBar(psi) : psi, settings.unit);
  $("softPressure").textContent = show(lastResult.soft);
  $("firmPressure").textContent = show(lastResult.firm);
}

function recompute() {
  lastResult = computePressures(
    Number($("stepWidth").value),
    Number($("weightBody").value) + Number($("weightBike").value)
  );
  setStatus(lastResult.warning, true);
  showResult();
}

// --- Réglages ------------------------------------------------------------

function applyTheme() {
  const dark = settings.theme === "dark" || (settings.theme === "auto" && darkQuery.matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

// Applique les réglages à la page (thème, poids, unité des résultats et du tableau)
function applySettings() {
  applyTheme();
  $("weightBody").value = settings.weight;
  syncSlider($("weightBody"));
  showResult();
  renderProfiles();
}

function fillSettingsFields() {
  $("settingsWeight").value = settings.weight;
  syncSlider($("settingsWeight"));
  $("unitSelect").value = settings.unit;
  $("themeSelect").value = settings.theme;
}

function openSettings() {
  fillSettingsFields();
  $("settingsNote").textContent = store() ? NOTE_STORAGE : NOTE_NO_STORAGE;
  $("settingsScreen").hidden = false;
  document.body.classList.add("settings-open");
}

function closeSettings() {
  $("settingsScreen").hidden = true;
  document.body.classList.remove("settings-open");
  $("settingsBtn").focus();
}

function saveSettings() {
  const weight = $("settingsWeight").value;
  const weightChanged = weight !== $("weightBody").value;
  Object.assign(settings, { weight, unit: $("unitSelect").value, theme: $("themeSelect").value });
  const saved = store();
  applySettings();
  if (weightChanged && lastResult) recompute();
  closeSettings();
  if (!saved) setStatus(NOTE_NO_STORAGE, true);
}

// Les profils enregistrés sont conservés
function resetSettings() {
  Object.assign(settings, DEFAULTS);
  store();
  applySettings();
  if (lastResult) recompute();
  fillSettingsFields();
}

// --- Démarrage -----------------------------------------------------------

async function init() {
  try {
    const widths = await loadData();
    setSliderRange($("stepWidth"), Math.min(...widths), Math.max(...widths));
    $("updateBtn").disabled = $("saveBtn").disabled = false;
  } catch (error) {
    console.error(error);
    setStatus("Impossible de charger les données de calcul (pressure.yaml).", true);
  }
}

$("updateBtn").addEventListener("click", recompute);
$("saveBtn").addEventListener("click", () => {
  recompute();
  askProfileName(lastResult);
});
$("settingsBtn").addEventListener("click", openSettings);
$("settingsCloseBtn").addEventListener("click", closeSettings);
$("settingsSaveBtn").addEventListener("click", saveSettings);
$("settingsResetBtn").addEventListener("click", resetSettings);
darkQuery.addEventListener("change", applyTheme);

initSliders(["stepWidth", "weightBody", "weightBike", "settingsWeight"]);
initInfoTooltip();
initProfiles();
applySettings();
init();
loadNotes();
loadCopyright();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" });
}
