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

## Ce qui est construit (10/12/2026)

- **Accueil** : une grande carte sous la tenue du jour (photo d'ambiance, « Les fêtes, à ton image », l'accroche, « Découvrir
  l'édition fêtes »), du 1er décembre au 2 janvier, pour aujourd'hui seulement.
- **La page** (`FetesScreen.tsx`), dans l'ordre du brief : le hero, l'occasion (4), l'ambiance (3, sans hiérarchie, OBLIGATOIRE
  depuis le 11/12/2026), « Envie d'un pull de Noël ? » (pour le repas de Noël et le brunch seulement, obligatoire alors), puis, une fois
  ces choix faits (avant : le titre seul), trois looks composés par le moteur, chacun avec le détail de ses pièces : « Dans
  ton dressing », lien « Acheter » (partenaire) quand il existe, sinon « Suggestion ». Les choix sont gardés sur l'appareil
  (`choixFetes.ts`). États vides : sans style au profil, et sans look complet pour l'occasion.
- **La tenue d'un évènement** : « Voir la tenue » ouvre la page Tenue sur l'occasion du moteur, avec la date de l'évènement (24 et 31
  décembre, tant qu'ils ne sont pas passés) à la place du jour, sans manteau ni « Pour l'extérieur », et « Planifier cette tenue » :
  Planifier s'ouvre avec la tenue, l'occasion et la date préremplies. « Planifier cette tenue » remplace aussi « Porter cette tenue » pour
  tout jour à venir (demandé le 10/12/2026).
- **Les règles** (`editionFetes.ts`) : un seul moteur (genererTenueHumeur → generateOutfitWithFallback) ; ce module compose le pool
  (dressing + capsule + pièces de fête du style, sans manteau) et départage les tirages : note du moteur (morphologie déclarée, coupes
  préférées, colorimétrie) + 12 points par pièce de l'ambiance choisie (deux au plus) + 30 pour un vrai pull de Noël quand on l'a voulu
  « à fond », 15 pour un motif discret quand on l'a voulu discret − 25 par pièce forte au-delà de la première. « Sans » et « discret »
  n'ajoutent aucun vrai pull de Noël du catalogue (ceux du dressing restent). « À fond » dans un style sans pull de Noël : ceux du genre.
  Aucune pièce n'est interdite à une morphologie.
- **Le nom d'un look** (11/12/2026, à la place de « Look 1, 2, 3 ») : son caractère seul, lu sur ses pièces (`nomsDesLooks`) — À
  paillettes, En velours, En satin, En soie, En dentelle, Pull de Noël, En jacquard, En tweed, En cachemire, Tout en noir, En rouge,
  En bordeaux, En vert, puis (ajoutés au rendu) En blanc, En bleu, En camel, En gris, En robe, En jupe, En combinaison, En pantalon ;
  sinon l'ambiance (Chic, Festif, Esprit de Noël). Deux looks ne portent pas le même nom ; en dernier recours,
  un numéro.
- **La réponse au pull se voit** (12/12/2026, signalé : « Oui, à fond ! » sans pull de Noël dans les looks) : la moitié des tirages ne
  garde, parmi les pulls, que ceux qui répondent (à fond, ou motif discret), et les looks qui portent ce pull passent devant. Mesuré
  dans la même exécution (8 styles femme × repas de Noël et brunch × 5 répétitions, pool avec six pulls unis en concurrence) : looks
  avec le pull voulu, « à fond » 78–82 % → 88–92 %, « discret » 46–56 % → 60–71 %. Les autres sont des robes, ou des jupes avec un
  haut, posés seulement quand il manque des looks avec le pull. Leviers de mesure : `sansPoolDuPull`, `sansTriDuPull`.
- **Pas de pull de Noël hors Noël** (11/12/2026) : le Nouvel An et la soirée de fêtes écartent tout pull de Noël ; en dehors de
  l'édition, l'occasion « Soirée » de la tenue du jour et de Planifier aussi, sauf le 24 et le 25 décembre (`sansPullDeNoelHorsNoel`).
