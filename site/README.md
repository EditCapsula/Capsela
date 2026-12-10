# Site vitrine de Capsela

Créé le 07/12/2026, à la demande de la propriétaire (« que capsela.app renvoie vers un site comme celui-ci »). Pages HTML statiques,
sans dépendance, en français (`/`) et en anglais (`/en/`), avec les textes légaux de `docs/legal` (`/legal/<slug>.html`).

L'application n'est pas concernée : ce dossier n'est ni importé par l'app ni construit par `npm run build`.

## Construire et regarder

```bash
node --experimental-strip-types site/construire.mjs   # écrit site/dist
cd site/dist && python3 -m http.server 4321           # puis http://localhost:4321
```

## Modifier

| Quoi | Où |
| --- | --- |
| Les textes (FR et EN), les points de chaque section, l'écran qui les montre | `site/textes.mjs` |
| La mise en page | `site/construire.mjs` |
| Les couleurs et les polices (celles de l'app) | `site/styles.css` |
| Les images, le film, les polices | `site/medias` |

Identité (arbitré le 07/12/2026) : celle de l'app — titres d'écran à point final, planche à plat, cartes d'occasions,
boutons en capitales — jamais la structure ni les slogans d'un autre site.

Règle du projet : aucune donnée inventée. Une phrase sur l'app doit être vraie dans le code ; une capture d'écran montre ce que dit
son texte, sinon la section montre une photo.

## Mettre en ligne (à faire par la propriétaire)

Un second projet Vercel, dans le même dépôt :

1. Vercel → Add New → Project → le dépôt Capsela.
2. Root Directory : `site`.
3. Build Command : `node --experimental-strip-types construire.mjs` ; Output Directory : `dist`.
4. `site/vercel.json` : `cleanUrls` (09/12/2026). Les textes légaux restent à `capsela.app/legal/<slug>` sans « .html », l'adresse
   que l'app publiait et que la fiche Google Play peut citer ; `/legal/<slug>.html` y redirige.
5. L'adresse (09/12/2026) : le site est servi à `capsela.app` (projet Vercel `capsela-site`), l'app web à `app.capsela.app`
   (docs/lancement-p0-infra.md, section 13).

## Pages

- `/` et `/en/` : l'accueil (tenue du jour, puis quatre questions, Premium, FAQ).
- `/marques/` et `/en/brands/` : la page « Pour les marques » (vouvoiement). La prise de contact ouvre la messagerie avec un message
  prérempli vers l'adresse de contact : aucun service de formulaire n'est relié au site.
- Les planches (hero ordinateur et téléphone, veste camel) sortent du moteur de l'app : `npx vitest run --config vitest.audit.config.mts scripts/planche-site.audit.ts`.

## Photos tierces

Licence Pexels (usage commercial libre, sans attribution obligatoire ; ne pas laisser entendre que la personne photographiée
recommande Capsela — le premier écran les présente comme des exemples). Téléchargées le 09/12/2026 :

| Fichier | Photo |
| --- | --- |
| `medias/elle-vichy.webp` | « Mode femme, être assis, style », https://www.pexels.com/fr-fr/photo/mode-femme-etre-assis-style-8396735/ |
| `medias/lui-valise-pexels.webp` | « Homme, personne, individu, ordinateur portable », https://www.pexels.com/fr-fr/photo/homme-personne-individu-ordinateur-portable-7365337/ (recadrée en portrait) |
| `medias/elle-pull-corail.webp` | « Lumineux, léger, femme, smartphone », https://www.pexels.com/fr-fr/photo/lumineux-leger-femme-smartphone-7585641/ (recadrée en portrait) |
| `medias/elle-valise-pexels.webp` | « Mode, vacances, vêtements, voyager », https://www.pexels.com/fr-fr/photo/mode-vacances-vetements-voyager-27550663/ — retouchée le 10/12/2026 : le logo « MNG » du carton, en haut à droite, est effacé (lettres seules, remplacées par la teinte du carton voisin). Les autres inscriptions (flacon, étiquette, papier de soie) restent, illisibles à la taille du site. |
| `medias/elle-soiree-pexels.webp` | Pexels 14935632, https://www.pexels.com/photo/woman-in-long-evening-dress-and-black-blazer-standing-on-sidewalk-14935632/ (recadrée en 2:3 ; remplace le 10/12/2026 une photo avec un verre à la main, loi Évin) |
| `medias/lui-soiree-pexels.webp` | Pexels 19308516, https://www.pexels.com/photo/man-in-suit-walking-on-sidewalk-19308516/ (remplace le 10/12/2026 une photo avec un verre à la main, loi Évin) |
| `medias/lui-mur.webp` | « Individu élégant appuyé contre un mur urbain », https://www.pexels.com/fr-fr/photo/individu-elegant-appuye-contre-un-mur-urbain-41378480/ |

## Mesure d'audience

Google Analytics, dans une propriété PROPRE AU SITE, séparée de celle de l'app (demandé le 09/12/2026) : « Capsela — site vitrine »,
`G-T12Q1WCNN9`, dans `ID_MESURE_SITE` (`site/construire.mjs`), remplaçable par la variable `GA_ID` du projet Vercel du site. Avec un ID : rien n'est chargé avant « Accepter » ; « Gérer les cookies », en pied de page, repose la
question. Événements : `clic_store` (`store`, `emplacement`) et `demande_marque` (le formulaire des marques a ouvert la messagerie ;
l'envoi lui-même ne se voit pas depuis le site).

## À compléter


- Les mentions légales (SIREN, adresse) : dans `docs/legal`, puis `npm run legal:generer` pour l'app ; le site les relit à chaque construction.
- Une capture de l'écran Planifier, pour la section « Tes planifications » (elle montre une photo en attendant).
- Le lien App Store, quand l'app iPhone sera publique : remplacer le statut « Version iPhone bientôt disponible » (`hero.iphone` dans `site/textes.mjs`) par un second bouton.
- Les liens partenaires des pièces de la capsule (`PIECES_CAPSULE`, `lien: null`) : après la déclaration du site comme espace promotionnel chez Awin, et pour des pièces en stock.
- Le film est en français, y compris sur la page anglaise.
- Le nom d'une marque partenaire sur la page des marques : seulement une fois le partenariat confirmé (la fiche montrée est une maquette).
