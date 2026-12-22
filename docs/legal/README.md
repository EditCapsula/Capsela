# Textes légaux — brouillons du 30/09/2026, repassés le 15/10/2026

**BROUILLONS À FAIRE VALIDER PAR UN JURISTE AVANT PUBLICATION.** Ils sont
rédigés à partir de ce que le code fait réellement au 30/09/2026 (inventaire
fichier par fichier), pas d'un modèle générique : chaque phrase qui décrit
un traitement doit rester vraie dans le code. Si le code change (nouveau
prestataire, paiement ouvert, nouvelle donnée), le texte concerné change
avec lui.

| Fichier | Page | Obligatoire pour |
| --- | --- | --- |
| `mentions-legales.md` | Mentions légales | LCEN (art. 6 III) |
| `confidentialite.md` | Politique de confidentialité | RGPD (art. 13), App Store et Google Play (URL publique exigée) |
| `cgu.md` | Conditions générales d'utilisation | Cadre du service, compte, contenus |
| `cgv.md` | Conditions générales de vente (Premium) | Code de la consommation, dès que l'abonnement est vendu |
| `droits-rgpd.md` | Tes droits | RGPD (art. 15 à 22) — version courte, lisible dans l'app |
| `cookies.md` | Cookies et traceurs | Directive ePrivacy, lignes directrices CNIL |

Ton : tutoiement, comme toute l'app.

## Ce qui reste à compléter (`[À COMPLÉTER]`)

Rien de cela n'est dans le code ni dans les docs ; je ne l'ai pas inventé.

1. **Éditeur** : nom ou raison sociale, forme juridique, capital, SIREN/SIRET,
   RCS ou RNE, adresse, numéro de TVA intracommunautaire, directrice de la
   publication. En entreprise individuelle, l'adresse personnelle peut être
   remplacée par celle d'une domiciliation.
2. ~~**Adresse de contact**~~ : capsela.app@gmail.com, la même que « Contacter
   Capsela » dans l'app (changée le 05/11/2026 à la demande de la propriétaire ;
   capsela.angela@gmail.com du 22/10/2026 auparavant), reportée dans tous les textes.
3. **Région d'hébergement Supabase** (visible dans le tableau de bord :
   Settings → General → Region). Elle décide s'il y a transfert hors UE pour
   la base et les photos.
4. ~~**Domaine public**~~ : capsela.app, propriété de l'éditrice (confirmé le
   27/10/2026). URL publiques des textes : https://capsela.app/legal/<slug>.
5. **Mode de paiement** de Premium : achat intégré App Store / Google Play,
   ou paiement web (Stripe…). Les CGV en dépendent (facturation,
   remboursement, résiliation).
6. **Médiateur de la consommation** (obligatoire pour vendre à des
   consommateurs : art. L612-1 du Code de la consommation).

## Points à vérifier par le juriste (`[À VÉRIFIER]`)

- Adresses des prestataires (reprises de leurs sites, à contrôler au moment
  de publier).
- Mécanismes de transfert hors UE (Data Privacy Framework, clauses
  contractuelles types) : à confirmer dans les contrats (DPA) de chaque
  prestataire.
- Âge minimum retenu (15 ans dans les brouillons : majorité numérique pour
  le consentement en France, art. 45 de la loi Informatique et Libertés).
- Qualification des données de silhouette et des photos portées (ni
  données de santé ni biométrie au sens de l'art. 9 dans l'usage actuel —
  aucune identification de la personne — mais à confirmer).

## Écarts entre le code et ce que les textes devront pouvoir dire

Relevés en écrivant, par ordre d'importance. État au 01/10/2026.

1. **Export incomplet** : **traité.** `dataExport.ts` inclut désormais les
   tenues planifiées, les valises et les verdicts du jour (une table absente,
   migration non exécutée, donne une liste vide). Le statut Premium et le
   compteur de tenues n'y figurent toujours pas : ce ne sont pas des données
   fournies par l'utilisatrice.
