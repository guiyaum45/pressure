// Utilitaires d'interface partagés

export const $ = (id) => document.getElementById(id);

export const NOTE_STORAGE = "Ces réglages sont enregistrés uniquement sur cet appareil.";
export const NOTE_NO_STORAGE = "Stockage indisponible : les données ne seront pas conservées.";

// Message sous les boutons du formulaire (id : statusMsg ou profileMsg)
export function setStatus(message, isError = false, id = "statusMsg") {
  $(id).textContent = message;
  $(id).className = isError ? "status error" : "status";
}
