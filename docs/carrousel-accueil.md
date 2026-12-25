# Carrousel de l'accueil (14/10/2026)

Trois tenues par occasion à la place d'une seule : **pour le travail**, **pour ton quotidien**, **pour ta soirée**, dans cet ordre fixe. Carte blanc cassé des cartes (`--color-card`, #FBF8F3, cernée de `--color-border` #E6DCCB — option 3h du 14/10/2026 ; le hero de Tenue le suit le même jour, les autres gardent `--color-hero-background`), composition (flat lay) en point focal, repères de pagination dessous.

## Qui occupe quelle slide (`carrousel.ts`, pur, testé)
- La **tenue du jour** du store (`state.outfit`, celle qui porte l'avis, le quota, le plan appliqué) occupe la slide de SON occasion (`slideDeLOccasion` : travail, quotidien, soirée ; « date » compte comme soirée).
- Une **tenue planifiée pour aujourd'hui** prend la PREMIÈRE slide, quelle que soit son occasion ; son libellé est celui du plan (« Look planifié », « Look du jour »).
- Les autres slides sont des **propositions du moteur** (`state.carrousel`) : le même `regen` que la tenue du jour (météo, occasion, règles, diversité) appliqué à l'occasion de la slide, en évitant les tenues déjà montrées. Une slide sans tenue complète n'est pas affichée ; deux slides ne montrent jamais la même tenue (la tenue du jour l'emporte).
- Une occasion hors carrousel (sport, cocooning, voyage…) : seules les propositions s'affichent.
- Un autre jour que le jour même, une tenue passée, le chargement ou l'absence de tenue : la carte seule d'avant (même fond et même filet que les slides).

## Actions
- « Sauvegarder » : sur la tenue du jour, l'avis « J'adore » (inchangé) ; sur une proposition, `enregistrerIdeeLook` (sans doublon).
- « Autre idée » : sur la tenue du jour, le comportement d'avant (avis « pas aujourd'hui », quota) ; sur une proposition, `autreIdeeSlide` — une autre proposition pour SON occasion, sans toucher aux autres slides ni au planning. Même quota gratuit.
- « Voir le look » : `consulterTenue` ouvre Tenue sur CETTE tenue (voir plus bas).

## « Voir le look » : la page Tenue, occasion présélectionnée
`consulterTenue(ids, occasion, planId)` ouvre l'écran Tenue sur la tenue de la slide, avec son occasion déjà choisie (les occasions restent changeables) sur le même fond que la slide (`--color-card` cerné de `--color-border`, depuis le 14/10/2026). La tenue du jour est mise de côté dans `state.consultation` pendant la consultation et RENDUE en quittant Tenue pour un onglet (accueil, dressing, capsule, planifier, journal), sauf si la tenue consultée a été portée entre-temps (elle devient celle du jour). Les écrans ouverts depuis Tenue (fiche d'une pièce…) gardent la consultation. L'application automatique d'un plan est suspendue le temps de la consultation. (Une première version ouvrait une page dédiée ; retirée le 14/10/2026 à la demande de la propriétaire : on doit atterrir sur Tenue.)

## Tirage des propositions
Un effet du store les tire une fois la tenue du jour posée, seulement pour aujourd'hui et accueil affiché ; recalculées si le jour, le dressing, la météo, le profil ou le mode de travail changent, jamais à chaque nouvelle tenue du jour. Rien n'est écrit en base.

## Vérifié (14/10/2026, rendu réel, mode démo, 390 px)
3 slides, aucun débordement horizontal, défilement et repères, « Voir le look » de la slide 2 ouvre la tenue de la slide 2, retour à l'accueil sans changement, « Autre idée » de la slide 3 laisse les trois slides en place.

**NON VÉRIFIÉ** : rendu avec les vraies images (réseau Supabase bloqué dans cet environnement) ; petits écrans (320/360 px) ; tenue planifiée avec alerte météo sur fond clair ; défilement au doigt sur un vrai Android.

## 15/10/2026 — trois retouches demandées
- **Plan du jour et slides** (signalé : « il manque une tenue Soirée, il n'y a que deux slides ») : un plan pour aujourd'hui prenait toujours la slide Travail ; un plan « Soirée » faisait donc disparaître la proposition Travail, puis la proposition Soirée tombait (mêmes pièces principales que le plan, écartées comme déjà montrées). Désormais le plan occupe la slide de SON occasion, déplacée en tête ; un plan d'une occasion sans slide (sport, voyage…) garde la première place (`composerSlides`, testé).
- **Pièce touchée sur l'accueil** : la fiche détaillée complète s'ouvre dans une feuille posée sur l'accueil (`FicheEnFeuille`, l'écran `PieceScreen` tel quel) ; le retour, le voile, la poignée et Échap la referment. Ailleurs, la fiche s'ouvre en page, comme avant.
- **« Portée aujourd'hui »** : après « Porter cette tenue », la carte de la tenue du jour le dit (coche terracotta + texte, `MentionPortee`). Reconnue par `outfitValidated` ou par une tenue du Journal d'aujourd'hui faite des mêmes pièces. **Limite** : après un rechargement, la tenue du jour est recalculée par le moteur et peut différer de celle portée ; la mention n'apparaît alors pas. Afficher la tenue portée à la place de la proposition serait une décision produit distincte.

## La carte du jour avant la maquette « Tenue du jour » (sauvegarde du 17/11/2026)

La maquette « Capsela — Tenue du jour » a été codée sur l'accueil le 17/11/2026 (commit `5121616`) : le surtitre devient le sélecteur
d'occasion (« POUR LE TRAVAIL ▾ », `ChoisirMaTenue.tsx`), « Porter cette tenue » devient l'action principale (`BoutonPorter`,
`CarrouselHero.tsx`), « Voir le look » passe sous le titre (`LienVoirLook`), la confirmation passe par `ToastCapsela` avec « Annuler »
(`annulerPorteeDuJour`, `pieceDeRetour`). La propriétaire l'a gardée en production en demandant de sauvegarder la version d'avant : « il est
probable que l'on revienne dessus ».

