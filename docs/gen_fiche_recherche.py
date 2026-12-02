"""MinDéWoo — génère docs/fiche-recherche.html : la fiche unique de tout le travail scientifique restant
(données à rechercher, recueillir et saisir dans la console du comité).

Source : content/curriculum/programme.json (unités, pistes, spécificités sourcées des langues).
Aucune donnée de langue n'est écrite ici : la fiche dit QUOI recueillir, jamais les mots eux-mêmes.
Utilisation : python docs/gen_fiche_recherche.py
"""
import html
import json
import os

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROG = json.load(open(os.path.join(RACINE, 'content', 'curriculum', 'programme.json'), encoding='utf-8'))
e = html.escape

# Ce qu'il faut recueillir pour chaque piste du programme, et le type de fiche correspondant dans la console.
PAR_PISTE = {
    'sons': ('Fiche phonologique', 'le son ou le ton travaillé, avec au moins 5 paires minimales enregistrées'),
    'ecriture': ('Point de grammaire (piste Écriture)', 'la règle d\'orthographe et au moins 5 exemples écrits et enregistrés'),
    'lexique': ('Entrée lexicale', 'environ 15 mots du thème : forme, tons, sens, un exemple, 3 voix'),
    'grammaire': ('Point de grammaire', 'la règle expliquée simplement et au moins 4 exemples glosés'),
    'sens': ('Entrée lexicale (sens multiples) ou Point de grammaire (piste Sens)', 'les sens et emplois imagés, avec exemples'),
    'usage': ('Situation de communication', 'une scène réelle : qui parle à qui, 4 à 8 répliques, une voix par réplique, ce qu\'il faut éviter'),
    'discours': ('Texte oral', 'un récit, conte ou dialogue transcrit, traduit et enregistré en entier'),
    'milieu': ('Récit historique / Lieu / Entrée lexicale', 'le contexte culturel ou géographique, avec ses sources'),
}

DECISIONS = [
    ('Norme de référence du dan', 'gouèta, blo, ou deux parcours parallèles (voir Vydrin 2021).'),
    ('Dialecte de référence du toura', 'parmi Naò, Boo, Yiligele, Gwéò, Wáádú, Guse.'),
    ('Orthographe officielle', "adoption formelle de l'alphabet, de la notation des tons et de la nasalité, et des règles de découpage des mots (Idiatov pour le toura)."),
    ('Conventions de glose', 'abréviations de Leipzig retenues pour le dan et le toura (liste partagée par tout le comité).'),
    ('Liste de fréquence', 'première liste des 500 mots les plus courants, pour ordonner le vocabulaire des bandes 1 et 2.'),
    ('Contenus culturels', 'ce qui peut être enseigné publiquement, et ce qui reste réservé (jamais publié).'),
    ('Deuxième membre du comité', 'au moins un second membre par langue, pour valider les fiches.'),
]

LANCEMENT = [
    ('Bande 0 complète (6 unités)', 'sons, tons, écriture, salutations, se présenter', 'dan puis toura'),
    ('Bande 1 complète (12 unités)', 'famille, corps, nombres, possession, lieux du village…', 'dan puis toura'),
    ('Lexique', '180 mots (bandes 0 et 1), 3 voix chacun', 'au moins 2 mots validés par unité pour l\'ouvrir'),
    ('Paires minimales', '30 paires (tons et voyelles)', 'pour l\'unité « La musique des mots »'),
    ('Scènes de conversation', '6 scènes, une voix par réplique', 'salutations, présentation, famille, marché…'),
    ('Histoire', '5 récits sourcés', 'la langue, le peuple, Man, Biankouma, Sipilou'),
    ('Carte', '30 villages et villes, avec la variété parlée', 'coordonnées prises sur la carte de la console'),
]

