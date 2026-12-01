"""MinDéWoo — génère les icônes de l'application installable (PWA) à partir du motif du pagne.

Couleurs = celles de css/tokens.css (encre, indigo tissé, bleu délavé, coton, braise, or de parure).
Aucune photo : uniquement des bandes tissées dessinées.
Utilisation : python outils/generer_icones.py   (nécessite Pillow)
"""
import os
from PIL import Image, ImageDraw

ENCRE = (23, 27, 46)
INDIGO = (48, 53, 102)
DELAVE = (110, 118, 160)
COTON = (242, 237, 226)
BRAISE = (183, 67, 30)
OR = (192, 139, 62)

# Chaque bande : suite de (couleur, hauteur relative) répétée verticalement.
BANDES = [
    [(INDIGO, 22), (COTON, 3), (DELAVE, 9), (COTON, 3)],
    [(COTON, 6), (INDIGO, 24), (BRAISE, 6), (INDIGO, 8)],
    [(DELAVE, 14), (ENCRE, 4), (COTON, 3), (ENCRE, 4)],
    [(INDIGO, 18), (OR, 4), (INDIGO, 18), (COTON, 3)],
    [(BRAISE, 8), (INDIGO, 26), (COTON, 3), (INDIGO, 15)],
]

SORTIE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app", "icones")


def dessiner(taille, zone_sure):
    """zone_sure : fraction du carré occupée par le pagne (0.8 max pour une icône « maskable »)."""
    fois = 4  # sur-échantillonnage pour des bords nets
    t = taille * fois
    im = Image.new("RGB", (t, t), ENCRE)
    d = ImageDraw.Draw(im)
    cote = int(t * zone_sure)
    x0 = (t - cote) // 2
    y0 = (t - cote) // 2
    ecart = max(2, cote // 60)
    largeur = (cote - ecart * (len(BANDES) - 1)) / len(BANDES)
    echelle = cote / 200  # hauteurs relatives -> pixels
    for i, motif in enumerate(BANDES):
        bx = int(x0 + i * (largeur + ecart))
        by = y0 + (i % 2) * int(6 * echelle)  # léger décalage, comme des bandes cousues
        y = by
        k = 0
        while y < y0 + cote:
            couleur, h = motif[k % len(motif)]
            h = max(1, int(h * echelle))
            d.rectangle([bx, y, int(bx + largeur) - 1, min(y + h, y0 + cote) - 1], fill=couleur)
            y += h
            k += 1
    return im.resize((taille, taille), Image.LANCZOS)


def main():
    os.makedirs(SORTIE, exist_ok=True)
    dessiner(192, 0.86).save(os.path.join(SORTIE, "icone-192.png"))
    dessiner(512, 0.86).save(os.path.join(SORTIE, "icone-512.png"))
    dessiner(512, 0.66).save(os.path.join(SORTIE, "icone-maskable-512.png"))
    dessiner(180, 0.80).save(os.path.join(SORTIE, "apple-touch-icon.png"))
    dessiner(48, 0.90).save(os.path.join(SORTIE, "favicon-48.png"))
    print("Icônes écrites dans", SORTIE)


if __name__ == "__main__":
    main()
