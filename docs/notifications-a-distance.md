# Les actus Capsela : notifications à distance (22/12/2026)

Demandé le 22/12/2026 : envoyer une notification à tous les téléphones sans nouveau build. Les messages s'écrivent et s'envoient dans la console Firebase (projet `app-capsela`) ; Google les distribue (Firebase Cloud Messaging). Code : `src/lib/actualites.ts`, `src/components/DemandeActualites.tsx`, Réglages › Notifications. À ne pas confondre avec les notifications locales (`notifications.ts` : tenue du jour, reprise, fêtes), que l'app programme elle-même.

**Qui les reçoit.** Les personnes qui ont une version avec ce module, ont autorisé les notifications sur leur téléphone et ont répondu oui à « Les actus Capsela ». La question est posée une fois, sur l'accueil ; le choix (`profiles.prefs.actualites`, sans migration) se change dans Réglages › Notifications. Sans oui, le téléphone n'a aucun identifiant chez Google ; un non, ou la suppression du compte, l'efface.

**Configuration.** Le dépôt est public : `google-services.json` n'y est pas. Le build Android l'écrit depuis le secret GitHub `GOOGLE_SERVICES_JSON` et pose alors `NEXT_PUBLIC_ACTUALITES=1`. Sans le secret, l'app se construit sans les actualités.

## Envoyer un message

1. Console Firebase › projet `app-capsela` › **Messaging** › **Nouvelle campagne** › **Messages de notification**.
2. Titre court (40 caractères environ) et texte. « Envoyer un message test » demande un jeton, que l'app n'affiche pas : l'essai se fait par un envoi réel.
3. Ciblage : l'app Android `app.capsela`. La langue du téléphone peut être un critère : un message par langue.
4. Programmation : maintenant ou à une date.
5. Options supplémentaires › **Données personnalisées** : clé `ecran`, valeur `accueil`, `dressing`, `capsule`, `planifier`, `tenue`, `fetes` ou `premium`. Absente ou inconnue : l'accueil.

## Reste à faire : iOS

Clé d'authentification APNs (compte Apple Developer) à déposer dans Firebase, `GoogleService-Info.plist` en secret `GOOGLE_SERVICE_INFO_PLIST`, capacité « Push Notifications », SDK Firebase dans le projet Xcode, plugin dans `includePlugins` (`capacitor.config.ts`).
