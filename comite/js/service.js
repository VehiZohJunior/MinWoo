// MinDéWoo — Comité scientifique : accès aux données (Firebase Authentication + Firestore).
// Toutes les protections réelles sont dans les règles Firestore (../firestore.rules) :
// ce fichier ne fait que les respecter.

import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail, sendEmailVerification,
} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js';
import {
  getFirestore, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, addDoc, collection,
  query, where, serverTimestamp, writeBatch, Bytes,
} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js';
import { firebaseConfig } from '../firebase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
auth.languageCode = 'fr';
const db = getFirestore(app);

const emailDe = (u) => (u && u.email ? u.email.toLowerCase() : null);
const enObjet = (snap) => ({ id: snap.id, ...snap.data() });
const enDate = (t) => (t && typeof t.toDate === 'function' ? t.toDate() : t || null);

// --- Connexion ---
export function surConnexion(rappel) {
  return onAuthStateChanged(auth, (u) => rappel(u ? { email: emailDe(u), uid: u.uid, verifie: u.emailVerified } : null));
}
// Adresse e-mail à vérifier une fois (exigé par les règles : voir firestore.rules, principe 5).
export const envoyerVerification = () => sendEmailVerification(auth.currentUser);
export async function verificationFaite() {
  const u = auth.currentUser;
  if (!u) return false;
  await u.reload();
  if (u.emailVerified) await u.getIdToken(true); // le jeton doit porter la vérification
  return u.emailVerified;
}
export const connecter = (email, mdp) => signInWithEmailAndPassword(auth, email.trim(), mdp);
export const deconnecter = () => signOut(auth);
export const reinitialiserMdp = (email) => sendPasswordResetEmail(auth, email.trim());

// --- Membres ---
export async function lireMembre(email) {
  const s = await getDoc(doc(db, 'membres', email));
  return s.exists() ? enObjet(s) : null;
}
export async function amorceLibre() {
  const s = await getDoc(doc(db, 'config', 'amorce'));
  return !s.exists();
}
// Première connexion du fondateur : il devient administrateur. Les règles n'autorisent
// cette écriture qu'une seule fois, tant que config/amorce n'existe pas.
export async function devenirAdmin(email, nom) {
  const lot = writeBatch(db);
  lot.set(doc(db, 'config', 'amorce'), { admin: email, le: serverTimestamp() });
  lot.set(doc(db, 'membres', email), {
    nom, role: 'admin', langues: ['dan', 'toura'], actif: true, ajoutePar: email, ajouteLe: serverTimestamp(),
  });
  await lot.commit();
}
export async function listerMembres() {
  const s = await getDocs(collection(db, 'membres'));
  return s.docs.map(enObjet).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
}
export async function enregistrerMembre(email, donnees, parEmail, nouveau) {
  const ref = doc(db, 'membres', email.toLowerCase().trim());
  if (nouveau) {
    await setDoc(ref, { ...donnees, ajoutePar: parEmail, ajouteLe: serverTimestamp() });
  } else {
    await updateDoc(ref, donnees);
  }
}

// --- Fiches ---
export async function listerFiches(filtre = {}) {
  let q = collection(db, 'fiches');
  if (filtre.statut) q = query(q, where('statut', '==', filtre.statut));
  else if (filtre.saisiPar) q = query(q, where('saisiPar', '==', filtre.saisiPar));
  const s = await getDocs(q);
  return s.docs.map(enObjet)
    .map((f) => ({ ...f, modifieLe: enDate(f.modifieLe), creeLe: enDate(f.creeLe), valideLe: enDate(f.valideLe) }))
    .sort((a, b) => (b.modifieLe || 0) - (a.modifieLe || 0));
}
export async function lireFiche(id) {
  const s = await getDoc(doc(db, 'fiches', id));
  if (!s.exists()) return null;
  const f = enObjet(s);
  return { ...f, modifieLe: enDate(f.modifieLe), creeLe: enDate(f.creeLe), valideLe: enDate(f.valideLe) };
}
export async function creerFiche({ type, langue, contenu, source, statut }, membre) {
  const ref = await addDoc(collection(db, 'fiches'), {
    type, langue, contenu, source, statut,
    saisiPar: membre.email, saisiParNom: membre.nom,
    creeLe: serverTimestamp(), modifieLe: serverTimestamp(),
  });
  return ref.id;
}
// Remplissage intelligent : création de nombreux brouillons, par lots de 10 (mêmes règles que creerFiche).
// Si un lot est refusé, ses fiches sont reprises une à une pour ne rien perdre de ce qui est valable.
export async function creerFichesEnLot(liste, membre, progression = () => {}) {
  let faites = 0;
  const donnees = (f) => ({
    type: f.type, langue: f.langue, contenu: f.contenu, source: f.source, statut: 'brouillon',
    saisiPar: membre.email, saisiParNom: membre.nom, creeLe: serverTimestamp(), modifieLe: serverTimestamp(),
  });
  for (let i = 0; i < liste.length; i += 10) {
    const morceau = liste.slice(i, i + 10);
    try {
      const lot = writeBatch(db);
      morceau.forEach((f) => lot.set(doc(collection(db, 'fiches')), donnees(f)));
      await lot.commit();
      faites += morceau.length;
    } catch (e) {
      if (e.code !== 'permission-denied' && e.code !== 'invalid-argument') throw e;
      for (const f of morceau) { await addDoc(collection(db, 'fiches'), donnees(f)); faites += 1; progression(faites); }
    }
    progression(faites);
  }
  return faites;
}
export async function modifierFiche(id, { langue, contenu, source, statut }) {
  await updateDoc(doc(db, 'fiches', id), { langue, contenu, source, statut, modifieLe: serverTimestamp() });
}
export const changerStatutAuteur = (id, statut) =>
  updateDoc(doc(db, 'fiches', id), { statut, modifieLe: serverTimestamp() });
