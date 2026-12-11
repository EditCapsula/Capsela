# Lancement P0 via navigateur — section C : Supabase et Vercel

État au 01/10/2026. Cette fiche dit quoi vérifier, comment, et ce que le dépôt
permet de contrôler lui-même. **Rien ici n'a pu être vérifié sur ton projet
Supabase ni sur Vercel** : je n'y ai pas accès. Chaque point « à vérifier » se
fait de ton côté, avec la commande ou le réglage indiqué.

## 8. Migrations

`supabase/migrations/` (0001 à 0042) est exécuté À LA MAIN dans l'éditeur SQL.

1. **Vérifier ce qui est passé.** Colle `supabase/verification/verifier_migrations.sql`
   dans l'éditeur SQL et exécute-le : lecture seule, un seul résultat. Il rend
   une ligne par migration (« complète » ou « INCOMPLÈTE : … manque … »), les
   tables sans RLS (attendu : aucune), les buckets (attendu : `dressing-photos`
   et `avis-styliste-photos` privés), et le catalogue (dont le nombre de liens
   d'affiliation et de pièces avec manches). Envoie-moi le résultat : je lis
   les écarts.
   - Contrôlé sur un PostgreSQL 16 neuf, 0001 à 0042 rejouées dans l'ordre :
     42 migrations « complètes ». Il détecte bien une migration manquante.
2. **0033 échouait, et c'est corrigé dans le dépôt.** `consommer_generation`
   gagnait une colonne (`bonus`) par `create or replace`, ce que PostgreSQL
   refuse (« cannot change return type of existing function »). Passée dans
   l'éditeur SQL, la migration était annulée en entier : ni `generation_quota.bonus`
   ni `accorder_bonus_generation`. Le fichier a maintenant un `drop function if exists`.
   Si ta vérification dit que 0033 est incomplète, **recolle 0033 corrigée**.
   Effet visible tant qu'elle manque : aucun (le bonus vidéo n'est pas actif),
   mais la limite quotidienne de tenues peut mal se lire — à contrôler.
3. **0041 (bucket privé)** : le code qui signe les URL des photos est en
   production depuis la PR 77. Ordre respecté si 0041 est passée après.
4. **0002 (table `pieces`)** : schéma obsolète, jamais branché au code (cf. 0021) ;
   son absence en base est sans effet, le script ne la teste plus.
5. **0042 (manches)** : à exécuter ; le champ « Manches » fonctionne sans, mais
   l'enregistrement d'une longueur échoue à l'écran tant qu'elle manque.

## 9. Fonctions Edge

Sept fonctions dans `supabase/functions/`. **Elles se déploient toutes seules** :
le workflow « Déployer les fonctions Supabase » (`.github/workflows/`) les met en
ligne à chaque merge dans `main` qui touche `supabase/functions/`, avec le secret
GitHub `SUPABASE_ACCESS_TOKEN`. Vérifie dans l'onglet Actions qu'il est passé
après un merge. (Plusieurs fonctions importent `_shared/` : elles ne se collent
plus dans l'éditeur du tableau de bord.)

| Fonction | Rôle | Secrets | JWT vérifié ? | Lancement P0 |
| --- | --- | --- | --- | --- |
| `weather` | météo, prévisions (`mode=forecast`), villes (`mode=geo`) | `OPENWEATHER_API_KEY` | non (par conception) | **requise** ; redéployer la dernière version (le client détecte l'ancienne par la forme de sa réponse) |
| `analyze-dressing-photo` | préremplit la fiche d'une pièce depuis sa photo | `OPENAI_API_KEY`, `PHOTO_ANALYSIS_MODEL`, `MAX_PHOTO_ANALYSES_PER_USER_PER_DAY` (options) | **oui** (depuis le 01/10) + 40 analyses par compte et par jour + photo de la requérante seule | requise pour le préremplissage |
| `generate-catalog-image` | visuels du catalogue | `OPENAI_API_KEY`, `IMAGE_GENERATION_MODEL`/`_QUALITY`, `MAX_IMAGE_GENERATIONS_PER_DAY`, `MAX_CATALOG_IMAGE_REQUESTS_PER_USER_PER_DAY` (options), clé admin | **oui** (depuis le 01/10) + 300 demandes par compte et par jour ; `force_regenerate` réservé à l'administration | requise si des visuels manquent |
| `delete-account` | suppression du compte (RGPD) | `SUPABASE_SERVICE_ROLE_KEY` ou `SB_SECRET_KEY` | oui (id lu dans le JWT) | **requise** : sans elle, la suppression et le refus sous 15 ans échouent |
| `stylist-advice` | avis de styliste | `OPENAI_API_KEY`, `STYLIST_ADVICE_MODEL`, `STYLIST_ADVICE_TIMEOUT_MS` (options), clé admin | oui | requise si l'avis est ouvert |
| `video-recompense` | bonus après vidéo (AdMob, 02/11/2026) | clé admin | **non** (`--no-verify-jwt`) : appelée par AdMob, authentifiée par la signature de Google (`_shared/admobSsv.ts`) | requise dès que la vidéo récompensée est ouverte ; exige les migrations 0032 et 0033 |
| `recompress-legacy-images` | maintenance du stock PNG | `RECOMPRESS_ADMIN_KEY` | clé dédiée | à supprimer une fois le stock épuisé |

**Risque de coût : traité le 01/10/2026** (migration `0043_edge_usage_quota.sql`,
`_shared/protection.ts`). `analyze-dressing-photo` et `generate-catalog-image`
ne vérifiaient aucune identité : la clé `anon`, publique dans le navigateur,
suffisait à les appeler en boucle et à consommer des crédits OpenAI.
Désormais :

- elles exigent le JWT d'une utilisatrice connectée (la clé `anon` seule est
  refusée, 401) ;
- chaque compte a un plafond par jour (429 au-delà), tenu en base par
  `consommer_edge_quota` ;
- `analyze-dressing-photo` n'analyse que la photo de dressing de la requérante
  (URL du stockage du projet, sous son dossier) ;
- `force_regenerate` n'est honoré que pour l'administration ;
- l'administration (la clé privilégiée : scripts et workflows GitHub de
  génération du catalogue) passe sans quota ;
