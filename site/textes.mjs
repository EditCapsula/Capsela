/*
 * LES TEXTES DU SITE VITRINE (07/12/2026, demandé : « que capsela.app renvoie vers un site comme celui-ci », en français et en anglais ;
 * structure reprise des captures envoyées : en-tête flottant, accueil « tes vêtements → l'app → ta tenue », sections numérotées).
 *
 * Règle du projet (CLAUDE.md) : aucune donnée inventée, et toute phrase qui dit ce que fait l'app doit être vraie dans le code. Chaque
 * point des listes renvoie à une fonction existante (détourage, recherche du Dressing, ticket de caisse Premium, Journal, tenue du jour
 * selon la météo et l'occasion, « Autre tenue », diversité sur cinq jours, Planifier, alertes météo des tenues planifiées, valise,
 * « L'esprit du séjour »). Les avantages Premium reprennent PremiumScreen.tsx, sans la mise à plat (masquée tant que le plan Photoroom
 * Plus n'est pas pris, cf. src/lib/miseAPlat.ts) ; les limites gratuites viennent de src/lib/premium.ts. Pas d'avis, pas de chiffres
 * d'utilisateurs ni de statistiques sans source : une section sans donnée réelle n'existe pas.
 *
 * Une section sans capture qui lui corresponde montre une `photo` à la place du téléphone. Un point peut porter son `ecran` : la vraie capture de l'app qui le montre ; sans capture, le téléphone garde l'écran de la
 * section (jamais une capture qui montrerait autre chose que ce que dit le point).
 *
 * `*texte*` : italique terracotta (le second temps des titres, comme dans l'app) ; `\n` : retour à la ligne.
 */

export const LIEN_GOOGLE_PLAY = "https://play.google.com/store/apps/details?id=app.capsela";
export const EMAIL_CONTACT = "capsela.app@gmail.com";

/**
 * L'accueil en trois temps : « tes vêtements » (les pièces de la tenue, mêlées à d'autres pièces du catalogue : pull col roulé, sweat,
 * baskets blanches), « Capsela » (la tenue « pluie, 4° » du film, telle que le moteur l'a composée), « ta tenue » (l'homme qui la porte).
 * La carte du milieu n'imite pas un écran d'app : elle montre la tenue, et c'est exactement celle que porte la photo.
 */
export const PIECES_EN_VRAC = ["p-pull.webp", "p-manteau.webp", "p-sweat.webp", "p-chemise.webp", "p-baskets.webp", "p-pantalon.webp", "p-bottines.webp", "p-echarpe.webp"];
export const PIECES_TENUE = ["p-manteau.webp", "p-chemise.webp", "p-pantalon.webp", "p-bottines.webp", "p-echarpe.webp"];

