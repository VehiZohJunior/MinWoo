"""Écrit l'en-tête (menu + fil d'Ariane) et le pied de page communs dans toutes les pages publiques de N’DéWoo.

Usage (depuis la racine du dépôt) :  python outils/cadre.py
- Chaque page contient les repères <!-- cadre:entete --> ... <!-- /cadre:entete --> et <!-- cadre:pied --> ... <!-- /cadre:pied -->.
- Le script remplace ce qui se trouve entre les repères : pour changer le menu ou le pied de page, modifier CE fichier puis le relancer.
- VERSION doit suivre la VERSION du service hors connexion (app/sw.js) et les ?v= des autres fichiers.
"""
from html import escape
from pathlib import Path
import re

RACINE = Path(__file__).resolve().parent.parent
VERSION = '33'
DATE_SITE = '14 décembre 2026'

# Menu : (titre du groupe, [(libellé, chemin depuis la racine, dépend de la langue choisie)])
#        ou lien direct sans menu déroulant : (libellé, chemin, dépend de la langue choisie)
MENU = [
    ('Apprendre', [
        ('Choisir une langue', 'app/', False),
        ('Alphabet', 'app/alphabet.html', True),
        ('Programme', 'app/programme.html', False),
        ('Lexique', 'app/lexique.html', True),
        ('Mon profil', 'app/profil.html', False),
    ]),
    ('Découvrir', [
        ('Histoire', 'app/histoire.html', True),
        ('Géolinguistique', 'app/carte.html', True),
    ]),
    ('Pratiquer', [
        ('Conversation guidée', 'app/conversation.html', True),
        ('Atelier musique', 'app/musique.html', True),
        ('Atelier cinéma', 'app/cinema.html', True),
    ]),
    ('Librairie', 'app/librairie.html', True),
    ("Messagerie Lian'n", 'app/messagerie.html', False),
    ("Parler à l'IA N’DéWoo", 'app/parler-ia.html', False),
    ('Recherche', [
        ('Fondements scientifiques', 'fondements.html', False),
        ('Espace chercheurs', 'chercheurs.html', False),
        ("Charte de l'IA", 'charte-ia.html', False),
    ]),
    ('Le projet', [
        ('À propos', 'a-propos.html', False),
        ('Comité scientifique', 'comite-scientifique.html', False),
        ('Contribuer', 'contribuer.html', False),
        ('Espace du comité (connexion)', 'comite/', False),
        ('Confidentialité', 'confidentialite.html', False),
        ('Conditions générales', 'conditions-generales.html', False),
        ('Mentions légales', 'mentions-legales.html', False),
    ]),
]

SYMBOLE = '<span class="symbole" aria-hidden="true"><span class="tons"><i></i><i></i><i></i></span></span>'

LANGUE = object()  # repère : lien vers la page de la langue en cours (nom rempli par js/cadre.js)

# Fil d'Ariane de chaque page : éléments après « Accueil ». Texte seul = rubrique sans page ; le dernier = page en cours.
PAGES = {
    'index.html': None,
    '404.html': None,
    'fondements.html': ['Recherche', 'Fondements scientifiques'],
    'chercheurs.html': ['Recherche', 'Espace chercheurs'],
    'charte-ia.html': ['Recherche', "Charte de l'IA"],
    'a-propos.html': ['Le projet', 'À propos'],
    'comite-scientifique.html': ['Le projet', 'Comité scientifique'],
    'contribuer.html': ['Le projet', 'Contribuer'],
    'confidentialite.html': ['Le projet', 'Confidentialité'],
    'conditions-generales.html': ['Le projet', 'Conditions générales'],
    'mentions-legales.html': ['Le projet', 'Mentions légales'],
    'app/index.html': ['Apprendre', 'Choisir une langue'],
    'app/programme.html': ['Apprendre', 'Programme'],
    'app/profil.html': ['Apprendre', 'Mon profil'],
    'app/langue.html': [LANGUE],
    'app/parcours.html': [LANGUE, 'Parcours'],
    'app/alphabet.html': [LANGUE, 'Alphabet'],
    'app/lexique.html': [LANGUE, 'Lexique'],
    'app/histoire.html': [LANGUE, 'Histoire'],
    'app/carte.html': [LANGUE, 'Géolinguistique'],
    'app/librairie.html': [LANGUE, 'Librairie'],
    'app/conversation.html': [LANGUE, 'Conversation guidée'],
    'app/musique.html': [LANGUE, 'Atelier musique'],
    'app/cinema.html': [LANGUE, 'Atelier cinéma'],
    'app/parler-ia.html': ["Parler à l'IA N’DéWoo"],
    'app/messagerie.html': ["Messagerie Lian'n"],
}


