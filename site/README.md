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
- `/marques/` et `/en/brands/` : la page « Pour les marques » (vouvoiement). Le formulaire part vers la fonction Supabase
  `demande-marque` (11/12/2026, voir « La demande d'une marque ») ; le lien e-mail reste le contact secondaire.
- `/sitemap.xml` et `/robots.txt` : écrits à chaque construction, en URL absolues sur `https://www.capsela.app`.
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
| `medias/lui-chemise-pexels.webp` | « Mode, smartphone, prendre des photos », https://www.pexels.com/fr-fr/photo/mode-smartphone-prendre-des-photos-prendre-des-cliches-7621039/ (téléchargée le 11/12/2026, réduite en 900 × 1350) |
| `medias/oeil-exemple-femme.webp` | Pexels 5900416, https://www.pexels.com/fr-fr/photo/femme-en-hijab-noir-debout-sur-un-sol-en-beton-gris-5900416/ (titre Pexels sans rapport avec l'image ; recadrée sur la tenue le 11/12/2026) |
| `medias/oeil-exemple-homme.webp` | Pexels 6207053 (téléchargée le 11/12/2026, recadrée en 800 × 1032 comme l'exemple femme) |
| `medias/lui-mur.webp` | « Individu élégant appuyé contre un mur urbain », https://www.pexels.com/fr-fr/photo/individu-elegant-appuye-contre-un-mur-urbain-41378480/ |

## Mesure d'audience

Google Analytics, dans une propriété PROPRE AU SITE, séparée de celle de l'app (demandé le 09/12/2026) : « Capsela — site vitrine »,
`G-T12Q1WCNN9`, dans `ID_MESURE_SITE` (`site/construire.mjs`), remplaçable par la variable `GA_ID` du projet Vercel du site. Avec un ID : rien n'est chargé avant « Accepter » ; « Gérer les cookies », en pied de page, repose la
question. Événements : `clic_store` (`store`, `emplacement`), `clic_web` (`emplacement`, `plateforme`, vers l'app web, 11/12/2026) et
`demande_marque` (après la confirmation du serveur seulement, 11/12/2026). Pour les compter comme conversions : Google Analytics → Admin →
Événements → marquer `demande_marque` (et, si voulu, `clic_web`) comme événement clé.

## À compléter


- Les mentions légales (SIREN, adresse) : dans `docs/legal`, puis `npm run legal:generer` pour l'app ; le site les relit à chaque construction.
- Une capture de l'écran Planifier, pour la section « Tes planifications » (elle montre une photo en attendant).
- Le lien App Store, quand l'app iPhone sera publique : remplacer le statut « Version iPhone bientôt disponible » (`hero.iphone` dans `site/textes.mjs`) par un second bouton.
- Les liens partenaires des pièces de la capsule (`PIECES_CAPSULE`, `lien: null`) : après la déclaration du site comme espace promotionnel chez Awin, et pour des pièces en stock.
- Le film est en français, y compris sur la page anglaise.
- Le nom d'une marque partenaire sur la page des marques : seulement une fois le partenariat confirmé (la fiche montrée est une maquette).

## Les appels par plateforme (11/12/2026)

Le script en ligne de l'en-tête (`PLATEFORME`, `construire.mjs`) marque `<html data-plateforme>` avant le premier affichage ; `styles.css`
choisit : iPhone et iPad, « Commencer » (app.capsela.app, libellé du 11/12/2026) en bouton principal et « Version iPhone bientôt disponible »
en texte ; Android, Google Play d'abord et l'accès web en lien ; ordinateur ou plateforme inconnue (et sans script), les deux. Même
logique au premier écran, dans l'en-tête au défilement, à la capsule, à Premium et au dernier appel. « Se connecter » reste pour les
comptes existants. Quand l'app iPhone sera publique : un bouton App Store dans `appels` (`construire.mjs`), et retirer `hero.iphone`.

## La demande d'une marque (11/12/2026)

Le formulaire envoie `{ marque, site, email, langue }` à `supabase/functions/demande-marque` (adresse dans `ENVOI_MARQUE`,
remplaçable par la variable `DEMANDE_MARQUE_URL` du projet Vercel). La fonction vérifie les champs (`_shared/demandeMarque.ts`,
testé), écarte les robots (champ piège), n'accepte que les origines du site, plafonne à 5 demandes par heure et par adresse, puis
enregistre dans `demandes_marques`. Le site n'affiche « Votre demande a bien été reçue » qu'à sa réponse `{ ok: true }` ; sinon les
champs restent remplis et on peut réessayer.

Mise en production :
1. Exécuter `supabase/migrations/0074_demandes_marques.sql` (table nouvelle, RLS sans politique : seule la clé privilégiée y accède).
2. La fonction se déploie au merge (workflow « Déployer les fonctions Supabase », sans vérification de JWT : le formulaire n'a pas de compte).
3. Lire les demandes : Supabase → Table Editor → `demandes_marques` (colonne `traitee` à cocher une fois la marque recontactée).
4. Facultatif, être prévenue par e-mail : secrets Supabase `RESEND_API_KEY`, `DEMANDES_MARQUES_A` (destinataire) et
   `DEMANDES_MARQUES_DE` (expéditeur d'un domaine vérifié chez Resend). Sans eux, rien n'est envoyé ; avec eux, une demande est
   confirmée même si la table manque.

## L'adresse du site et le référencement (11/12/2026)

- Canoniques, variantes FR/EN (hreflang), `og:url`, `og:image` et sitemap en URL absolues sur `https://www.capsela.app` (`SITE`,
  remplaçable par `SITE_URL`). Les textes légaux ont pour adresse `/legal/<slug>` (cleanUrls).
- `site/vercel.json` : redirection permanente de `capsela-site.vercel.app` (cet hôte seulement : les prévisualisations gardent les
  leurs) vers `https://www.capsela.app`, même chemin ; Vercel transmet les paramètres de l'adresse.
- À faire dans Vercel (projet `capsela-site` → Settings → Domains) : `www.capsela.app` en domaine principal, `capsela.app` redirigé
  vers lui (308). À faire dans Google Search Console : la propriété `https://www.capsela.app` (ou le domaine `capsela.app`), puis
  Sitemaps → `https://www.capsela.app/sitemap.xml`.

## La séquence du dressing pour un homme (11/12/2026)

La chemise à carreaux de la photo Pexels 7621039 : `lui-chemise-pexels.webp` (la photo), `p-chemise-carreaux.webp` (la pièce 1470,
ajoutée au catalogue pour elle, visuel généré puis validé contre la photo par la propriétaire, détouré), puis la planche `vesteHomme`
composée par le moteur de l'app avec le pantalon à pinces (128), les chelsea boots (702) et le manteau camel (370). Aucun visuel ne manque.

## L'œil de Capsela dans Premium (11/12/2026)

Un avis réellement rendu par l'app : la propriétaire a analysé la photo Pexels 5900416 depuis son compte Premium (profil de style
Preppy) et a fourni la capture. Verdict, étiquettes, résumé et « Ce qui fonctionne » sont repris mot pour mot (`premium.oeil`,
`site/textes.mjs`) ; la version anglaise est une traduction, signalée comme telle. Pour changer d'exemple : une nouvelle photo, sa
capture d'avis, et les textes recopiés tels quels.

Un exemple par genre (`premium.oeil.exemples`), suivi du choix Femme / Homme du site : l'exemple homme est l'avis rendu sur la
photo Pexels 6207053 pour un profil de style Classique chic, capture fournie par la propriétaire le 11/12/2026.
