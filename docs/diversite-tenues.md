# Diversification de la tenue du jour sur cinq jours (01/10/2026)

## Pourquoi

« Tenue du jour » tirait chaque jour UN look indépendamment. Seule `worn` (jours
depuis le dernier porter VALIDÉ, R-S15) pesait dans le tirage, d'un facteur 1 à
4 ; jamais ce qui avait été RECOMMANDÉ sans être validé. Sur un dressing modeste,
la même chemise et le même jean ressortaient d'un jour à l'autre.

## Où ça se branche

`regen` (`store.tsx`), l'unique point de composition de la tenue du jour, appelle
`genererTenueDiversifiee` (`diversite.ts`) à la place du seul
`generateOutfitWithFallback`. Le moteur n'est pas modifié.

```
1. DATE            jour consulté → météo(D), occasion(D), fenêtre J-1…J-5
2. MÉTÉO + RÈGLES  generateOutfit : bornes de température, pluie, saison,
                   occasion, formalité, sport, cocooning — inchangé
3. CANDIDATS       16 tirages du même moteur : tous éligibles par construction
4. PERTINENCE      computeLookScore ; on garde ceux à 12 points du meilleur
5. DIVERSITÉ       score − pénalité de répétition (déterministe, explicable)
6. CHOIX           le plus haut ; égalité : le premier généré
```

La diversité ne rend jamais éligible une tenue que la météo écartait : elle ne
départage que des tenues déjà produites par le moteur. Sans historique, c'est le
tirage d'origine, inchangé.

## L'historique

