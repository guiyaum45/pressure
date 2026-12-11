// Profils : tableau, ajout, suppression, export / import YAML

import { $, setStatus, NOTE_NO_STORAGE } from "./dom.js";
import { settings, store } from "./storage.js";
import { toBar, formatPressure } from "./data.js";

const KEYS = ["name", "width", "weight", "softPsi", "softBar", "firmPsi", "firmBar"];
const TRASH_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>';

let pending = null;    // profil en attente d'un nom
let toDelete = null;   // profil en attente de confirmation
let imported = [];     // profils lus, en attente de confirmation

const newElement = (tag, props) => Object.assign(document.createElement(tag), props);

// Enregistre, et prévient si le stockage est indisponible
function persist() {
  if (!store()) setStatus(NOTE_NO_STORAGE, true);
}

export function renderProfiles() {
  const body = $("profileTableBody");
  body.replaceChildren();
  if (!settings.profiles.length) {
    const cell = body.insertRow().insertCell();
    cell.colSpan = 6;
    cell.textContent = "Aucune donnée disponible.";
    return;
  }
  const unitKey = settings.unit === "bar" ? "Bar" : "Psi";
  for (const p of settings.profiles) {
    const row = body.insertRow();

    // « | » dans le nom : saut de ligne sur les vignettes, séparateur dans le tableau
    const nameCell = row.insertCell();
    p.name.split("|").forEach((part, i) => {
      if (i) nameCell.append(newElement("span", { className: "sep", textContent: " | " }));
      nameCell.append(newElement("span", { className: "name-part", textContent: part.trim() }));
    });

    row.insertCell().textContent = p.width + " mm";
    row.insertCell().textContent = p.weight + " kgs";
    for (const key of ["soft", "firm"]) {
      const cell = row.insertCell();
      cell.className = key;
      cell.textContent = formatPressure(p[key + unitKey], settings.unit);
    }

    const button = newElement("button", { type: "button", className: "icon-btn", title: "Supprimer", innerHTML: TRASH_ICON });
    button.setAttribute("aria-label", "Supprimer le profil " + p.name);
    button.addEventListener("click", () => askDelete(p));
    const cell = row.insertCell();
    cell.className = "col-action";
    cell.append(button);
  }
}

// --- Ajout ---------------------------------------------------------------

// Demande le nom du profil correspondant au dernier calcul
export function askProfileName(result) {
  pending = {
    width: result.width,
    weight: Math.round(result.weight * 10) / 10,
    softPsi: Math.round(result.soft),
    softBar: toBar(result.soft),
    firmPsi: Math.round(result.firm),
    firmBar: toBar(result.firm)
  };
  $("nameForm").reset();
  $("nameDialog").showModal();
}

function addProfile(event) {
  event.preventDefault();
  const name = $("profileName").value.trim();
  if (!name) {
    $("profileName").value = "";
    $("nameForm").reportValidity();
    return;
  }
  settings.profiles.push({ name, ...pending });
  renderProfiles();
  $("nameDialog").close();
  persist();
}

// --- Suppression ---------------------------------------------------------

function askDelete(profile) {
  toDelete = profile;
  $("deleteMessage").textContent = `Supprimer le profil « ${profile.name} » ?`;
  $("deleteDialog").returnValue = "";
  $("deleteDialog").showModal();
}

// Fermeture par « Supprimer », « Annuler » ou la touche Échap
function confirmDelete() {
  if ($("deleteDialog").returnValue !== "delete") return;
  settings.profiles = settings.profiles.filter((p) => p !== toDelete);
  renderProfiles();
  persist();
}

// --- Export / import -----------------------------------------------------

const message = (text, isError = false) => setStatus(text, isError, "profileMsg");

function exportProfiles() {
  if (!settings.profiles.length) return message("Aucun profil à exporter.", true);
  const items = settings.profiles.map((p) => KEYS
    .map((key, i) => (i ? "    " : "  - ") + key + ": " + JSON.stringify(p[key] ?? ""))
    .join("\n"));
  const url = URL.createObjectURL(new Blob(["profiles:\n" + items.join("\n") + "\n"], { type: "application/yaml" }));
  newElement("a", { href: url, download: "tire_pressure_profils.yaml" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message("");
}

// Lecture du format produit par exportProfiles
function parseProfiles(text) {
  const profiles = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith("#") || line.trim() === "profiles:") continue;
    const m = line.match(/^\s*(-\s+)?(\w+):\s*(.*?)\s*$/);
    if (m?.[1]) profiles.push({});
    const profile = profiles.at(-1);
    if (!m || !profile || !KEYS.includes(m[2])) throw new Error("ligne non reconnue : " + line);
    profile[m[2]] = m[3].startsWith('"') ? JSON.parse(m[3]) : m[3];
  }
  for (const profile of profiles) {
    for (const key of KEYS.slice(1)) profile[key] = Number(profile[key]);
  }
  if (!profiles.length || !profiles.every((p) => p.name && KEYS.slice(1).every((key) => p[key] > 0))) {
    throw new Error("profils absents ou incomplets");
  }
  return profiles;
}

async function readImportFile() {
  const file = $("importFile").files[0];
  if (!file) return;
  try {
    imported = parseProfiles(await file.text());
    message("");
    $("importMessage").textContent =
      `Remplacer le tableau (${settings.profiles.length} profil(s)) par les ${imported.length} profil(s) du fichier ?`;
    $("importDialog").returnValue = "";
    $("importDialog").showModal();
  } catch (error) {
    console.error(error);
    message("Fichier invalide : le tableau n'a pas été modifié.", true);
  }
  $("importFile").value = "";  // permet de choisir à nouveau le même fichier
}

function confirmImport() {
  if ($("importDialog").returnValue !== "import") return;
  settings.profiles = imported;
  renderProfiles();
  message(store() ? "Profils importés." : NOTE_NO_STORAGE);
}

export function initProfiles() {
  $("nameForm").addEventListener("submit", addProfile);
  $("nameCancelBtn").addEventListener("click", () => $("nameDialog").close());
  $("deleteDialog").addEventListener("close", confirmDelete);
  $("exportBtn").addEventListener("click", exportProfiles);
  $("importBtn").addEventListener("click", () => $("importFile").click());
  $("importFile").addEventListener("change", readImportFile);
  $("importDialog").addEventListener("close", confirmImport);
}