**La version d'avant** est le commit `7411a00` (sur `main` dans l'historique de la fusion) : surtitre ✦ fixe, bouton « Voir le look » dans
la colonne du texte, puis « Sauvegarder | Autre tenue ». Pour la retrouver : `git show 7411a00:src/components/CarrouselHero.tsx` et
`git show 7411a00:src/components/screens/HomeScreen.tsx` ; seuls ces deux fichiers portent la carte. À garder en tout cas, revenir ou non
sur la carte : la planche agrandie (`.grille-hero`, `globals.css`) et les réglages de la recette (`flatLay.ts` : CHEVAUCHEMENT_RECETTE,
HAUTEUR_COTES_RECETTE, CHAUSSURES_SOUS_VESTE, PROPORTION_COLLANTS_RECETTE), demandés séparément.

**Revenue le 17/11/2026, le soir même** (demandé : « reviens à la homepage telle qu'elle est aujourd'hui ») : `CarrouselHero.tsx` et
`HomeScreen.tsx` ont repris leur version du commit `7411a00`. La maquette reste disponible : commit `5121616` pour ces deux fichiers ;
`ChoisirMaTenue.tsx`, `retourPiece.ts` et les actions `porterCesPieces` / `annulerPorteeDuJour` du store sont restés dans le code, sans
appelant sur l'accueil. La planche agrandie et les réglages de la recette sont gardés.

## L'option B de l'accueil (19/11/2026, arbitrée)

Issue de l'exploration du 18/11/2026 (trois architectures, `AccueilMaquettes.tsx`, `?maquettes`) : « J'ai une préférence pour le B »,
« Mets la strate extérieur avant le CTA voir le look », avec la salutation (« montre-moi la version B avec salutation ») et le carrousel
des occasions (« On garde le carrousel »). De haut en bas :

1. **La salutation** « Bonjour, <prénom> », puis **le jour et sa météo sur leur ligne** (`BarreDuJour`, jours passés compris) — ils
   sortent de la carte, où ils étaient depuis le 17/11/2026 (`EnTeteJour`).
2. **La carte de la tenue**, verticale (`CarteHero`) : le surtitre de l'occasion, le titre en titre d'écran (second temps en italique
   terracotta sur la même ligne), la composition sur toute la largeur (100 / 96), « Pour l'extérieur », « Voir le look » en pleine
   largeur, puis trois actions en colonnes : **Sauvegarder · Avis d'un proche · Autre tenue**. « Avis d'un proche » est nouveau sur
   l'accueil : le partage de la page Tenue pour la tenue de la slide, retour à l'accueil (`avisSource.retour = "home"`).
   La tenue seule (un autre jour) passe par la même carte ; les autres états (jour passé, aucune tenue, composition en cours) gardent
   leur contenu, posé de la même façon (texte au-dessus, composition dessous).
3. **Le voyage** — séjour en cours ou prochain départ — après la tenue (avant : sous la salutation).
4. **Les quatre accès en rangée** (`AccesAccueil.tsx`) à la place des quatre cartes « Explorer Capsela · Tout pour ton style »
   (`CarteUnivers`, gardé pour l'écran d'essai) : mêmes destinations, la valise garde sa règle d'accès.

**La version d'avant** (texte à gauche, composition à droite, deux actions, jour et météo dans la carte, cartes « Tout pour ton style »)
est le commit `ddf372b` pour `CarrouselHero.tsx` et `HomeScreen.tsx`.

## Les fériés et les fêtes du pays (25/12/2026)

Demandé : « tu dois tenir compte du calendrier et de la géolocalisation pour les tenues. Aujourd'hui par exemple nous sommes le 25, on
devrait avoir dans le carrousel la mention de Noël. » Module pur `feriesEtFetes.ts`, testé (`feriesEtFetes.test.ts`).

- **Le pays** : celui de la ville de la météo (position de l'appareil, sinon ville du profil ou dernière position) ; avec la ville par
  défaut, la région de l'appareil (« fr-BE »). Pays connus : France, Belgique, Luxembourg, Suisse. Ailleurs, ni férié ni fête.
- **Les jours fériés nationaux** ne sont plus des jours travaillés (`occasionParDefaut`) : le vendredi 25/12/2026 n'ouvre plus sur le
  travail. Les fériés régionaux (Alsace-Moselle, cantons) ne comptent pas, faute de connaître la région.
- **Les fêtes** : Noël et le jour de l'An (« de journée ») donnent leur occasion à la tenue du jour, congés compris ; les réveillons du
  24 et du 31 (« du soir ») laissent la journée telle quelle, mais leur carte passe juste après la tenue du jour. La carte de l'occasion
  de la fête porte son nom : « Pour Noël », « Pour le réveillon de Noël », « Pour le réveillon du Nouvel An », « Pour le jour de l'An ».
- **Les occasions** reprennent l'édition fêtes (10/12/2026) : soirée pour le repas de Noël et les réveillons, quotidien pour le jour de
  l'An. **ARBITRAGE À CONFIRMER** : le jour de Noël prend l'occasion du repas de Noël (soirée, formalité 3) et non celle du brunch.

Vérifié en rendu réel le 25/12/2026 (mode démo, 390 px, appareil en fr-FR) : la première carte s'intitule « Pour Noël ».
**NON VÉRIFIÉ** : pendant un séjour (le carrousel est celui de la valise, inchangé) ; avec une position réelle hors de France.