2. **Photo du dressing envoyée avec ses métadonnées** : **traité.**
   `compressDressingPhoto` refuse (`PhotoNonPreparee`) une photo qu'elle ne sait
   pas ré-encoder, et envoie toujours le JPEG ré-encodé. L'arbitrage du
   10/09 (« ne jamais bloquer l'ajout ») cède devant celui-ci.
3. **Liens « Acheter »** : **traité le 01/12/2026.** Premiers liens
   d'affiliation (MacAlyster, via Awin) préparés pour 13 sacs du catalogue.
   Chaque bouton « Acheter » est suivi de la mention « Lien partenaire »
   (`MentionPartenaire.tsx`) et porte `rel="sponsored"`. CGU (« Liens
   partenaires »), Politique de confidentialité (section 4) et Cookies mis à
   jour. Le moteur reste neutre : un lien ne favorise pas une pièce. Reste à
   vérifier dans les conditions du programme : l'usage des photos de la marque
   (`affiliate_image_url`), non utilisé tant que ce n'est pas confirmé.
4. **Inscription** : **traité.** Depuis le 24/11/2026, une TRANCHE D'ÂGE
   obligatoire (huit tranches, `ageMinimum.ts`) remplace la date de naissance :
   minimisation, mesure agrégée de l'âge, et publicités non personnalisées pour
   les 15-17 ans (`publicite.ts`). Migrations 0067 (tranches) puis 0068
   (effacement des dates, destructif). Avant : date de naissance obligatoire, inscription
   refusée sous 15 ans (`ageMinimum.ts`), et « Conditions » et « Politique de
   confidentialité » sont des liens vers les pages publiques `/legal/cgu` et
   `/legal/confidentialite`. « Continuer avec Google » demande la date juste
   après la connexion (`DateNaissanceScreen`) à tout compte connecté sans date
   dont le profil n'est pas terminé ; sous 15 ans, le compte qui vient d'être
   créé est supprimé. Le contrôle est déclaratif : il ne prouve pas l'âge.
5. **Géolocalisation activée d'office** (`geoConsent: true`) : non traité.
   Le navigateur demande l'autorisation, ce qui recueille le consentement ;
   un réglage désactivé au départ serait plus prudent. À arbitrer.
6. **Suppression du compte** : **traité.** Les valises en cache, la dernière
   ville et l'intention d'inscription sont effacées de l'appareil
   (`donneesLocales.ts`). Le choix de mesure d'audience reste : il tient à
   l'appareil.
7. **Consentement à la mesure d'audience sans échéance** : **traité.** Le
   choix expire au bout de six mois (183 jours) et la question est reposée ;
   un choix enregistré avant la règle, sans date, est redemandé une fois.
8. **Sentry** : le stockage des adresses IP se désactive dans le tableau de
   bord Sentry (Settings → Security & Privacy → « Prevent Storing of IP
   Addresses »). Le texte suppose que c'est fait. Hors code : à faire.

## Repasse du 15/10/2026

Les textes ont été relus contre ce que le code fait au 15/10/2026 (fonctions serveur, appels sortants, tables, stockage de
l'appareil). Ce qui avait changé depuis le 30/09, et ce qui a été fait :

**Textes mis à jour**
- **Nouveaux prestataires**, absents des textes : **Photoroom** (détourage des photos du dressing, `detourer-photo`, depuis le
  04/10), **Open-Meteo** (prévisions à 16 jours, températures habituelles et recherche de ville, fonction `weather`, depuis
  09/2026), **restcountries.com** (capitale d'un pays saisi, appelé DIRECTEMENT depuis l'appareil, `weather.ts`). Ajoutés au
  tableau des destinataires de la Politique de confidentialité, avec leurs `[À VÉRIFIER]`.
- **Nouveaux traitements** : le repérage des pièces d'une tenue entière (`importer-tenue` : la photo, qui peut montrer la
  personne, est lue par OpenAI puis découpée ; les découpes non gardées et l'original sont supprimés), le détourage automatique
  à l'ajout, l'humeur d'un look planifié (0048), les retours sur les associations de couleurs (0047). Politique de
  confidentialité, CGU (ce que propose Capsela, contenus, suggestions), « Tes droits ».
- **Stockage de l'appareil** : `capsela.villesRecentes`, `capsela.recommandees.…`, `capsela.accords.…` et
  `capsela.dernierEcran` ajoutés à « Cookies et traceurs ».

**Code corrigé**
- **Export** : les retours sur les associations de couleurs (`accord_retours`, 0047) n'y figuraient pas. Ajoutés
  (`retours_accords_couleurs`, testé).
- **Suppression du compte** : les villes récentes (`capsela.villesRecentes`) et les anciennes check-lists de valise
  (`capsela.valise.check.<id>`) restaient sur l'appareil. Effacées (`donneesLocales.ts`, testé).

**Reste à décider ou à vérifier (avant le lancement)**
- **Abonnement iOS (RevenueCat), relevé le 23/11/2026** : la Politique de confidentialité dit désormais la vente par l'App Store
  et RevenueCat. Deux écarts dans le code, à traiter avant la mise en vente : (1) la suppression du compte (`delete-account`)
  n'efface pas le client chez RevenueCat (il faut l'appel « delete subscriber » de son API, avec une clé secrète côté serveur) ;
  (2) elle ne prévient pas qu'un abonnement Apple en cours continue d'être facturé tant qu'il n'est pas résilié dans les réglages
  Apple. **Traités le 23/11/2026** : `delete-account` supprime le client RevenueCat (secret `REVENUECAT_SECRET_KEY`, à poser
  dans Supabase ; sans lui, l'étape est sautée et journalisée) ; l'écran de suppression, sur iPhone, prévient et renvoie vers les
  abonnements Apple. CGV finalisées pour l'App Store (version B retirée) et ajoutées aux « Informations légales ».
- **Photoroom** : contrat de traitement des données (annoncé seulement en offre Enterprise), hébergement sans résidence
  européenne annoncée, durée réelle de conservation des images (cf. `docs/detourage.md`).
- ~~**Open-Meteo**~~ : retiré le 22/12/2026. Son offre gratuite exclut un usage commercial (abonnements, publicité). Remplacé par
  **MET Norway** (prévisions, CC BY 4.0, usage commercial permis, User-Agent qui nomme l'app) et **NASA POWER** (températures
  habituelles, données publiques à citer) ; les deux sont crédités dans les Mentions légales et sous les prévisions de l'app.
  Politique de confidentialité mise à jour (tableau des destinataires).
- ~~**restcountries.com**~~ : retiré le 11/11/2026. Sa version v3.1 a fermé ; les pays viennent d'une liste intégrée à
  l'app (`src/lib/paysData.ts`, world-countries, licence ODbL, mentionnée dans les Mentions légales). Plus aucun service
  tiers n'est appelé depuis l'appareil pour la recherche de ville. Retiré de la Politique de confidentialité.
- **Mise à plat** (Photoroom Flat Lay, générative) : masquée (`NEXT_PUBLIC_MISE_A_PLAT`). Si elle est réactivée, dire dans
  la Politique et les CGU que l'image produite est générée et peut différer de la pièce.
- **Vidéo récompensée** : aucun réseau publicitaire branché (`video-recompense` refuse tout). Le jour où il l'est, les textes
  disent faux (« aucun cookie publicitaire ») : consentement, Cookies et Politique à refaire avant la mise en ligne.

## Pages publiques

Les six textes sont publiés par l'app sur `/legal/<page>` (`mentions-legales`,
`confidentialite`, `cgu`, `droits-rgpd`, `cookies`, `cgv`), rendus à la
compilation depuis ce dossier. Une page qui contient encore un
`[À COMPLÉTER]` ou un `[À VÉRIFIER]` affiche « Version provisoire ». La liste
« Informations légales » de l'app y renvoie, CGV comprises depuis le 23/11/2026 (Premium s'achète par l'App Store ; avant, elles en étaient retirées : Premium ne s'achetait pas
encore).