SITUATIONS = [
    "Saluer un aîné le matin, à midi, le soir", "Saluer un camarade ; répondre à une salutation",
    "Se présenter ; demander le nom de quelqu'un", "Présenter sa famille", "Remercier ; s'excuser",
    "Demander son chemin dans le village", "Acheter et marchander au marché", "Rendre visite à un aîné ; être reçu",
    "Inviter à manger ; accepter ou refuser poliment", "Présenter des condoléances", "Féliciter (naissance, mariage)",
    "Prendre congé ; souhaiter bonne route", "Au téléphone avec un parent en ville", "Demander de l'aide ; proposer son aide",
]
GENRES = ['Contes (avec le contexte où on les raconte)', 'Proverbes (sens, situation d\'emploi)', 'Devinettes',
          'Chants (avec l\'accord des auteurs ou gardiens)', 'Récits de vie et souvenirs', 'Dialogues de la vie quotidienne',
          'Paroles cérémonielles (seulement si leur diffusion est permise)']
HISTOIRE = ["Origine et histoire de la langue et de ses variétés", "Histoire du peuple dan (yacouba) et du peuple toura",
            "Histoire de Man, de Biankouma, de Sipilou et des autres villes de la communauté",
            "Grandes figures et personnages historiques", "Traditions et fêtes (ce qui peut être dit publiquement)",
            "Écriture de la langue : histoire de l'alphabet et des premiers écrits", "La langue aujourd'hui : diaspora, médias, école"]
LIEUX = ["Régions et départements où la langue est parlée (dan : Tonkpi ; toura : département de Biankouma)",
         "Sous-préfectures et grandes villes", "Villages, avec la variété parlée dans chacun",
         "Zones où la langue est minoritaire ou en contact avec d'autres langues", "Quartiers de la diaspora (Abidjan, Yamoussoukro…)"]
VOIX = ["Consentement éclairé de chaque locuteur, avant l'enregistrement (diffusion publique, crédit souhaité)",
        "Pseudonyme par défaut ; nom réel seulement avec accord écrit",
        "Variété ou village d'origine noté pour chaque voix",
        "Diversité : au moins une voix de femme, une d'homme, et des âges différents pour chaque mot",
        "Pièce calme, micro à 20 cm, mot dit deux fois avec une pause",
        "Textes réservés marqués « ne pas diffuser » dans la console"]


def case(texte, detail=''):
    return f'<li><span class="case" aria-hidden="true"></span><span><b>{e(texte)}</b>{(" — " + e(detail)) if detail else ""}</span></li>'


def unites():
    noms_pistes = {p['id']: p['nom'] for p in PROG['pistes']}
    blocs = []
    for b in PROG['bandes']:
        lignes = []
        for u in b['unites']:
            besoins = ''.join(
                f'<li><span class="case" aria-hidden="true"></span><span><b>{e(noms_pistes.get(p, p))}</b> → <i>{e(PAR_PISTE[p][0])}</i> : {e(PAR_PISTE[p][1])}</span></li>'
                for p in u.get('pistes', []) if p in PAR_PISTE)
            lignes.append(f'''
      <article class="unite">
        <header><span class="id">{e(u["id"])}</span><h4>{e(u["titre"])}</h4>
          <span class="langues"><span class="case" aria-hidden="true"></span> dan <span class="case" aria-hidden="true"></span> toura</span></header>
        <p><b>Objectif :</b> {e(u.get("objectif", ""))}<br><b>Tâche finale :</b> {e(u.get("tache", ""))}</p>
        <ul class="cases">{besoins}</ul>
      </article>''')
        blocs.append(f'''
    <section class="bande">
      <h3>Bande {b["numero"]} — {e(b["nom"])} <small>{e(b.get("cecr", ""))} · {len(b["unites"])} unités</small></h3>
      <p class="intention">{e(b.get("intention", ""))}</p>
      {"".join(lignes)}
    </section>''')
    return ''.join(blocs)


