// N’DéWoo — Intègre un fichier de publication (téléchargé depuis la console du comité,
// onglet « Publication ») dans le site public.
//
// Utilisation : node outils/integrer-publication.js "chemin/vers/mindewoo-publication-AAAA-MM-JJ.json"
//
// Écrit, pour chaque langue : content/<langue>/audio/* et un fichier par type de fiche :
// lexique.json, grammaire.json, pragmatique.json, textes-oraux.json, phonologie.json, lieux.json, histoire.json, alphabet.json.
// Le fichier de publication contient TOUTES les fiches validées : il remplace donc le contenu
// précédent (les voix qui ne sont plus référencées sont retirées).

const fs = require('fs');
const path = require('path');

const source = process.argv[2];
if (!source) {
  console.error('Indiquez le fichier de publication : node outils/integrer-publication.js <fichier.json>');
  process.exit(1);
}
const paquet = JSON.parse(fs.readFileSync(source, 'utf8'));
if (paquet.format !== 'mindewoo-publication' || ![1, 2].includes(paquet.version)) {
  console.error("Ce fichier n'est pas un fichier de publication N’DéWoo.");
  process.exit(1);
}

const racine = path.join(__dirname, '..', 'content');
const LANGUES_DOSSIERS = { dan: 'yacouba', toura: 'toura', gouro: 'gouro' };
const FICHIERS = {
  entreeLexicale: 'lexique.json', pointDeGrammaire: 'grammaire.json', situationPragmatique: 'pragmatique.json',
  texteOral: 'textes-oraux.json', fichePhonologique: 'phonologie.json',
  lieu: 'lieux.json', histoire: 'histoire.json', sonAlphabet: 'alphabet.json',
};
const TITRES = { entreeLexicale: 'forme', pointDeGrammaire: 'titre', situationPragmatique: 'situation', texteOral: 'titre', fichePhonologique: 'unite', lieu: 'nom', histoire: 'titre', sonAlphabet: 'forme' };
for (const f of paquet.fiches) f.type = f.type || 'entreeLexicale'; // version 1 : entrées lexicales seulement
const sur = (nom) => /^[A-Za-z0-9_-]+-\d+\.(webm|ogg|m4a)$/.test(nom);

// Contrôles de sécurité avant toute écriture.
for (const f of paquet.fiches) {
  if (!f.tracabilite || f.tracabilite.statut !== 'valide' || !f.tracabilite.validePar) {
    console.error(`Fiche ${f.id} refusée : pas de validation par un second membre.`);
    process.exit(1);
  }
  if (!FICHIERS[f.type]) { console.error(`Fiche ${f.id} refusée : type inconnu (${f.type}).`); process.exit(1); }
  if (f.restreint) { console.error(`Fiche ${f.id} refusée : texte réservé aux archives.`); process.exit(1); }
  if (f.tracabilite.validePar === f.tracabilite.saisiPar) {
    console.error(`Fiche ${f.id} refusée : validée par son propre auteur.`);
    process.exit(1);
  }
  for (const e of f.enregistrements || []) {
    if (e.consentement !== true) { console.error(`Voix ${e.fichier} refusée : consentement absent.`); process.exit(1); }
    if (/@/.test(JSON.stringify(e.locuteur))) { console.error(`Voix ${e.fichier} refusée : adresse e-mail dans les données du locuteur.`); process.exit(1); }
  }
}
if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(JSON.stringify(paquet.fiches))) {
  console.error('Refusé : une adresse e-mail apparaît dans les fiches. Rien n\'a été écrit.');
  process.exit(1);
}

let total = 0; let voix = 0;
for (const [langue, dossier] of Object.entries(LANGUES_DOSSIERS)) {
  const fiches = paquet.fiches.filter((f) => f.langue === langue);
  const dir = path.join(racine, dossier);
  const dirAudio = path.join(dir, 'audio');
  if (!fiches.length && !Object.values(FICHIERS).some((n) => fs.existsSync(path.join(dir, n)))) continue;
  fs.mkdirSync(dirAudio, { recursive: true });

  const gardes = new Set();
  for (const [cle, base64] of Object.entries(paquet.audios)) {
    if (!cle.startsWith(`${langue}/audio/`)) continue;
    const nom = cle.slice(`${langue}/audio/`.length);
    if (!sur(nom)) { console.error(`Nom de fichier audio inattendu : ${nom}`); process.exit(1); }
    fs.writeFileSync(path.join(dirAudio, nom), Buffer.from(base64, 'base64'));
    gardes.add(nom); voix++;
  }
  for (const nom of fs.readdirSync(dirAudio)) {
    if (!gardes.has(nom)) fs.unlinkSync(path.join(dirAudio, nom));
  }
  for (const [type, nomFichier] of Object.entries(FICHIERS)) {
    const duType = fiches.filter((f) => f.type === type);
    const chemin = path.join(dir, nomFichier);
    // Le lexique existe toujours (éventuellement vide) : l'application le lit sans erreur.
    // Tous les fichiers existent toujours, éventuellement vides : le site et l'espace chercheurs les lisent sans erreur.
    const cle = TITRES[type];
    const contenu = {
      langue, type, misAJour: paquet.exporteLe,
      note: 'Contenu validé par le comité scientifique de N’DéWoo (double validation). Ne pas modifier à la main : utiliser la console du comité.',
      entrees: duType.sort((a, b) => String(a[cle] || '').localeCompare(String(b[cle] || ''))),
    };
    fs.writeFileSync(chemin, `${JSON.stringify(contenu, null, 2)}\n`);
    console.log(`${dossier}/${nomFichier} : ${duType.length} fiche(s)`);
  }
  total += fiches.length;
}
console.log(`Terminé : ${total} fiche(s), ${voix} voix.`);