export const supprimerFiche = (id) => deleteDoc(doc(db, 'fiches', id));

// Décision du second membre : 'valide', 'a-revoir' ou 'rejete'.
export async function decider(id, decision, motif, membre) {
  const avis = { decision, par: membre.email, nom: membre.nom, le: serverTimestamp(), motif: motif || '' };
  const maj = { statut: decision, dernierAvis: avis };
  if (decision === 'valide') {
    maj.validePar = membre.email;
    maj.validateurNom = membre.nom;
    maj.valideLe = serverTimestamp();
  }
  await updateDoc(doc(db, 'fiches', id), maj);
}
// Administrateur : retirer une fiche validée de la publication pour la faire revoir.
export async function retirerPublication(id, motif, membre) {
  await updateDoc(doc(db, 'fiches', id), {
    statut: 'a-revoir',
    dernierAvis: { decision: 'a-revoir', par: membre.email, nom: membre.nom, le: serverTimestamp(), motif },
  });
}

// --- Enregistrements (stockés dans Firestore : pas de Cloud Storage sur le forfait gratuit) ---
export async function listerAudios(ficheId) {
  const s = await getDocs(collection(db, 'fiches', ficheId, 'audios'));
  return s.docs.map(enObjet).map((a) => ({ ...a, le: enDate(a.le) })).sort((a, b) => (a.le || 0) - (b.le || 0));
}
export async function ajouterAudio(ficheId, { blob, mime, duree, locuteur, consentement, attribution }, membre) {
  const octets = new Uint8Array(await blob.arrayBuffer());
  const ref = await addDoc(collection(db, 'fiches', ficheId, 'audios'), {
    donnees: Bytes.fromUint8Array(octets), mime, duree, locuteur, consentement, attribution: attribution || '',
    ajoutePar: membre.email, le: serverTimestamp(),
  });
  return ref.id;
}
export const supprimerAudio = (ficheId, audioId) => deleteDoc(doc(db, 'fiches', ficheId, 'audios', audioId));
export const urlAudio = (a) => URL.createObjectURL(new Blob([a.donnees.toUint8Array()], { type: a.mime }));
export const octetsAudio = (a) => a.donnees.toUint8Array();

// --- Contributions du public (page contribuer.html, sans compte) ---
export async function listerContributions() {
  const s = await getDocs(collection(db, 'contributions'));
  return s.docs.map(enObjet).map((c) => ({ ...c, le: enDate(c.le), traiteLe: enDate(c.traiteLe) }))
    .sort((a, b) => (b.le || 0) - (a.le || 0));
}
export async function lireContribution(id) {
  const s = await getDoc(doc(db, 'contributions', id));
  if (!s.exists()) return null;
  const c = enObjet(s);
  return { ...c, le: enDate(c.le) };
}
export const blobContribution = (c) => (c && c.audio ? new Blob([c.audio.toUint8Array()], { type: c.mime }) : null);
export const traiterContribution = (id, statut, ficheId, membre) => updateDoc(doc(db, 'contributions', id), {
  statut, traitePar: membre.email, traiteLe: serverTimestamp(), ...(ficheId ? { ficheId } : {}),
});
export const supprimerContribution = (id) => deleteDoc(doc(db, 'contributions', id));

// Traduit les erreurs Firebase en phrases claires.
export function messageErreur(e) {
  const code = (e && e.code) || '';
  const table = {
    'auth/invalid-credential': 'E-mail ou mot de passe incorrect.',
    'auth/invalid-email': "Cette adresse e-mail n'est pas valide.",
    'auth/user-disabled': 'Ce compte a été désactivé.',
    'auth/too-many-requests': 'Trop de tentatives. Patientez quelques minutes puis réessayez.',
    'auth/network-request-failed': 'Pas de connexion Internet. Vérifiez le réseau puis réessayez.',
    'auth/missing-email': "Indiquez d'abord votre adresse e-mail.",
    'permission-denied': "Action refusée : vos droits ne permettent pas cette opération.",
    'unavailable': 'Serveur injoignable. Vérifiez la connexion Internet.',
    'resource-exhausted': 'Limite gratuite du jour atteinte. Réessayez demain.',
    'invalid-argument': 'Donnée refusée (enregistrement peut-être trop long).',
  };
  return table[code] || `Une erreur est survenue (${code || (e && e.message) || 'inconnue'}).`;
}