# Fond photographique de chaque page (photos libres, crédits dans mentions-legales.html#photos).
FONDS = {
    'Apprendre': 'cascade', 'Découvrir': 'biankouma', 'Pratiquer': 'foret',
    'Recherche': 'nimba', 'Le projet': 'dent', 'Librairie': 'nimba',
}
FONDS_PAGES = {
    # Apprendre
    'app/index.html': 'dent-ciel', 'app/programme.html': 'lac', 'app/profil.html': 'bassin', 'app/langue.html': 'cascade',
    'app/parcours.html': 'chute', 'app/lexique.html': 'rochers', 'app/alphabet.html': 'bassin',
    # Découvrir
    'app/histoire.html': 'dent-foret', 'app/carte.html': 'vue-man', 'app/librairie.html': 'nimba',
    # Pratiquer
    'app/conversation.html': 'foret', 'app/musique.html': 'biankouma', 'app/cinema.html': 'zouan',
    'app/parler-ia.html': 'passerelle', 'app/messagerie.html': 'lac',
    # Recherche
    'fondements.html': 'nimba', 'chercheurs.html': 'rochers', 'charte-ia.html': 'chute',
    # Le projet
    'a-propos.html': 'dent', 'comite-scientifique.html': 'dent-ciel', 'contribuer.html': 'lac', '404.html': 'dent',
}


def fond_de(page):
    if page == 'index.html':
        return None  # l'accueil a sa propre photo (héros)
    if page in FONDS_PAGES:
        return FONDS_PAGES[page]
    chemin = PAGES.get(page) or []
    return FONDS.get(chemin[0] if chemin else '', 'cascade')


def prefixe(page):
    if page == '404.html':
        return '/MinWoo/'  # la page 404 est servie à n'importe quelle adresse : chemins absolus
    return '../' * page.count('/')


def lien(p, chemin):
    accueil = p or './'
    if chemin.startswith('#'):
        return accueil + chemin
    return p + chemin