- **porté** : `state.history` (`outfit_history`, avec la météo de la validation) ;
- **planifié** : `state.tenuesPlanifiees` (avec la prévision) ;
- **recommandé puis affiché** : `recommandationsRecentes.ts`, en localStorage par
  compte, élagué à 15 jours — la seule source ajoutée, parce que rien ne gardait
  une recommandation non validée (la tenue de chaque jour consulté ne vivait
  qu'en mémoire). Effacée avec le compte (`donneesLocales.ts`).
- la tenue affichée aujourd'hui entre à l'écart 0 : « Autre tenue » ne la
  reproposera pas.

## La pénalité

Par jour récent, `(pièces répétées + look) × facteur météo`, plafonnée à 100 au
total.

| | hier | J-2 | J-3 | J-4 | J-5 |
|---|---|---|---|---|---|
| pièce structurante répétée (haut, pull, bas, robe…) | 24 | 16 | 10 | 5 | 3 |
| accessoire, sac, bijou répété | 6 | 4 | 2 | 1 | 1 |
| chaussures, veste, manteau répétés | 3 | 1 | 0 | 0 | 0 |
| look identique (× récence 1 / .8 / .6 / .4 / .3) | 60 | 48 | 36 | 24 | 18 |
| mêmes pièces principales (idem) | 40 | 32 | 24 | 16 | 12 |
| une seule des deux pièces principales | 15 | 12 | 9 | 6 | 5 |

Facteur météo (le jour consulté contre le jour récent) : 1 si la température
diffère de 3° ou moins et que la pluie est la même ; 0,6 jusqu'à 6° ; 0,3 jusqu'à
10° ; 0,1 au-delà ; 0,25 si l'un des deux jours est pluvieux et pas l'autre.
Météo inconnue : 1 (on ne prétend pas une différence qu'on ne voit pas).

Une pièce commune à TOUS les candidats (un seul trench adapté) ajoute la même
pénalité partout et ne change donc pas le classement : la répétition imposée par
la météo n'est pas contrariée.

## Limites

- La météo du modèle n'a que la température et le libellé (`Weather`) : ni
  ressenti, ni vent.
- Le choix est déterministe sur les candidats ; les candidats viennent du moteur,
  qui tire toujours au hasard pondéré.
- Les 5 jours se lisent dans ce que l'appareil a vu : un jour jamais consulté,
  ni porté ni planifié, n'a pas d'historique.

## Les cartes de l'accueil (10/12/2026)

Les cartes du carrousel (Quotidien, Soirée…) passaient par le même moteur et la
même couche, mais l'app ne gardait d'un jour à l'autre que la tenue du jour :
une carte ne savait pas ce qu'elle avait proposé la veille.

Désormais chaque carte affichée est gardée sur l'appareil, jour par jour
(`ecrireCartes`, `recommandationsRecentes.ts`), et ses tenues des cinq jours
précédents entrent dans l'historique quand la même carte est tirée
(`recentsDeLaCarte`, paramètre `carte` de `regen`). Effacée avec le compte.

Mesure (`scripts/diversite-jours.audit.ts`, 16 styles, 3 graines, sept jours
travaillés de même météo, capsule d'hiver, dressing vide), même exécution :

| | reprise de la veille (travail / quotidien / soirée) | pièces principales distinctes | cartes vides |
|---|---|---|---|
| avant | 51 % / 69 % / 67 % | 5,7 / 8,4 / 4,4 | 50 |
| mémoire des cartes | 51 % / 6 % / 70 % | 5,7 / 11,1 / 4,9 | 4 |

**DÉMONTRÉ** dans ce scénario seulement. La carte Soirée n'y gagne rien : la
capsule d'hiver n'offre que 4 à 5 pièces principales de soirée par style. Non
mesuré sur un vrai dressing.

## « Autre tenue » vraiment autre, partout (23/12/2026)

Signalé en capture : sur une carte de l'accueil, « Autre tenue » rendait la même robe, les mêmes mocassins et une autre veste — alors que
les essais gratuits sont limités à deux par jour. Les cartes retenaient, parmi leurs tirages, la tenue la plus garnie ; seule la page
Tenue exigeait un autre socle (01/11/2026).

- **Cartes** (`plusDifferente`, `alternativesTenue.ts`) : un autre socle obligatoire ; puis, dans l'ordre, un socle jamais vu ces derniers jours (la
  même robe avec d'autres chaussures ne compte pas comme nouvelle), un socle absent
  des autres cartes, le moins de pièces principales reprises (chaussures et vestes comprises), la plus garnie. Même secours par la
  capsule que la page Tenue. La tenue quittée est retenue comme vue.
- **Page Tenue** (`choisirVariation`, `comparer`) : jusqu'à quatre tenues nouvelles comparées, celle qui reprend le moins de pièces.
- **Partout ailleurs, la même règle** (« les autres tenues seront iso partout ? ») : Composer compare vingt-quatre tirages au lieu de
  prendre le suivant ; Planifier compare quatre tenues nouvelles ; un style exploré exige aussi une autre base ; « Ajouter une tenue »
  d'une valise ne redonne jamais une tenue déjà proposée, et préfère une autre base, puis le moins de pièces à ajouter. Pendant un
  séjour, « Autre tenue » parcourt toujours les looks de la valise.
- **Quota** (`useQuotaTenues`) : l'autre tenue est cherchée AVANT le décompte. S'il n'y en a pas de vraiment différente, l'essai n'est
  pas décompté, l'abonnement n'est pas proposé, et l'écran le dit.

- **Un seul compteur** (24/12/2026, arbitré : « la règle doit être la même partout : au-delà de 2 on bloque pour inciter à prendre le
  Premium ») : accueil, Tenue, style exploré, Composer, Planifier et « Ajouter une tenue » d'une valise décomptent sur la même limite de
  deux par jour. Restent libres la première proposition d'un écran, un critère changé et la retouche à la main (flèches, glissement,
  Remplacer).

Le moteur et ses règles ne changent pas : on choisit autrement parmi ce qu'il compose.

Mesure, même exécution, mêmes graines (5 × 5 « Autre tenue » de suite, capsule Créatif femme d'hiver de `revue.json`, 8°) :

| | même base que la précédente | pièces principales reprises par tirage | base déjà montrée dans la série |
|---|---|---|---|
| quotidien, dressing vide | 3/25 → 0 | 3,2 → 1,0 | 9 → 0 |
| travail, dressing vide | 7/25 → 0 | 3,6 → 1,6 | 12 → 0 |
| soirée, dressing vide | 1/25 → 0 | 1,0 → 1,0 | 20 → 20 |
| quotidien, une robe, une paire, un sac | 4/25 → 0 | 3,8 → 1,8 | 13 → 1 |
| travail, une robe, une paire, un sac | 4/25 → 0 | 4,0 → 1,8 | 12 → 4 |

**DÉMONTRÉ** dans ce scénario seulement (les valeurs peuvent varier avec le catalogue). La soirée reste limitée par la capsule : cinq
pièces principales. Non mesuré sur un vrai dressing.

## La même tenue d'un écran à l'autre (24/12/2026)

Demandé par la propriétaire : même jour, même occasion, même lieu, même profil → même tenue, sur l'accueil, la page Tenue et Planifier.

- **Registre** (`tenuesPartagees.ts`, `capsela.tenuesPartagees.<compte>`, sur l'appareil) : une tenue par jour, occasion (et ses précisions : télétravail, type de rendez-vous) et ville. Un changement de style, de genre ou de silhouette l'écarte.
- **Lecture d'abord** : un écran ne compose que si aucun autre ne l'a déjà fait. La tenue partagée est écartée si une pièce n'existe plus ou si elle ne va plus avec la météo.
- **Écriture** : la dernière tenue affichée vaut partout. « Autre tenue » et « Remplacer » se répercutent donc sur les autres écrans.
- **Hors correspondance, exprès** : Composer (ni jour ni occasion), un style exploré, l'édition fêtes, les looks d'une valise, une tenue de Planifier avec un critère de plus (envie, « Uniquement mon dressing », plusieurs occasions, soirée habillée), et la météo par défaut, qui n'est celle d'aucun lieu.
- Sur l'appareil seulement : deux téléphones du même compte peuvent montrer deux tenues différentes.
