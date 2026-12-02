// MinDéWoo — Messagerie Lian'n : mode APERÇU (localhost uniquement, ?apercu), sans Firebase.
// Données fictives marquées « ESSAI », en français : jamais de faux mots en langue locale.
// ?apercu=membre pour voir les outils du comité, ?apercu=admin pour ceux de l'administrateur.

const role = new URLSearchParams(location.search).get('apercu') || '';
const attendre = (v, ms = 120) => new Promise((r) => setTimeout(() => r(v), ms));
const il = (min) => new Date(Date.now() - min * 60000);
const memoire = {
  moi: null,
  profils: {},
  salons: {
    dan: [
      { id: 'e1', uid: 'autre1', pseudo: 'ESSAI Awa', texte: 'ESSAI : message fictif du salon, écrit en français pour l\'aperçu.', le: il(42), masque: false },
      { id: 'e2', uid: 'autre2', pseudo: 'ESSAI Koffi', texte: 'ESSAI : un deuxième message fictif, pour voir la mise en page.', le: il(17), masque: false },
      { id: 'e3', uid: 'autre1', pseudo: 'ESSAI Awa', texte: 'ESSAI : message masqué par le comité (visible seulement par le comité).', le: il(9), masque: true },
    ],
    toura: [
      { id: 'e4', uid: 'autre3', pseudo: 'ESSAI Gué', texte: 'ESSAI : premier message fictif du salon toura.', le: il(30), masque: false },
    ],
  },
  signalements: [{ id: 's1', langue: 'dan', messageId: 'e2', motif: 'ESSAI : motif fictif', par: 'autre1', le: il(5) }],
  ecouteurs: { dan: new Set(), toura: new Set() },
};
let rappelConnexion = () => {};
const prevenir = (l) => memoire.ecouteurs[l].forEach((f) => f(memoire.salons[l].slice(-60)));

export function surConnexion(rappel) { rappelConnexion = rappel; setTimeout(() => rappel(memoire.moi), 50); return () => {}; }
export async function connecter(email) {
  memoire.moi = { uid: 'moi', email: email.toLowerCase(), verifie: true };
  memoire.profils.moi = memoire.profils.moi || { uid: 'moi', pseudo: 'ESSAI Moi', dernierMessage: il(1) };
  rappelConnexion(memoire.moi); return attendre(true);
}
export async function inscrire(email) {
  memoire.moi = { uid: 'moi', email: email.toLowerCase(), verifie: false };
  rappelConnexion(memoire.moi); return attendre(true);
}
export async function deconnecter() { memoire.moi = null; rappelConnexion(null); }
export const reinitialiserMdp = () => attendre(true);
export const envoyerVerification = () => attendre(true);
export async function verificationFaite() { if (memoire.moi) memoire.moi.verifie = true; return attendre(true); }
export const lireProfil = (uid) => attendre(memoire.profils[uid] || null);
export async function creerProfil(uid, pseudo) { memoire.profils[uid] = { uid, pseudo, dernierMessage: il(1) }; return attendre(true); }
export async function changerPseudo(uid, pseudo) { memoire.profils[uid].pseudo = pseudo; return attendre(true); }
export const estExclu = () => attendre(false);
export const roleComite = () => attendre(role === 'admin' || role === 'membre' ? role : null);
export function ecouterSalon(langue, rappel) {
  memoire.ecouteurs[langue].add(rappel);
  setTimeout(() => rappel(memoire.salons[langue].slice(-60)), 80);
  return () => memoire.ecouteurs[langue].delete(rappel);
}
export async function envoyer(langue, profil, texte) {
  const p = memoire.profils[profil.uid];
  if (Date.now() - p.dernierMessage < 4000) throw Object.assign(new Error('trop vite'), { code: 'permission-denied' });
  p.dernierMessage = new Date();
  memoire.salons[langue].push({ id: `m${Date.now()}`, uid: profil.uid, pseudo: profil.pseudo, texte, le: new Date(), masque: false });
  await attendre(true); prevenir(langue);
}
export async function effacerMessage(langue, id) { memoire.salons[langue] = memoire.salons[langue].filter((m) => m.id !== id); prevenir(langue); }
export async function masquer(langue, id, uid, valeur) { memoire.salons[langue].find((m) => m.id === id).masque = valeur; prevenir(langue); }
export async function signaler(langue, messageId, motif, uid) { memoire.signalements.unshift({ id: `s${Date.now()}`, langue, messageId, motif, par: uid, le: new Date() }); return attendre(true); }
export async function listerSignalements() {
  return attendre(memoire.signalements.map((r) => ({ ...r, message: memoire.salons[r.langue].find((m) => m.id === r.messageId) || null })));
}
export async function classerSignalement(id) { memoire.signalements = memoire.signalements.filter((r) => r.id !== id); }
export const exclure = () => attendre(true);
export async function supprimerCompte() { delete memoire.profils.moi; memoire.moi = null; rappelConnexion(null); }
export function messageErreur(e) {
  return (e && e.code) === 'permission-denied'
    ? 'Action refusée. Attendez quelques secondes entre deux messages, puis réessayez.'
    : `Une erreur est survenue (${(e && (e.code || e.message)) || 'inconnue'}).`;
}
export const APERCU = true;