def entete(page):
    p = prefixe(page)
    groupes = []
    for i, entree in enumerate(MENU):
        if isinstance(entree[1], str):  # lien direct
            titre, chemin, l = entree
            groupes.append(
                f'<li class="site-groupe"><a class="site-groupe-btn site-direct pilule" href="{escape(lien(p, chemin))}"{" data-cadre-l" if l else ""}>{escape(titre)}</a></li>')
            continue
        titre, liens = entree
        items = ''.join(
            f'<li><a href="{escape(lien(p, c))}"{" data-cadre-l" if l else ""}>{escape(t)}</a></li>' for t, c, l in liens)
        groupes.append(
            f'<li class="site-groupe"><button class="site-groupe-btn pilule" type="button" aria-expanded="false" aria-controls="site-g{i}">{escape(titre)}</button>'
            f'<ul class="site-liens" id="site-g{i}">{items}</ul></li>')
    ariane = ''
    fil = PAGES[page]
    if fil:
        elems = [f'<li><a href="{p or "./"}">Accueil</a></li>']
        for j, e in enumerate(fil):
            dernier = j == len(fil) - 1
            if e is LANGUE:
                courant = ' aria-current="page"' if dernier else ''
                elems.append(f'<li><a href="{p}app/langue.html" data-cadre-langue{courant}>Langue</a></li>')
            elif dernier:
                elems.append(f'<li><span aria-current="page">{escape(e)}</span></li>')
            else:
                elems.append(f'<li><span>{escape(e)}</span></li>')
        ariane = f'\n  <nav class="site-ariane" aria-label="Fil d\'Ariane"><ol>{"".join(elems)}</ol></nav>'
    fond = fond_de(page)
    calque = f'<div class="fond-page fond-{fond}" aria-hidden="true"></div>\n' if fond else ''
    return f'''<!-- cadre:entete -->
{calque}<a class="site-saut" href="#contenu">Aller au contenu</a>
<header class="site-entete">
  <div class="site-barre">
    <a class="marque site-marque" href="{p or './'}" aria-label="N’DéWoo, accueil">{SYMBOLE}<span class="nom">N’Dé<span class="accent">Woo</span></span></a>
    <button class="site-menu-btn" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
    <nav class="site-nav" id="site-nav" aria-label="Navigation principale">
      <ul class="site-groupes">{''.join(groupes)}</ul>
      <a class="btn pilule site-cta" href="{p}app/">Commencer à apprendre</a>
    </nav>
  </div>
{ariane}
</header>
<span id="contenu" tabindex="-1"></span>
<script type="module" src="{p}js/cadre.js?v={VERSION}"></script>
<!-- /cadre:entete -->'''


def pied(page):
    p = prefixe(page)
    return f'''<!-- cadre:pied -->
<footer class="site-pied">
  <div class="motif-tisse" aria-hidden="true"></div>
  <div class="site-pied-grille">
    <div class="site-pied-marque">
      <a class="marque" href="{p or './'}" aria-label="N’DéWoo, accueil">{SYMBOLE}<span class="nom">N’Dé<span class="accent">Woo</span></span></a>
      <p>Les langues mandé-sud de Côte d'Ivoire : yacouba (dan, ISO 639-3 dnj) et toura (neb). Chaque contenu en langue porte le visa du comité scientifique.</p>
    </div>
    <ul class="site-pied-liens" aria-label="Informations légales">
      <li><a class="pilule" href="{p}confidentialite.html">Confidentialité</a></li>
      <li><a class="pilule" href="{p}conditions-generales.html">Conditions générales</a></li>
      <li><a class="pilule" href="{p}mentions-legales.html">Mentions légales</a></li>
      <li hidden data-reglage-audience-li><button class="pilule" type="button" data-reglage-audience hidden>Mesure d'audience</button></li>
    </ul>
  </div>
  <div class="site-pied-bas">
    <div class="site-pied-bas-ligne">
      <span>© 2026 N’DéWoo · Éditeur : VEHI ZOH</span>
      <span>Version du site : {DATE_SITE}</span>
    </div>
  </div>
</footer>
<!-- /cadre:pied -->'''


def remplacer(texte, nom, bloc, page):
    motif = re.compile(rf'<!-- cadre:{nom} -->.*?<!-- /cadre:{nom} -->', re.S)
    if not motif.search(texte):
        raise SystemExit(f'{page} : repère <!-- cadre:{nom} --> introuvable')
    return motif.sub(lambda m: bloc, texte, count=1)


def main():
    for page in PAGES:
        f = RACINE / page
        t = f.read_text(encoding='utf-8')
        p = prefixe(page)
        feuille = f'<link rel="stylesheet" href="{p}css/cadre.css?v={VERSION}">'
        t = re.sub(r'<link rel="stylesheet" href="[^"]*css/cadre\.css[^"]*">', feuille, t)
        if feuille not in t:
            t = t.replace('</head>', f'{feuille}\n</head>', 1)
        t = remplacer(t, 'entete', entete(page), page)
        t = remplacer(t, 'pied', pied(page), page)
        f.write_text(t, encoding='utf-8', newline='')
        print('cadre écrit :', page)


if __name__ == '__main__':
    main()