def specificites():
    blocs = []
    titres = {'nom': 'Nom', 'locuteurs': 'Locuteurs', 'region': 'Région', 'normes': 'Normes', 'dialectes': 'Dialectes',
              'voyelles': 'Voyelles', 'consonnes': 'Consonnes', 'tons': 'Tons', 'ecriture': 'Écriture', 'grammaire': 'Grammaire'}
    a_faire = {
        'voyelles': 'une fiche phonologique par voyelle orale et nasale, avec paires minimales',
        'consonnes': 'une fiche par consonne particulière (labio-vélaires, labialisées, implosives), avec exemples enregistrés',
        'tons': 'une fiche par ton et par opposition de tons, avec au moins 5 paires minimales chacune',
        'grammaire': 'un point de grammaire pour chaque élément cité, avec au moins 4 exemples glosés',
        'ecriture': 'les règles d\'orthographe arrêtées par le comité, avec exemples',
        'dialectes': 'pour chaque variété : villages, différences notables, au moins une voix',
        'normes': 'la décision du comité sur la norme enseignée',
    }
    for cle, s in PROG.get('specificites', {}).items():
        lignes = ''.join(
            f'<li><span class="case" aria-hidden="true"></span><span><b>{e(titres.get(k, k))}</b> : {e(v)}'
            f'{"<br><i>À recueillir : " + e(a_faire[k]) + "</i>" if k in a_faire else ""}</span></li>'
            for k, v in s.items() if k != 'source')
        blocs.append(f'<section class="langue"><h3>{e(s.get("nom", cle))}</h3><ul class="cases">{lignes}</ul>'
                     f'<p class="source">Sources : {e(s.get("source", ""))}</p></section>')
    return ''.join(blocs)


def biblio():
    chemin = os.path.join(RACINE, 'docs', 'STRUCTURE-PEDAGOGIQUE.md')
    texte = open(chemin, encoding='utf-8').read()
    partie = texte.split('## 10. Bibliographie', 1)[-1]
    refs = [l[2:].strip() for l in partie.splitlines() if l.startswith('- ')]
    utiles = [r for r in refs if any(n in r for n in ('Bearth', 'Vydrin', 'Idiatov', 'Halaoui', 'Khachaturyan', 'Comrie', 'Himmelmann', 'UNESCO'))]
    return ''.join(f'<li><span class="case" aria-hidden="true"></span><span>{e(r).replace("*", "")}</span></li>' for r in utiles)