- si le quota ne peut pas être vérifié (migration absente), la fonction refuse
  (503) plutôt que de laisser le coût ouvert.

**Ordre à respecter : exécuter la migration 0043 AVANT de merger**, puisque le
merge déploie les fonctions. Sans elle, le préremplissage par photo et la
génération de visuels s'arrêtent (503) jusqu'à son exécution. `weather` reste
ouverte par conception ; `stylist-advice` et `delete-account` vérifiaient déjà
l'identité.

Test d'une fonction déployée (remplace `<ref>` et `<anon>`) :

```
curl -s -X POST 'https://<ref>.supabase.co/functions/v1/weather' \
  -H 'Authorization: Bearer <anon>' -H 'Content-Type: application/json' \
  -d '{"city":"Paris"}'
```

## 10. Secrets (Settings → Edge Functions → Secrets)

`OPENAI_API_KEY`, `OPENWEATHER_API_KEY`, `SB_SECRET_KEY` (clé `sb_secret_…`, si
les clés JWT historiques sont désactivées), `VIDEO_SSV_SECRET` (inutile tant que
la vidéo n'existe pas), `RECOMPRESS_ADMIN_KEY` (si tu relances la maintenance),
et les options de modèle. **Fixer `MAX_IMAGE_GENERATIONS_PER_DAY`.** Aucun
secret ne porte le préfixe `NEXT_PUBLIC_`.

## 11. Vercel

- **Variables** (Production **et** Preview) : `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` (sans elles, l'app part en mode démo),
  `NEXT_PUBLIC_SENTRY_DSN`, `NEXT_PUBLIC_GA_ID`. Elles sont figées au build :
  **redéployer** après toute modification.
- **Sentry** : `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` pour les cartes
  de source (facultatif) ; et désactiver le stockage des IP dans Sentry.
- **Site statique** : `output: "export"`, dossier `out/`. Aucun en-tête n'est
  posé par le code : pour la production, un `vercel.json` peut en ajouter
  (Content-Security-Policy, Referrer-Policy, X-Content-Type-Options). À décider.
- **Formule Vercel** : le plan gratuit (Hobby) est réservé à un usage personnel
  non commercial d'après les conditions de Vercel — **à vérifier avant de
  vendre Premium**.
- **Avis de styliste réservé au Premium (arbitré le 01/10/2026, FAIT le 07/12/2026)** : au lancement
  public, passer `AVIS_DE_STYLISTE` à `"PREMIUM_REQUIRED"` dans
  `src/lib/autorisations.ts` ET `supabase/functions/_shared/premium.ts` (le test
  miroir exige les deux), puis redéployer `stylist-advice`. Jusque-là l'avis reste
  en accès libre pour être testé. Le plafond de **5 avis par mois** (migration
  0046, à exécuter AVANT le déploiement de la fonction) s'applique déjà ; au
  lancement il ne concerne plus que les Premium. Sans paiement branché, un compte
  ne devient Premium que par une ligne `premium_access` ajoutée à la main.

## 12. Authentification (Supabase → Authentication)

- **URL Configuration** : *Site URL* = le domaine public ; *Redirect URLs* doit
  contenir `https://<domaine>/` et `https://<domaine>/?recuperation=1` (le code
  s'en sert pour Google et la réinitialisation du mot de passe), et chaque
  domaine de préproduction utilisé.
- **E-mail** : confirmation d'e-mail activée (l'app affiche « Vérifie ta boîte
  mail »), gabarits en français, expéditeur propre (SMTP dédié : l'envoi
  Supabase par défaut est limité et peu fiable en production).
- **Google** : fournisseur activé, client OAuth avec l'URL de retour Supabase
  déclarée côté Google, écran de consentement publié.
- **Tests de bout en bout à rejouer** : inscription e-mail, confirmation,
  connexion, mot de passe oublié, Google, suppression du compte.

## 13. Domaine et hébergement

- **Domaine propre** à brancher sur Vercel (aujourd'hui `*.vercel.app`) ; le
  mettre ensuite dans les mentions légales, les URL de redirection Supabase et
  `NEXT_PUBLIC_*` si besoin.
- **`capsela.app` — état au 05/10/2026** (acheté chez OVH ; propriétaire, pas
  vérifié depuis le conteneur de développement, dont le réseau est bloqué) :
  - Vercel : domaine ajouté au projet (Settings → Domains), ligne `capsela.app`
    en « Valid Configuration » d'après la propriétaire.
  - Zone DNS OVH : `@` A `216.198.79.1` (valeur affichée par Vercel, et non
    `76.76.21.21`, l'ancienne), `www` CNAME `cname.vercel-dns.com.`. Les A
    `213.186.33.5` (page de parking OVH) et le TXT `www` « 3|welcome » ont été
    supprimés : un CNAME ne cohabite pas avec d'autres entrées sur le même nom.
  - E-mail : la boîte Zimbra Starter incluse a ajouté 3 MX et le SPF
    `v=spf1 include:mx.ovh.com -all`. **À compléter** quand l'envoi des e-mails
    de l'app (confirmation, mot de passe oublié) sera branché sur un service
    dédié (Resend, Brevo…) : ajouter ce service au SPF et poser sa clé DKIM.
  - Google (connexion) : origine JavaScript `https://capsela.app` ajoutée ;
    l'URI de redirection reste celle de Supabase. Ajouter aussi
    `https://capsela.vercel.app` tant que l'ancienne adresse sert.
  - **À faire** : Supabase → Authentication → URL Configuration (Site URL
    `https://capsela.app`, Redirect URLs `https://capsela.app/**` et
    `https://www.capsela.app/**`, en gardant `*.vercel.app` le temps de la
    transition) ; mentions légales ; puis rejouer connexion e-mail, mot de passe
    oublié (le lien doit ouvrir `capsela.app`) et Google.
- **Bascule du 09/12/2026** (faite par la propriétaire, guidée) : le site vitrine prend `capsela.app` (projet Vercel
  `capsela-site`, avec `www.capsela.app`), l'app web passe sur `app.capsela.app` (projet Vercel `capsela`, CNAME `app` chez OVH
  vers la valeur affichée par Vercel). Supabase : Site URL `https://app.capsela.app` ; Redirect URLs `https://app.capsela.app/**`,
  `https://capsela.vercel.app(/**)` et `app.capsela://auth/callback` (les anciennes `capsela.app/**` et `www.capsela.app/**`
  retirées). Google : origine JavaScript `https://app.capsela.app` ajoutée. Connexion e-mail, mot de passe oublié et Google
  testés sur `app.capsela.app`. Les textes légaux restent à `capsela.app/legal/<slug>` (site, `cleanUrls`). Les applications
  natives ne dépendent pas du domaine (pages embarquées, retour par `app.capsela://`).
- **Adresse de retour Google sur `*.supabase.co`** : l'URI de redirection
  `https://<projet>.supabase.co/auth/v1/callback` ne change pas avec le domaine
  de l'app. La remplacer par une adresse à soi (`api.capsela.app`) passe par
  l'option payante *Custom Domains* de Supabase (plan payant requis ; tarif non
  vérifié) : un CNAME et un TXT dans la zone OVH, puis la nouvelle URI ajoutée
  dans Google en plus de l'ancienne. **ARBITRAGE ÉDITORIAL** : repoussé après le
  lancement ; son seul effet visible est le nom affiché sur l'écran de
  consentement Google, que le nom, le logo et le domaine renseignés dans cet
  écran limitent déjà.
- **Quotas Supabase** : un relevé du 26/08 notait un *Cached Egress* à 196 % du
  quota gratuit (5 Go), avec une période de grâce jusqu'au 22/09 après laquelle
  les requêtes renvoient 402. **Vérifie l'état du projet** (Settings → Usage) :
  si le quota est dépassé, l'app ne marche plus. Les photos privées servies par
  URL signée ne sont pas mises en cache, ce qui pèse sur l'egress.
- **Formule Supabase** : le plan gratuit met le projet en pause après une
  semaine d'inactivité et n'a pas de sauvegarde quotidienne. Pour un lancement,
  prévoir le plan payant et activer les sauvegardes.

## Bucket `capsule-images` (01/10/2026)

Bucket public créé à la main le 14/08/2026, absent de tout le dépôt. Inspecté
(`supabase/verification/bucket_capsule_images.sql`) : vide, sans politique, aucune
ligne de la base n'y renvoyait. **Supprimé** le 01/10/2026.

## Déploiements Vercel limités à `main` (11/12/2026)

Vercel a prévenu que l'offre gratuite de l'équipe avait atteint ses 10 Go de déploiements : chaque envoi sur une branche de travail
créait une prévisualisation du site et une de l'app web. `vercel.json` (racine, app web) et `site/vercel.json` (site) désactivent les
déploiements des branches `claude/**` (`git.deploymentEnabled`) : seul `main` est déployé. Les écrans se vérifient en rendu local
avant le merge.
