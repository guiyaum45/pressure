// Textes chargés depuis des fichiers : aide (notes.md) et copyright (copyright.md)

import { $ } from "./dom.js";

async function fetchText(url) {
  const response = await fetch(url, { cache: "no-cache" });
  if (!response.ok) throw new Error("HTTP " + response.status);
  return (await response.text()).trim();
}

// Sauts de ligne convertis en <br/>, **texte** en gras
export async function loadNotes() {
  try {
    $("notes").innerHTML = (await fetchText("./assets/content/notes.md"))
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/\r?\n/g, "<br/>");
    $("notesPanel").hidden = false;
  } catch (error) {
    console.error(error);  // le bloc reste masqué
  }
}

// Une <div> par ligne (des <div> déjà présentes dans le fichier sont acceptées)
export async function loadCopyright() {
  try {
    const lines = (await fetchText("./assets/content/copyright.md")).split(/\r?\n/);
    $("copyright").replaceChildren(...lines.map((line) => {
      const div = document.createElement("div");
      div.textContent = line.trim().replace(/^<div>|<\/div>$/g, "");
      return div;
    }));
  } catch (error) {
    console.error(error);  // le bloc reste vide
  }
}