PAGE = f'''<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex">
<title>MinDéWoo — Fiche de recherche</title>
<meta name="description" content="Fiche de recherche de MinDéWoo : toutes les données scientifiques à recueillir pour le yacouba (dan) et le toura, et les décisions du comité.">
<link rel="icon" type="image/png" href="../app/icones/favicon-48.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Noto+Sans:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../css/tokens.css">
<link rel="stylesheet" href="../css/patterns.css">
<style>
  body {{ margin: 0; background: var(--bg); color: var(--texte); font-family: var(--police-texte); line-height: 1.55; }}
  main {{ max-width: 860px; margin: 0 auto; padding: var(--espace-6) var(--espace-5) var(--espace-8); }}
  h1, h2, h3, h4 {{ font-family: var(--police-titres); line-height: 1.2; }}
  h1 {{ font-size: var(--taille-3xl); margin: 0 0 var(--espace-2); }}
  h2 {{ font-size: var(--taille-xl); margin: var(--espace-7) 0 var(--espace-3); padding-top: var(--espace-3); border-top: 3px solid var(--braise); }}
  h3 {{ font-size: var(--taille-lg); margin: var(--espace-5) 0 var(--espace-2); }}
  h3 small {{ font-family: var(--police-texte); font-size: var(--taille-xs); color: var(--texte-att); font-weight: 700; letter-spacing: 0.05em; }}
  h4 {{ margin: 0; font-size: var(--taille-base); flex: 1; }}
  .chapeau {{ color: var(--texte-att); max-width: 64ch; }}
  .regle {{ background: var(--surface); border-left: 4px solid var(--braise); padding: var(--espace-3) var(--espace-4); border-radius: 0 var(--rayon-md) var(--rayon-md) 0; }}
  ul.cases {{ list-style: none; padding: 0; margin: var(--espace-2) 0; }}
  ul.cases li {{ display: flex; gap: 10px; align-items: flex-start; padding: 5px 0; break-inside: avoid; }}
  .case {{ width: 15px; height: 15px; border: 1.5px solid var(--texte-att); border-radius: 3px; flex-shrink: 0; margin-top: 4px; display: inline-block; vertical-align: -2px; }}
  table {{ width: 100%; border-collapse: collapse; font-size: var(--taille-sm); }}
  .defile {{ overflow-x: auto; max-width: 100%; }}
  th, td {{ text-align: left; padding: 8px; border-bottom: 1px solid var(--bordure); vertical-align: top; }}
  th {{ font-size: var(--taille-xs); text-transform: uppercase; letter-spacing: 0.05em; color: var(--texte-att); }}
  .unite {{ border: 1px solid var(--bordure); border-radius: var(--rayon-md); padding: var(--espace-3) var(--espace-4); margin: var(--espace-3) 0; background: var(--surface-elevee); break-inside: avoid; }}
  .unite header {{ display: flex; gap: var(--espace-3); align-items: baseline; flex-wrap: wrap; }}
  .unite .id {{ font-weight: 700; color: var(--braise-texte); font-size: var(--taille-sm); }}
  .unite .langues {{ font-size: var(--taille-xs); color: var(--texte-att); display: inline-flex; gap: 6px; align-items: center; }}
  .unite p {{ margin: var(--espace-2) 0; font-size: var(--taille-sm); }}
  .intention, .source {{ color: var(--texte-att); font-size: var(--taille-sm); }}
  .sommaire {{ columns: 2; font-size: var(--taille-sm); }}
  .sommaire a {{ color: var(--texte); }}
  .imprimer {{ font: inherit; font-weight: 700; padding: 10px 18px; border-radius: var(--rayon-md); border: none; background: var(--braise); color: var(--coton); cursor: pointer; }}
  @media print {{ .imprimer, .motif-tisse {{ display: none; }} body {{ background: #fff; color: #000; }} h2 {{ break-before: page; }} h2:first-of-type {{ break-before: auto; }} }}
</style>
</head>
<body>
<div class="motif-tisse"></div>
<main>
  <p style="font-size:var(--taille-xs);font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:var(--texte-att)">MinDéWoo · Comité scientifique</p>
  <h1>Fiche de recherche</h1>
  <p class="chapeau">Tout le travail scientifique qui reste à faire pour remplir MinDéWoo, en un seul document : les décisions à prendre,
  les données à rechercher et à recueillir, et l'endroit où les saisir dans la console du comité.
  Cochez au fur et à mesure (la page s'imprime).</p>
  <p><button class="imprimer" type="button" onclick="window.print()">Imprimer cette fiche</button></p>
  <p class="regle"><b>Règle d'or :</b> aucune donnée de langue n'est inventée ni générée par une machine. Chaque mot, phrase ou texte vient d'un
  locuteur ou d'une source citée, avec son consentement, puis il est validé par un second membre du comité avant d'être publié.</p>

  <nav class="sommaire" aria-label="Sommaire"><ol>
    <li><a href="#decisions">Décisions préalables du comité</a></li>
    <li><a href="#lancement">Objectifs pour le lancement</a></li>
    <li><a href="#langues">Ce que disent les sources (à vérifier et documenter)</a></li>
    <li><a href="#unites">Unité par unité : les 54 unités du programme</a></li>
    <li><a href="#situations">Situations de communication</a></li>
    <li><a href="#textes">Textes oraux</a></li>
    <li><a href="#histoire">Histoire</a></li>
    <li><a href="#carte">Carte linguistique</a></li>
    <li><a href="#voix">Voix et consentement</a></li>
    <li><a href="#saisie">Où saisir chaque donnée</a></li>
    <li><a href="#biblio">Ouvrages à consulter</a></li>
  </ol></nav>

  <h2 id="decisions">1. Décisions préalables du comité</h2>
  <p class="chapeau">À trancher avant la saisie en masse : elles s'appliquent à toutes les fiches.</p>
  <ul class="cases">{"".join(case(t, d) for t, d in DECISIONS)}</ul>

  <h2 id="lancement">2. Objectifs pour le lancement</h2>
  <div class="defile"><table><thead><tr><th></th><th>Objectif</th><th>Contenu</th><th>Remarque</th></tr></thead><tbody>
  {"".join(f'<tr><td><span class="case"></span></td><td><b>{e(a)}</b></td><td>{e(b)}</td><td>{e(c)}</td></tr>' for a, b, c in LANCEMENT)}
  </tbody></table></div>

  <h2 id="langues">3. Ce que disent les sources (à vérifier et documenter)</h2>
  <p class="chapeau">Faits déjà cités dans MinDéWoo d'après les publications. Chacun doit être confirmé par le comité et illustré par des fiches enregistrées.</p>
  {specificites()}

  <h2 id="unites">4. Unité par unité : les 54 unités du programme</h2>
  <p class="chapeau">Pour chaque unité, ce qu'il faut recueillir selon ses pistes, et le type de fiche à créer dans la console.
  Cochez « dan » et « toura » quand l'unité est complète dans chaque langue. Une unité s'ouvre sur le site dès que 2 mots enregistrés y sont validés.</p>
  {unites()}

  <h2 id="situations">5. Situations de communication</h2>
  <p class="chapeau">Console → « Situation de communication » : les personnes en présence, chaque réplique avec « Qui le dit ? », une voix par réplique, et ce qu'il faut éviter. Elles alimentent la conversation guidée.</p>
  <ul class="cases">{"".join(case(s) for s in SITUATIONS)}</ul>

  <h2 id="textes">6. Textes oraux</h2>
  <p class="chapeau">Console → « Texte oral » : transcription, traduction, contexte d'emploi, enregistrement complet (jusqu'à 6 minutes), et la case « Ne pas diffuser » si le texte est réservé.</p>
  <ul class="cases">{"".join(case(g) for g in GENRES)}</ul>

  <h2 id="histoire">7. Histoire</h2>
  <p class="chapeau">Console → « Récit historique » : en français, avec des sources précises. Distinguer ce que disent les travaux et ce qui relève de la tradition orale.</p>
  <ul class="cases">{"".join(case(h) for h in HISTOIRE)}</ul>

  <h2 id="carte">8. Carte linguistique</h2>
  <p class="chapeau">Console → « Lieu » : nom, nature (village, ville…), variété parlée, position touchée sur la carte, source.</p>
  <ul class="cases">{"".join(case(l) for l in LIEUX)}</ul>

  <h2 id="voix">9. Voix et consentement</h2>
  <ul class="cases">{"".join(case(v) for v in VOIX)}</ul>

  <h2 id="saisie">10. Où saisir chaque donnée</h2>
  <div class="defile"><table><thead><tr><th>Donnée</th><th>Dans la console</th><th>Apparaît sur le site</th></tr></thead><tbody>
    <tr><td>Mot, sens, exemples, voix</td><td>Entrée lexicale</td><td>Lexique, parcours, exercices, révision</td></tr>
    <tr><td>Son, ton, paires minimales</td><td>Fiche phonologique</td><td>Unités « Sons et tons » (bande 0)</td></tr>
    <tr><td>Règle de grammaire ou d'orthographe</td><td>Point de grammaire</td><td>Unités du programme</td></tr>
    <tr><td>Scène de la vie réelle</td><td>Situation de communication</td><td>Conversation guidée</td></tr>
    <tr><td>Conte, proverbe, chant, récit</td><td>Texte oral</td><td>Unités « Parole et récit »</td></tr>
    <tr><td>Histoire de la langue, du peuple, d'une ville</td><td>Récit historique</td><td>Page Histoire</td></tr>
    <tr><td>Village, ville, zone</td><td>Lieu</td><td>Carte linguistique</td></tr>
  </tbody></table></div>

  <h2 id="biblio">11. Ouvrages à consulter</h2>
  <ul class="cases">{biblio()}</ul>
  <p class="source">Bibliographie complète : docs/STRUCTURE-PEDAGOGIQUE.md. Fiche générée depuis content/curriculum/programme.json.</p>
</main>
</body>
</html>
'''

if __name__ == '__main__':
    sortie = os.path.join(RACINE, 'docs', 'fiche-recherche.html')
    open(sortie, 'w', encoding='utf-8').write(PAGE)
    print('Écrit :', sortie)
