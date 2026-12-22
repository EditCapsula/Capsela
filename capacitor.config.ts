import type { CapacitorConfig } from "@capacitor/cli";

/*
 * LES APPLICATIONS iOS ET ANDROID (17/10/2026, plan « Publication sur l'App Store et Google Play », Notion).
 *
 * Capacitor emballe le site statique déjà construit (`out/`, `output: "export"` dans next.config.ts) : même code, même Supabase,
 * mêmes comptes. Le site web (Vercel) n'est pas touché — `npm run build` reste le même ; seul `npm run mobile:sync` copie `out/`
 * dans les projets natifs. Doc : docs/applications-mobiles.md.
 *
 * `appId` est DÉFINITIF une fois l'app publiée : `app.capsela`, dérivé du domaine capsela.app — domaine acheté par la propriétaire,
 * identifiant validé le 27/10/2026 avant le premier envoi aux stores.
 */
const config: CapacitorConfig = {
  appId: "app.capsela",
  appName: "Capsela",
  webDir: "out",
  // Le fond crème de l'app (--color-cream) derrière la vue web : pas d'éclair blanc au démarrage ni au rebond du défilement.
  backgroundColor: "#FBF6EE",
  // iOS sans AdMob (05/11/2026) : la publicité n'existe que sur Android (src/lib/publicite.ts), et ses bibliothèques, déjà signées par
  // Google, faisaient refuser l'envoi à App Store Connect (« Invalid Signature … GoogleMobileAds.framework »). Sur iOS, seuls les
  // plugins qui servent y sont embarqués.
  ios: {
    // La position (11/11/2026) : le plugin natif, pour la fenêtre d'autorisation du système au nom de Capsela (src/lib/weather.ts).
    // Le partage (13/11/2026) : la feuille de partage du téléphone et l'image de la tenue, signée du logo (src/lib/partageNatif.ts).
    includePlugins: [
      "@capacitor/app",
      "@capacitor/browser",
      "@capacitor/local-notifications",
      "@capacitor/geolocation",
      "@capacitor/share",
      "@capacitor/filesystem",
      // Les achats intégrés (17/11/2026, src/lib/achats.ts) : l'abonnement Premium par l'App Store, via RevenueCat.
      "@revenuecat/purchases-capacitor",
    ],
  },
  plugins: {
    // Icônes sombres dans les barres système, sur le crème de l'app (05/11/2026) ; l'écran d'accueil, sombre, les éclaircit
    // (src/lib/fondSysteme.ts). La page reste entre les barres : rien ne passe sous l'encoche ni sous les boutons de navigation.
    SystemBars: { style: "LIGHT" },
    // La petite icône et l'accent des notifications locales, les mêmes que ceux des actus (22/12/2026, AndroidManifest.xml).
    LocalNotifications: { smallIcon: "ic_stat_capsela", iconColor: "#502634" },
    // Une actualité reçue app ouverte s'affiche aussi (22/12/2026, src/lib/actualites.ts). Android seulement : le plugin n'est pas dans
    // `includePlugins` d'iOS, qui demande encore la clé Apple et le SDK Firebase.
    PushNotifications: { presentationOptions: ["alert", "sound"] },
  },
};

export default config;
