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
4. L'adresse : décidée plus tard. Si le site prend `capsela.app`, l'app web passe sur `app.capsela.app`, et les adresses de retour
   de connexion (Supabase, Google, Apple) changent avec elle.

## À compléter

- Les mentions légales (SIREN, adresse) : dans `docs/legal`, puis `npm run legal:generer` pour l'app ; le site les relit à chaque construction.
- Une capture de l'écran Planifier, pour la section « Tes planifications » (elle montre une photo en attendant).
- Le lien App Store, quand l'app iPhone sera publique : remplacer le statut « Version iPhone bientôt disponible » (`hero.iphone` dans `site/textes.mjs`) par un second bouton.
- Les liens partenaires des pièces de la capsule (`PIECES_CAPSULE`, `lien: null`) : après la déclaration du site comme espace promotionnel chez Awin, et pour des pièces en stock.
- Le film est en français, y compris sur la page anglaise.
