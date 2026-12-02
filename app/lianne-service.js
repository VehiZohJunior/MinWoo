// MinDéWoo — Messagerie Lian'n : accès aux données (Firebase Authentication + Firestore, forfait gratuit).
// La vraie sécurité est dans comite/firestore.rules (section « Messagerie Lian'n ») : ce fichier la respecte.
// L'adresse e-mail ne sert qu'à se connecter : elle n'est jamais écrite dans la base ni montrée aux autres.

import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut,
  sendPasswordResetEmail, sendEmailVerification, deleteUser, reauthenticateWithCredential, EmailAuthProvider,
} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js';
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc, collection, query, where, orderBy, limit,
  onSnapshot, serverTimestamp, writeBatch, getDocs,
} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js';
import { firebaseConfig } from '../comite/firebase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
auth.languageCode = 'fr';
const db = getFirestore(app);

const enDate = (t) => (t && typeof t.toDate === 'function' ? t.toDate() : null);
const versUtilisateur = (u) => (u ? { uid: u.uid, email: (u.email || '').toLowerCase(), verifie: u.emailVerified } : null);

// --- Compte ---
export const surConnexion = (rappel) => onAuthStateChanged(auth, (u) => rappel(versUtilisateur(u)));
export const connecter = (email, mdp) => signInWithEmailAndPassword(auth, email.trim(), mdp);
export async function inscrire(email, mdp) {
  const r = await createUserWithEmailAndPassword(auth, email.trim(), mdp);
  await sendEmailVerification(r.user);
}
export const deconnecter = () => signOut(auth);
export const reinitialiserMdp = (email) => sendPasswordResetEmail(auth, email.trim());
export const envoyerVerification = () => sendEmailVerification(auth.currentUser);
export async function verificationFaite() {
  const u = auth.currentUser;
  if (!u) return false;
  await u.reload();
  if (u.emailVerified) await u.getIdToken(true); // le jeton doit porter la vérification pour les règles
  return u.emailVerified;
}

// --- Profil (pseudo) ---
export async function lireProfil(uid) {
  const s = await getDoc(doc(db, 'profils', uid));
  return s.exists() ? { uid, ...s.data() } : null;
}
export const creerProfil = (uid, pseudo) =>
  setDoc(doc(db, 'profils', uid), { pseudo, creeLe: serverTimestamp(), dernierMessage: serverTimestamp() });
export const changerPseudo = (uid, pseudo) => updateDoc(doc(db, 'profils', uid), { pseudo });
export async function estExclu(uid) {
  try { return (await getDoc(doc(db, 'bannis', uid))).exists(); } catch { return false; }
}
// Membre actif du comité (modération) : le document « membres » de son propre e-mail lui est lisible.
export async function roleComite(email) {
  try {
    const s = await getDoc(doc(db, 'membres', email));
    if (!s.exists() || s.data().actif !== true) return null;
    return s.data().role === 'admin' ? 'admin' : 'membre';
  } catch { return null; }
}

// --- Salons ---
export function ecouterSalon(langue, rappel, surErreur) {
  const q = query(collection(db, 'salons', langue, 'messages'), orderBy('le', 'desc'), limit(60));
  return onSnapshot(q, (s) => {
    rappel(s.docs.map((d) => ({ id: d.id, ...d.data(), le: enDate(d.data().le) })).reverse());
  }, surErreur);
}
export async function envoyer(langue, profil, texte) {
  const lot = writeBatch(db);
  lot.update(doc(db, 'profils', profil.uid), { dernierMessage: serverTimestamp() });
  lot.set(doc(collection(db, 'salons', langue, 'messages')), {
    uid: profil.uid, pseudo: profil.pseudo, texte, le: serverTimestamp(), masque: false,
  });
  await lot.commit();
}
export const effacerMessage = (langue, id) => deleteDoc(doc(db, 'salons', langue, 'messages', id));
export const masquer = (langue, id, uid, valeur) =>
  updateDoc(doc(db, 'salons', langue, 'messages', id), { masque: valeur, masquePar: uid });
export const signaler = (langue, messageId, motif, uid) =>
  addDoc(collection(db, 'signalements'), { langue, messageId, motif, par: uid, le: serverTimestamp() });

// --- Modération (comité) ---
export async function listerSignalements() {
  const s = await getDocs(query(collection(db, 'signalements'), orderBy('le', 'desc'), limit(50)));
  const liste = s.docs.map((d) => ({ id: d.id, ...d.data(), le: enDate(d.data().le) }));
  for (const r of liste) {
    try {
      const m = await getDoc(doc(db, 'salons', r.langue, 'messages', r.messageId));
      r.message = m.exists() ? { id: m.id, ...m.data(), le: enDate(m.data().le) } : null;
    } catch { r.message = null; }
  }
  return liste;
}
export const classerSignalement = (id) => deleteDoc(doc(db, 'signalements', id));
export const exclure = (uidCible, motif, uidAdmin) =>
  setDoc(doc(db, 'bannis', uidCible), { par: uidAdmin, le: serverTimestamp(), motif });

// --- Supprimer son compte : ses messages, son profil, puis le compte lui-même ---
export async function supprimerCompte(mdp) {
  const u = auth.currentUser;
  if (!u) return;
  if (mdp) await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, mdp));
  for (const langue of ['dan', 'toura']) {
    try {
      const s = await getDocs(query(collection(db, 'salons', langue, 'messages'), where('uid', '==', u.uid)));
      for (const d of s.docs) await deleteDoc(d.ref);
    } catch { /* compte exclu : l'administrateur efface ses messages */ }
  }
  await deleteDoc(doc(db, 'profils', u.uid)).catch(() => {});
  await deleteUser(u);
}

export function messageErreur(e) {
  const code = (e && e.code) || '';
  const table = {
    'auth/invalid-credential': 'E-mail ou mot de passe incorrect.',
    'auth/invalid-email': "Cette adresse e-mail n'est pas valide.",
    'auth/email-already-in-use': 'Un compte existe déjà avec cette adresse. Connectez-vous, ou cliquez sur « Mot de passe oublié ? ».',
    'auth/weak-password': 'Mot de passe trop court : 8 caractères au moins.',
    'auth/operation-not-allowed': "Les inscriptions ne sont pas encore ouvertes. Revenez bientôt.",
    'auth/admin-restricted-operation': "Les inscriptions ne sont pas encore ouvertes. Revenez bientôt.",
    'auth/user-disabled': 'Ce compte a été désactivé.',
    'auth/too-many-requests': 'Trop de tentatives. Patientez quelques minutes puis réessayez.',
    'auth/network-request-failed': 'Pas de connexion Internet. Vérifiez le réseau puis réessayez.',
    'auth/missing-email': "Indiquez d'abord votre adresse e-mail.",
    'auth/requires-recent-login': 'Par sécurité, retapez votre mot de passe.',
    'permission-denied': 'Action refusée. Attendez quelques secondes entre deux messages, puis réessayez.',
    'unavailable': 'Serveur injoignable. Vérifiez la connexion Internet.',
    'resource-exhausted': 'Limite gratuite du jour atteinte. Réessayez demain.',
  };
  return table[code] || `Une erreur est survenue (${code || (e && e.message) || 'inconnue'}).`;
}
export const APERCU = false;