- **« Oui, à fond ! »** (11/12/2026, demandé : « retire oui à fond si aucun pull de Noël ») n'est proposé que s'il existe un vrai pull
  de Noël — au dressing, ou au catalogue de l'univers déclaré (`pullDeNoelAFondDisponible`). Une pièce gelée n'est pas au catalogue
  servi : tant que les pulls de Noël de l'édition sont gelés, le choix n'apparaît pas. Une réponse « à fond » gardée sur l'appareil
  compte alors comme « pas de réponse », et revient quand un pull de Noël est disponible.
- **Désactiver** : `EDITION_FETES_ACTIVE = false` (editionFetes.ts) retire la carte et la page ; les looks enregistrés restent. Éteinte le 01/01/2027 à la demande de la propriétaire ; la remettre à `true` la rouvre du 1er décembre au 2 janvier.

**NON DÉMONTRÉ** : la qualité des looks sur le catalogue réel. Les 61 pièces sont gelées tant que leurs visuels ne sont pas validés ;
la mesure par style (comme `coin-des-fetes.audit.ts` pour le premier coin, retiré avec lui) est à faire une fois dégelées. **ARBITRAGE
À CONFIRMER** : le repli « à fond » sur les pulls de Noël du genre, et les poids ci-dessus.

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

## Mesure par style (10/12/2026, `scripts/edition-fetes.audit.ts`)

Conditions gelées : catalogue réel non gelé (dont les 61 pièces de l'édition), dressing vide (capsule d'hiver seule), météo d'hiver type,
16 tirages par composition, graine fixée. Un vrai dressing change ces chiffres : rien ne s'extrapole hors de ce scénario.

| Composition | Looks | Avec une pièce de l'édition | Avec ce qui est demandé | Plus d'une pièce forte |
|---|---|---|---|---|
| Repas de Noël | 45/48 | 40 | 40 | 4 |
| Réveillon | 45/48 | 42 | 42 | 10 |
| Soirée de fêtes | 45/48 | 36 | 36 | 6 |
| Brunch | 48/48 | 23 | 27 | 0 |
| Repas + élégance | 45/48 | 40 | 37 | 6 |
| Réveillon + festive | 45/48 | 43 | 19 | 9 |
| Brunch + Noël | 48/48 | 35 | 35 | 0 |
| Brunch + pull discret | 48/48 | 35 | 33 | 0 |
| Brunch + pull à fond | 48/48 | 37 | 34 | 3 |
| Repas + pull à fond | 45/48 | 40 | 32 | 6 |

DÉMONTRÉ dans ce scénario :
- homme minimaliste : aucun look pour le repas, le réveillon et la soirée (les trois looks manquants du total) ;
- femme casual chic : aucune pièce de l'édition à l'ouverture des trois occasions du soir ;
- créatif (femme et homme) et streetwear (homme surtout) : jusqu'à trois looks sur trois avec plus d'une pièce forte ;
- ambiance festive : le catalogue n'a aucune pièce festive pour le style de cinq styles homme sur sept et pour femme preppy ;
- femme romantique et glamour : ambiance Noël et pull discret au brunch sans pièce correspondante ;
- homme créatif : aucune pièce de l'édition dans les quatre compositions du brunch.

NON DÉMONTRÉ : l'effet d'un levier (bonus, pénalité, pièces ajoutées) — aucun n'a été mesuré.

### Complément de 12 pièces (1444–1455) : avant / après, même exécution (10/12/2026)

Mêmes conditions que ci-dessus ; seul levier : le complément, lu encore gelé.

| Composition | Demandé avant | Demandé après |
|---|---|---|
| Réveillon + festive | 19 | 21 |
| Brunch + Noël | 35 | 40 |
| Brunch + pull discret | 33 | 39 |
| Brunch + pull à fond | 34 | 32 |
| Soirée de fêtes | 36 | 37 |

DÉMONTRÉ dans ce scénario :
- femme romantique et glamour : brunch + Noël et brunch + pull discret passent de 0 à 2 ou 3 looks sur 3 avec la pièce demandée ;
- homme casual chic et classique chic : 1 look festif sur 3 au réveillon (0 avant) ;
- homme bohème, homme preppy et femme preppy : toujours 0 au réveillon + festive. Leurs pièces festives sont de formalité casual chic, en dessous
  d'une soirée habillée ; elles servent le repas et la soirée de fêtes ;
