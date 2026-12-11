// Réglages et profils, conservés dans le navigateur (localStorage)

const KEY = "tire_pressure_settings_v1";

export const DEFAULTS = { weight: "82", unit: "psi", theme: "auto" };

// Chaque valeur est contrôlée séparément : une valeur invalide est ignorée
function load() {
  const result = { ...DEFAULTS, profiles: [] };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY)) || {};
    if (typeof raw.weight === "string") result.weight = raw.weight;
    if (["psi", "bar"].includes(raw.unit)) result.unit = raw.unit;
    if (["auto", "light", "dark"].includes(raw.theme)) result.theme = raw.theme;
    if (Array.isArray(raw.profiles)) result.profiles = raw.profiles.filter(Boolean);
  } catch {
    // Stockage indisponible ou illisible : valeurs par défaut
  }
  return result;
}

// Objet partagé : les autres modules le modifient puis appellent store()
export const settings = load();

export function store() {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}
