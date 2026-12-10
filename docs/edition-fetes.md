# Édition fêtes — « Les fêtes, à ton image »

Expérience éditoriale temporaire de fin d'année (brief de la propriétaire du 10/12/2026). Elle remplace le premier « coin des fêtes »
(`coinDesFetes.ts`, `FetesScreen.tsx`), livré le même jour.

## Arbitrages

| Date | Décision |
| --- | --- |
| 10/12/2026 | Visuel du hero : une photo d'ambiance, sans mannequin ni verre (loi Évin) — Pexels 257855, des paquets emballés de bordeaux et d'ivoire, noués de rubans champagne. |
| 10/12/2026 | Les occasions de l'édition, traduites pour le moteur unique : Repas de Noël = soirée polyvalente (formalité 3) ; Réveillon du Nouvel An = soirée habillée (formalité 4) ; Soirée de fêtes = soirée polyvalente, habillée si l'ambiance est « Touche festive » ; Brunch et retrouvailles = quotidien soigné. |
| 10/12/2026 | Environ 60 pièces ajoutées au catalogue (ci-dessous), gelées jusqu'à la validation de leurs visuels. |
| 10/12/2026 | Pas de nouvelle règle morphologique dans ce lot : l'édition reprend les règles existantes (coupes préférées, silhouette ronde, directions A et V, mise en valeur), sans rien interdire. Volumes, longueurs et place des détails feront l'objet d'une mesure et d'un arbitrage à part. |

## Le catalogue de l'édition

61 pièces (39 femme, 22 homme), dans `scripts/edition-fetes-catalogue.mjs` ; le SQL qu'il produit est `docs/edition-fetes-catalogue.sql`
(pièces gelées, visuels à générer dans l'administration). Aucune colonne nouvelle : l'ambiance et l'intensité d'une pièce se lisent sur
son nom et sa matière, comme les autres familles de pièces.

| Ambiance | Mots lus | Exemples |
| --- | --- | --- |
| Élégance des fêtes | velours (pas côtelé), satin, cachemire, tweed | Blazer en velours vert forêt, Pantalon large en satin noir |
| Touche festive (pièce forte) | sequins, lamé, métallisé, strass, lurex, dentelle | Jupe midi plissée métallisée, Top à sequins champagne |
| Esprit de Noël, discret | jacquard, flocons, tartan | Pull jacquard à flocons marine, Jupe plissée en tartan |
| Esprit de Noël, à fond (pièce forte) | « pull de Noël », rennes, bonhomme de neige, sapins | Pull de Noël oversize à rennes |

Couverture mesurée sur la liste : chaque style a au moins une pièce d'élégance. Manquent un pull de Noël « à fond » en femme
Minimaliste, Bohème, Preppy et Glamour, et en homme Minimaliste et Bohème ; la femme Glamour n'a aucune pièce « Esprit de Noël ».
Proposé, à valider : pour « Oui, à fond ! », un style sans pull de Noël prend celui de son genre le plus proche.


## Photos

| Fichier | Source |
| --- | --- |
| `public/images/fetes/hero-fetes.webp` | Pexels 257855, « Close-up of Christmas Decorations », https://www.pexels.com/photo/close-up-of-christmas-decorations-257855/ — licence Pexels. Copie redimensionnée en 1600 × 1067, WebP qualité 0,8 (81 Ko) ; l'original n'est pas retouché. |