- homme minimaliste : toujours aucun look du soir. Les derbies n'entrent ni dans sa capsule ni dans les pièces de fête (aucune ambiance) ;
  ajoutées de force au pool, elles donnent 3 looks sur 3 au repas de Noël ;
- effet de bord : femme romantique, brunch + pull à fond, 2 → 0 looks avec le pull demandé.

### Leviers du compositeur : mesure du 11/12/2026

Mêmes conditions (catalogue non gelé, 980 pièces, dressing vide, capsule d'hiver, graines fixées), même exécution ; seul le compositeur
varie, par `reglages` (facultatif : omis, la composition est celle d'origine).

| Levier | Effet mesuré |
| --- | --- |
| Pénalité 60 (au lieu de 25) par pièce forte en plus | presque aucun : looks à plus d'une pièce forte inchangés le soir ; brunch + pull à fond 2 → 0, repas + pull à fond 7 → 4 |
| Écarter les tenues à plus d'une pièce forte | même effet que la pénalité : le soir, il ne reste presque jamais trois tenues sobres parmi les tirages |
| Bonus de 12 quand une tenue porte une pièce de fête (sans ambiance ni pull choisis) | brunch 23 → 39 looks avec une pièce de l'édition, soirée 37 → 42, repas 40 → 44, réveillon 42 → 45 ; femme casual chic 0 → 3 sur 3 aux quatre occasions ; homme et femme streetwear au brunch → 3 sur 3 ; aucun look de plus à plusieurs pièces fortes |

DÉMONTRÉ dans ce scénario : le bonus d'édition corrige l'ouverture de la page sans effet de bord mesuré ; la pénalité et le filtre ne
corrigent pas les pièces fortes du créatif et du streetwear, parce que presque toutes leurs tenues candidates en portent plusieurs
(pièces `statement` de leur capsule) : c'est le pool, pas la sélection.
NON DÉMONTRÉ : pourquoi l'homme créatif n'a aucune pièce de l'édition au brunch, même avec le bonus.

**Arbitré le 11/12/2026 : le bonus d'édition (12) est en service** (`BONUS_EDITION`). La pénalité et le filtre des pièces fortes restent
non appliqués : sans effet mesuré.

### Chaussures portables et sandales noires d'intérieur (11/12/2026)

Arbitré par la propriétaire : « si les chaussures du dressing ne sont pas adaptées il faut les remplacer par celles de la capsule » ;
« les sandales, si noires, peuvent être compatibles avec une tenue de fêtes en intérieur ». Mesuré par `scripts/chaussures-portables.audit.ts`
(avant / après, même exécution), sur un dressing de synthèse qui reproduit le cas signalé (cuissardes, sandales d'été, robe courte d'été) :

- tenue du jour : quotidien, travail et rendez-vous passent de 0 à 20 tenues complètes sur 20 (ballerines, baskets de la capsule) ;
  voyage, sport, cocooning inchangés ; dressing vide : pool identique pour les seize styles (DÉMONTRÉ) ;
- édition fêtes : des sandales à talons noires du dressing entrent dans 2 looks sur 3 au réveillon et à la soirée de fêtes, jamais au
  brunch ni dans la tenue du jour (DÉMONTRÉ).

Reste ouvert, hors de ce changement (NON corrigé) : en soirée d'hiver, la capsule casual chic + minimaliste + glamour n'a pour chaussure
habillée que des sandales à strass, écartées sous 15° : la tenue du jour « Soirée » part sans chaussures, même au dressing vide.

### R-B22 bis — sandales à talons noires en soirée d'hiver (11/12/2026)

Arbitré par la propriétaire : « les sandales peuvent se porter en hiver lors d'une soirée avec des collants », « collants si avec jupe,
sinon pantalon », « si les sandales ne sont pas noires, n'applique pas la règle ». En soirée, pour une femme, sous 15° et hors pluie,
des sandales à talons NOIRES restent possibles (dressing compris) : avec une robe ou une jupe, elles partent avec des collants ; avec un
pantalon, sans. Tests : `sandalesAvecCollants.test.ts`. Mesuré (`chaussures-portables.audit.ts`) : un dressing avec des sandales noires
les porte 20 fois sur 20 en soirée ; des sandales rouges ou à strass gris perle ne sont pas concernées.
