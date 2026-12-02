// MinDéWoo — Appels au service IA (Worker Cloudflare « mindewoo-ia », allocation gratuite quotidienne).
// L'IA aide seulement en FRANÇAIS et pour des images : elle n'écrit jamais dans les langues locales.

export const IA_URL = 'https://mindewoo-ia.classos-api.workers.dev';

async function appeler(chemin, donnees) {
  if (!navigator.onLine) throw new Error("L'aide de l'IA a besoin d'une connexion Internet.");
  let r;
  try {
    r = await fetch(`${IA_URL}${chemin}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(donnees) });
  } catch {
    throw new Error("Le service IA est injoignable. Vérifiez la connexion, puis réessayez.");
  }
  if (!r.ok) {
    let message = "L'IA n'a pas pu répondre. Réessayez dans un moment.";
    try { const j = await r.json(); if (j.erreur) message = j.erreur; } catch { /* réponse non lisible */ }
    throw new Error(message);
  }
  return r;
}

// genre : 'chanson' ou 'scenario'. Renvoie { texte, modele, lignesRetirees } : un texte en français,
// passé par les contrôles du service (modération avant et après, filtre des langues locales).
export async function aideEcriture({ genre, theme, ambiance, idees, texte, langue }) {
  const r = await appeler('/ecrire', { genre, theme, ambiance, idees, texte, langue });
  const j = await r.json();
  if (!j.texte) throw new Error("L'IA n'a rien proposé cette fois. Reformulez votre idée et réessayez.");
  return { texte: j.texte, modele: j.modele || '', lignesRetirees: (j.controles && j.controles.lignesRetirees) || 0 };
}

// Discussion « Parler à l'IA MinDéWoo » : messages = [{ role: 'user' | 'assistant', texte }].
// Renvoie { texte, modele, lignesRetirees } : une réponse en français, passée par les mêmes contrôles.
export async function discuter(messages) {
  const r = await appeler('/discuter', { messages });
  const j = await r.json();
  if (!j.texte) throw new Error("L'IA n'a pas su répondre cette fois. Reformulez votre message et réessayez.");
  return { texte: j.texte, modele: j.modele || '', lignesRetirees: (j.controles && j.controles.lignesRetirees) || 0 };
}

// Mention affichée sous chaque proposition : ce qui vient de l'IA est toujours signalé comme tel.
export function mentionIa({ modele, lignesRetirees }) {
  const n = lignesRetirees || 0;
  const retrait = n ? ` ; ${n} ligne${n > 1 ? 's' : ''} écrite${n > 1 ? 's' : ''} dans une langue locale ${n > 1 ? 'ont été retirées' : 'a été retirée'} : l'IA n'écrit jamais nos langues` : '';
  return `<p class="mention-ia"><b>Proposition de l'IA</b>, en français, à relire et à adapter${modele ? ` · ${String(modele).replace(/[<>&"]/g, '')}` : ''}.
    Elle a passé les contrôles de sécurité de MinDéWoo${retrait}. <a href="../charte-ia.html">Charte de l'IA</a></p>`;
}

// Renvoie une image (Blob JPEG, carrée) créée à partir d'une description.
export async function creerImage(description) {
  const r = await appeler('/image', { description });
  return r.blob();
}

// Petit affichage du texte de l'IA (titres « #### » rendus lisibles, sans HTML injecté).
export function texteLisible(texte) {
  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return esc(texte)
    .replace(/^#{1,6}\s*(.+)$/gm, '<b class="ia-titre">$1</b>')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\n/g, '<br>');
}
