// MinDéWoo — Mode APERÇU de la console du comité (uniquement sur l'ordinateur de développement,
// adresse localhost + « ?apercu »). Mêmes fonctions que service.js, mais en mémoire :
// rien n'est envoyé à Firebase. Les contenus sont volontairement FICTIFS et marqués comme tels :
// aucun mot de dan ou de toura n'est inventé ici.

const memoire = {
  moi: null,
  membres: {
    'fondateur@apercu.local': { nom: 'Fondateur (aperçu)', role: 'admin', langues: ['dan', 'toura'], actif: true },
    'membre.a@apercu.local': { nom: 'Membre A (aperçu)', role: 'membre', langues: ['dan'], actif: true },
    'membre.b@apercu.local': { nom: 'Membre B (aperçu)', role: 'membre', langues: ['toura'], actif: true },
  },
  amorce: true,
  fiches: {},
  audios: {},
};
let compteur = 0;
const ident = () => `apercu-${++compteur}`;
const maintenant = () => new Date();
let rappelConnexion = () => {};

function ficheFictive(n, langue, statut, auteur, jours) {
  const id = ident();
  const d = new Date(Date.now() - jours * 86400000);
  memoire.fiches[id] = {
    type: 'entreeLexicale', langue, statut, saisiPar: auteur, saisiParNom: memoire.membres[auteur].nom,
    creeLe: d, modifieLe: d,
    contenu: {
      variete: '', forme: `ESSAI-${n}`, api: '', tons: '', categorie: 'nom', pluriel: '',
      sens: [{ glossFr: `exemple fictif n° ${n}`, glossEn: '', definition: '', champSemantique: '', registre: 'courant', exemples: [] }],
      noteCulturelle: '', unites: ['b1-u1'],
    },
    source: { type: 'enquete', reference: 'Aperçu — donnée fictive' },
    ...(statut === 'valide' ? { validePar: 'membre.b@apercu.local', validateurNom: 'Membre B (aperçu)', valideLe: d } : {}),
    ...(statut === 'a-revoir' ? { dernierAvis: { decision: 'a-revoir', par: 'membre.b@apercu.local', nom: 'Membre B (aperçu)', le: d, motif: 'Exemple de motif : vérifier le ton de la 2e syllabe.' } } : {}),
  };
  memoire.audios[id] = [];
  return id;
}
ficheFictive(1, 'dan', 'propose', 'membre.a@apercu.local', 1);
ficheFictive(2, 'toura', 'propose', 'membre.b@apercu.local', 2);
ficheFictive(3, 'dan', 'valide', 'fondateur@apercu.local', 5);
ficheFictive(4, 'dan', 'a-revoir', 'fondateur@apercu.local', 3);
ficheFictive(5, 'toura', 'brouillon', 'fondateur@apercu.local', 0);

const attendre = (v) => new Promise((r) => setTimeout(() => r(structuredClone(v)), 120));
const refus = () => Promise.reject({ code: 'permission-denied' });

export function surConnexion(rappel) {
  rappelConnexion = rappel;
  setTimeout(() => rappel(memoire.moi), 50);
  return () => {};
}
export async function connecter(email) {
  const e = email.trim().toLowerCase();
  memoire.moi = { email: e, uid: e };
  rappelConnexion(memoire.moi);
}
export async function deconnecter() { memoire.moi = null; rappelConnexion(null); }
export async function reinitialiserMdp() { return attendre(true); }

export async function lireMembre(email) {
  const m = memoire.membres[email];
  return attendre(m ? { id: email, ...m } : null);
}
export async function amorceLibre() { return attendre(!memoire.amorce); }
export async function devenirAdmin(email, nom) {
  memoire.amorce = true;
  memoire.membres[email] = { nom, role: 'admin', langues: ['dan', 'toura'], actif: true };
}
export async function listerMembres() {
  return attendre(Object.entries(memoire.membres).map(([id, m]) => ({ id, ...m })));
}
export async function enregistrerMembre(email, donnees) {
  const e = email.toLowerCase().trim();
  memoire.membres[e] = { ...(memoire.membres[e] || {}), ...donnees };
}

export async function listerFiches(filtre = {}) {
  const liste = Object.entries(memoire.fiches).map(([id, f]) => ({ id, ...f }))
    .filter((f) => (!filtre.statut || f.statut === filtre.statut) && (!filtre.saisiPar || f.saisiPar === filtre.saisiPar))
    .sort((a, b) => b.modifieLe - a.modifieLe);
  return attendre(liste);
}
export async function lireFiche(id) {
  const f = memoire.fiches[id];
  return attendre(f ? { id, ...f } : null);
}
export async function creerFiche({ type, langue, contenu, source, statut }, membre) {
  const id = ident();
  memoire.fiches[id] = {
    type, langue, contenu, source, statut, saisiPar: membre.email, saisiParNom: membre.nom,
    creeLe: maintenant(), modifieLe: maintenant(),
  };
  memoire.audios[id] = [];
  return id;
}
export async function modifierFiche(id, { langue, contenu, source, statut }) {
  Object.assign(memoire.fiches[id], { langue, contenu, source, statut, modifieLe: maintenant() });
}
export async function changerStatutAuteur(id, statut) {
  Object.assign(memoire.fiches[id], { statut, modifieLe: maintenant() });
}
export async function supprimerFiche(id) { delete memoire.fiches[id]; }
export async function decider(id, decision, motif, membre) {
  const f = memoire.fiches[id];
  if (f.saisiPar === membre.email) return refus();
  f.statut = decision;
  f.dernierAvis = { decision, par: membre.email, nom: membre.nom, le: maintenant(), motif: motif || '' };
  if (decision === 'valide') Object.assign(f, { validePar: membre.email, validateurNom: membre.nom, valideLe: maintenant() });
}
export async function retirerPublication(id, motif, membre) {
  Object.assign(memoire.fiches[id], {
    statut: 'a-revoir', dernierAvis: { decision: 'a-revoir', par: membre.email, nom: membre.nom, le: maintenant(), motif },
  });
}

export async function listerAudios(ficheId) {
  return (memoire.audios[ficheId] || []).map((a) => ({ ...a }));
}
export async function ajouterAudio(ficheId, a, membre) {
  memoire.audios[ficheId].push({
    id: ident(), blob: a.blob, mime: a.mime, duree: a.duree, locuteur: a.locuteur, consentement: a.consentement,
    attribution: a.attribution || '', ajoutePar: membre.email, le: maintenant(),
  });
}
export async function supprimerAudio(ficheId, audioId) {
  memoire.audios[ficheId] = memoire.audios[ficheId].filter((a) => a.id !== audioId);
}
export const urlAudio = (a) => URL.createObjectURL(a.blob);
export const octetsAudio = async (a) => new Uint8Array(await a.blob.arrayBuffer());

export function messageErreur(e) {
  return e && e.code === 'permission-denied'
    ? "Action refusée : vos droits ne permettent pas cette opération."
    : `Erreur (aperçu) : ${(e && (e.code || e.message)) || 'inconnue'}`;
}
export const APERCU = true;