export const TEXTES = {
  fr: {
    langue: "fr",
    titrePage: "Capsela — La bonne tenue, au bon moment",
    description:
      "Capsela compose tes tenues avec les vêtements que tu as déjà, selon ton style, la météo et ce que tu as prévu. Sur Android, bientôt sur iPhone.",
    nav: { fonctionnalites: "Fonctionnalités", premium: "Premium", faq: "Questions", telecharger: "Télécharger l'app" },
    autreLangue: { libelle: "EN", lien: "/en/" },
    hero: {
      titre: "Un dressing plein,\n*rien à te mettre ?*",
      texte: "Capsela compose tes tenues avec les vêtements que tu as déjà, selon ton style, la météo et ce que tu as prévu.",
      etapes: ["Tes vêtements", "Capsela", "Ta tenue"],
      carte: { sur: "Ta tenue du jour", meteo: "Pluie · 4°" },
      googlePlay: "Disponible sur Google Play",
      appStore: "Bientôt sur l'App Store",
      alts: { pieces: "Les pièces d'une tenue : manteau camel, chemise bleu ciel, pantalon beige, bottines", ecran: "La tenue proposée par Capsela pour la pluie à 4°", personne: "Un homme porte cette tenue sous la pluie" },
    },
    accroche: { sur: "Pourquoi Capsela", titre: "La tenue est déjà dans ton dressing.\n*Capsela la trouve pour toi.*" },
    sections: [
      {
        id: "dressing",
        numero: "01 / Ton dressing",
        titre: "Du désordre,\n*à la clarté*",
        texte: "Prends tes pièces en photo une fois. Ensuite, tu retrouves chacune en quelques secondes, et tu vois enfin ce que tu portes vraiment.",
        ecran: "ecran-femme-2-dressing.webp",
        ecranAlt: "L'écran Dressing de Capsela",
        points: [
          { icone: "photo", titre: "Une photo par pièce", texte: "Capsela en retire le fond et lit son type et sa couleur.", ecran: "ecran-femme-2-dressing.webp" },
          { icone: "loupe", titre: "Tout retrouver", texte: "Cherche une pièce ou filtre par catégorie : elle est là.", ecran: "ecran-homme-2-dressing.webp" },
          { icone: "ticket", titre: "Depuis un ticket de caisse", texte: "Photographie ton ticket : une fiche par vêtement acheté. Premium." },
          { icone: "journal", titre: "Ce que tu portes vraiment", texte: "Le journal garde tes tenues portées, jour après jour." },
        ],
      },
      {
        id: "tenue",
        numero: "02 / Ta tenue du jour",
        titre: "Il pleut, il fait froid ?\n*Ta tenue est prête*",
        texte: "Chaque matin, une tenue composée avec tes pièces, pour la météo de ta ville et ce que tu as prévu.",
        ecran: "ecran-femme-1-tenue.webp",
        ecranAlt: "L'écran de la tenue du jour de Capsela",
        points: [
          { icone: "meteo", titre: "Selon la météo", texte: "Chaussures fermées sous la pluie, manteau quand il fait froid.", ecran: "ecran-femme-1-tenue.webp" },
          { icone: "occasion", titre: "Selon ton occasion", texte: "Bureau, entretien, rendez-vous, soirée, sport, voyage…", ecran: "ecran-homme-1-tenue.webp" },
          { icone: "autre", titre: "Une autre idée ?", texte: "« Autre tenue » te propose la suivante, toujours compatible." },
          { icone: "varie", titre: "Jamais la même", texte: "Capsela varie d'un jour à l'autre, sur les cinq derniers jours." },
        ],
      },
      {
        id: "planifier",
        numero: "03 / Tes planifications",
        titre: "Un entretien, une soirée ?\n*C'est déjà prévu*",
        texte: "Choisis le jour, le moment et l'occasion : ta tenue est prête à l'avance.",
        // Pas encore de capture de l'écran Planifier : la photo de la soirée, plutôt qu'un écran qui montrerait autre chose.
        photo: "elle-soiree.webp",
        photoAlt: "Une femme en robe noire arrive à un dîner d'anniversaire, dans la tenue planifiée",
        points: [
          { icone: "calendrier", titre: "Le jour, le moment, l'occasion", texte: "Samedi soir, une soirée habillée : la tenue est composée pour ça." },
          { icone: "meteo", titre: "La météo du jour J", texte: "La tenue tient compte de la prévision du jour choisi." },
          { icone: "cloche", titre: "Prévenu si la météo change", texte: "Une notification si la pluie s'invite sur une tenue planifiée." },
          { icone: "liste", titre: "Tout au même endroit", texte: "Tes tenues planifiées et tes valises, dans Mes planifications." },
        ],
      },
      {
        id: "valise",
        numero: "04 / Ta valise",
        titre: "Pars léger,\n*habille-toi bien*",
        texte: "Indique ta destination et tes dates : Capsela prépare la valise avec tes pièces.",
        ecran: "ecran-femme-4-valise.webp",
        ecranAlt: "L'écran Valise de Capsela",
        points: [
          { icone: "valise", titre: "Les pièces à emporter", texte: "Choisies dans ton dressing, pour la durée du séjour.", ecran: "ecran-femme-4-valise.webp" },
          { icone: "meteo", titre: "La météo sur place", texte: "Des looks pensés pour la prévision de chaque destination.", ecran: "ecran-homme-4-valise.webp" },
          { icone: "boussole", titre: "L'esprit du séjour", texte: "Conseils et idées d'activités pour ta destination.", ecran: "ecran-femme-6-esprit.webp" },
        ],
      },
    ],
    perso: {
      sur: "Rien que pour toi",
      titre: "Ton style, ta silhouette,\n*tes couleurs*",
      texte: "Choisis les styles qui te ressemblent, indique ta silhouette et tes couleurs : Capsela s'en sert pour choisir les coupes et les associations qui te mettent en valeur.",
      ecran: "ecran-femme-5-style.webp",
      ecranAlt: "L'écran de choix du style de Capsela",
    },
    film: { sur: "Capsela en 30 secondes", titre: "Une journée,\n*une tenue*", aria: "Film de présentation de Capsela" },
    premium: {
      sur: "Capsela Premium",
      titre: "Aller *plus loin*",
      texte: "Capsela est gratuite. Premium lève les limites et ajoute des services.",
      avantages: [
        { titre: "Dressing illimité", texte: "Au-delà de 50 pièces, ajoute tout ce que tu possèdes." },
        { titre: "Tenues sans limite", texte: "Autant de tenues que tu veux. Sans abonnement, 2 par jour." },
        { titre: "Valises sans limite", texte: "Garde toutes tes valises. Sans abonnement, 2 à la fois." },
        { titre: "L'œil de Capsela", texte: "Montre ta tenue à Capsela : ce qui fonctionne, ce que tu peux ajuster." },
        { titre: "Ajout depuis un ticket de caisse", texte: "Photographie ton ticket : une fiche par vêtement acheté." },
      ],
      prix: "4,99 € par mois, sans engagement, ou 54,99 € par an.",
    },
    faq: {
      titre: "Tes *questions*",
      questions: [
        { q: "Capsela est-elle gratuite ?", r: "Oui. L'application est gratuite ; l'abonnement Premium, facultatif, lève les limites (dressing, tenues, valises) et ajoute des services." },
        { q: "Sur quels téléphones ?", r: "Capsela est disponible sur Android, via Google Play. La version iPhone arrive bientôt sur l'App Store." },
        { q: "Dois-je photographier tout mon dressing ?", r: "Non. Sans aucune pièce, Capsela te propose déjà des tenues à partir d'une capsule adaptée à ton style. Chaque pièce que tu ajoutes rend les propositions plus personnelles." },
        { q: "Que deviennent mes photos et mes données ?", r: "Elles servent à faire fonctionner ton dressing et tes tenues. Tu peux supprimer ton compte et tes données à tout moment, depuis l'app ou par e-mail. Le détail est dans la politique de confidentialité." },
      ],
    },
    final: { titre: "Ta prochaine tenue\n*t'attend*" },
    pied: {
      contact: "Nous écrire",
      legal: "Informations légales",
      liens: [
        { slug: "mentions-legales", libelle: "Mentions légales" },
        { slug: "confidentialite", libelle: "Confidentialité" },
        { slug: "cgu", libelle: "CGU" },
        { slug: "cgv", libelle: "CGV" },
        { slug: "cookies", libelle: "Cookies" },
        { slug: "suppression-compte", libelle: "Supprimer ton compte" },
      ],
      droits: "© Capsela",
    },
  },
  en: {
    langue: "en",
    titrePage: "Capsela — The right outfit, at the right moment",
    description:
      "Capsela builds outfits from the clothes you already own, based on your style, the weather and your plans. On Android, coming soon to iPhone.",
    nav: { fonctionnalites: "Features", premium: "Premium", faq: "FAQ", telecharger: "Get the app" },
    autreLangue: { libelle: "FR", lien: "/" },
    hero: {
      titre: "A full wardrobe,\n*nothing to wear?*",
      texte: "Capsela builds outfits from the clothes you already own, based on your style, the weather and your plans.",
      etapes: ["Your clothes", "Capsela", "Your outfit"],
      carte: { sur: "Today's outfit", meteo: "Rain · 4°" },
      googlePlay: "Get it on Google Play",
      appStore: "Coming soon to the App Store",
      alts: { pieces: "The pieces of an outfit: camel coat, sky-blue shirt, beige trousers, ankle boots", ecran: "The outfit Capsela suggests for rain at 4°", personne: "A man wears this outfit in the rain" },
    },
    accroche: { sur: "Why Capsela", titre: "The outfit is already in your wardrobe.\n*Capsela finds it for you.*" },
    sections: [
      {
        id: "dressing",
        numero: "01 / Your wardrobe",
        titre: "From clutter,\n*to clarity*",
        texte: "Photograph your pieces once. Then find any of them in seconds, and finally see what you really wear.",
        ecran: "ecran-femme-2-dressing.webp",
        ecranAlt: "Capsela's Wardrobe screen",
        points: [
          { icone: "photo", titre: "One photo per piece", texte: "Capsela removes the background and reads its type and colour.", ecran: "ecran-femme-2-dressing.webp" },
          { icone: "loupe", titre: "Find everything", texte: "Search for a piece or filter by category: there it is.", ecran: "ecran-homme-2-dressing.webp" },
          { icone: "ticket", titre: "From a receipt", texte: "Snap your receipt: one entry per garment bought. Premium." },
          { icone: "journal", titre: "What you really wear", texte: "The journal keeps the outfits you wore, day after day." },
        ],
      },
      {
        id: "tenue",
        numero: "02 / Today's outfit",
        titre: "Rainy and cold?\n*Your outfit is ready*",
        texte: "Every morning, an outfit made from your pieces, for your city's weather and your plans.",
        ecran: "ecran-femme-1-tenue.webp",
        ecranAlt: "Capsela's outfit of the day screen",
        points: [
          { icone: "meteo", titre: "For the weather", texte: "Closed shoes in the rain, a coat when it's cold.", ecran: "ecran-femme-1-tenue.webp" },
          { icone: "occasion", titre: "For your occasion", texte: "Office, interview, date, night out, sport, travel…", ecran: "ecran-homme-1-tenue.webp" },
          { icone: "autre", titre: "Another idea?", texte: "“Another outfit” suggests the next one, always compatible." },
          { icone: "varie", titre: "Never the same", texte: "Capsela varies from day to day, over the last five days." },
        ],
      },
      {
        id: "planifier",
        numero: "03 / Your plans",
        titre: "An interview, a night out?\n*Already planned*",
        texte: "Pick the day, the time and the occasion: your outfit is ready ahead of time.",
        photo: "elle-soiree.webp",
        photoAlt: "A woman in a black dress arrives at a birthday dinner, in her planned outfit",
        points: [
          { icone: "calendrier", titre: "Day, time, occasion", texte: "Saturday night, a dressy evening: the outfit is built for it." },
          { icone: "meteo", titre: "The weather on the day", texte: "The outfit follows the forecast for the chosen day." },
          { icone: "cloche", titre: "Told if the weather changes", texte: "A notification if rain shows up on a planned outfit." },
          { icone: "liste", titre: "All in one place", texte: "Your planned outfits and suitcases, in My plans." },
        ],
      },
      {
        id: "valise",
        numero: "04 / Your suitcase",
        titre: "Travel light,\n*dress well*",
        texte: "Enter your destination and dates: Capsela packs your suitcase with your own pieces.",
        ecran: "ecran-femme-4-valise.webp",
        ecranAlt: "Capsela's Suitcase screen",
        points: [
          { icone: "valise", titre: "What to pack", texte: "Picked from your wardrobe, for the length of your stay.", ecran: "ecran-femme-4-valise.webp" },
          { icone: "meteo", titre: "The local weather", texte: "Looks built for the forecast of each destination.", ecran: "ecran-homme-4-valise.webp" },
          { icone: "boussole", titre: "The spirit of the trip", texte: "Tips and activity ideas for your destination.", ecran: "ecran-femme-6-esprit.webp" },
        ],
      },
    ],
    perso: {
      sur: "Just for you",
      titre: "Your style, your silhouette,\n*your colours*",
      texte: "Choose the styles that feel like you, share your silhouette and your colours: Capsela uses them to pick the cuts and pairings that suit you.",
      ecran: "ecran-femme-5-style.webp",
      ecranAlt: "Capsela's style selection screen",
    },
    film: { sur: "Capsela in 30 seconds", titre: "One day,\n*one outfit*", aria: "Capsela presentation film (in French)" },
    premium: {
      sur: "Capsela Premium",
      titre: "Go *further*",
      texte: "Capsela is free. Premium lifts the limits and adds services.",
      avantages: [
        { titre: "Unlimited wardrobe", texte: "Beyond 50 pieces, add everything you own." },
        { titre: "Unlimited outfits", texte: "As many outfits as you like. Without a subscription, 2 a day." },
        { titre: "Unlimited suitcases", texte: "Keep all your suitcases. Without a subscription, 2 at a time." },
        { titre: "Capsela's eye", texte: "Show your outfit to Capsela: what works, what you could adjust." },
        { titre: "Add from a receipt", texte: "Snap your receipt: one entry per garment bought." },
      ],
      prix: "€4.99 a month, no commitment, or €54.99 a year.",
    },
    faq: {
      titre: "Your *questions*",
      questions: [
        { q: "Is Capsela free?", r: "Yes. The app is free; the optional Premium subscription lifts the limits (wardrobe, outfits, suitcases) and adds services." },
        { q: "Which phones?", r: "Capsela is available on Android, through Google Play. The iPhone version is coming soon to the App Store." },
        { q: "Do I have to photograph my whole wardrobe?", r: "No. With no pieces at all, Capsela already suggests outfits from a capsule suited to your style. Every piece you add makes the suggestions more personal." },
        { q: "What happens to my photos and data?", r: "They are used to run your wardrobe and outfits. You can delete your account and data at any time, from the app or by email. The details are in the privacy policy (in French)." },
      ],
    },
    final: { titre: "Your next outfit\n*is waiting*" },
    pied: {
      contact: "Contact us",
      legal: "Legal information (in French)",
      liens: [
        { slug: "mentions-legales", libelle: "Legal notice" },
        { slug: "confidentialite", libelle: "Privacy" },
        { slug: "cgu", libelle: "Terms of use" },
        { slug: "cgv", libelle: "Terms of sale" },
        { slug: "cookies", libelle: "Cookies" },
        { slug: "suppression-compte", libelle: "Delete your account" },
      ],
      droits: "© Capsela",
    },
  },
};
