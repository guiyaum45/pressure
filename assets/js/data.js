// Données de calcul (pressure.yaml) et conversion des pressions

const DATA_URL = "./assets/data/pressure.yaml";
const MAX_PRESSURE_PSI = 110;

let data = null;

// Lecture du sous-ensemble YAML utilisé par pressure.yaml
function parse(text) {
  const result = {};
  let section = null;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    let m;
    if ((m = line.match(/^(\w+):\s*([\d.]+)?\s*$/))) {
      if (m[2]) result[m[1]] = Number(m[2]);
      else section = result[m[1]] = {};
    } else if (section && (m = line.match(/^\s+(\d+):\s*\{\s*slope:\s*(-?[\d.]+),\s*intercept:\s*(-?[\d.]+)\s*\}\s*$/))) {
      section[m[1]] = { slope: Number(m[2]), intercept: Number(m[3]) };
    } else {
      throw new Error("ligne non reconnue : " + line);
    }
  }
  if (!result.psiToBarFactor || !result.softCoefficients || !result.firmCoefficients) {
    throw new Error("données incomplètes");
  }
  return result;
}

// Charge le fichier et renvoie les largeurs de pneu disponibles (les deux jeux de coefficients)
export async function loadData() {
  const response = await fetch(DATA_URL, { cache: "no-cache" });
  if (!response.ok) throw new Error("HTTP " + response.status);
  data = parse(await response.text());
  return Object.keys(data.softCoefficients).filter((w) => w in data.firmCoefficients).map(Number);
}

export const toBar = (psi) => Number((psi * data.psiToBarFactor).toFixed(1));

export function formatPressure(value, unit) {
  return unit === "bar" ? Number(value).toFixed(1) + " bar" : Math.round(value) + " psi";
}

// Pressions en psi (plafonnées) et avertissement éventuel
export function computePressures(width, weight) {
  const at = (table) => weight * table[width].slope + table[width].intercept;
  const soft = at(data.softCoefficients);
  const firm = at(data.firmCoefficients);
  let warning = "";
  if (Math.max(soft, firm) > MAX_PRESSURE_PSI) {
    const maxBar = (MAX_PRESSURE_PSI * data.psiToBarFactor).toFixed(1);
    warning = `Attention: Les valeurs de pression >${MAX_PRESSURE_PSI}psi (${maxBar} bar) ne sont pas supporté. Si le calculateur indique ${MAX_PRESSURE_PSI} psi / ${maxBar.replace(".", ",")} bar, une pression plus élevée pourrait être nécessaire. Nous recommandons plutôt d’opter pour des pneus plus larges.`;
  }
  return { width, weight, soft: Math.min(soft, MAX_PRESSURE_PSI), firm: Math.min(firm, MAX_PRESSURE_PSI), warning };
}
