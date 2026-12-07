/*
 * LES TEXTES DU SITE VITRINE (07/12/2026, demandé : un site vitrine pour capsela.app, en français et en anglais).
 *
 * UNE IDENTITÉ PROPRE À CAPSELA (07/12/2026, arbitré par la propriétaire : « il ne faut surtout pas copier [le site envoyé en
 * exemple], reprends l'esprit mais le design system et la charte Capsela »). Le site parle comme l'app : les titres sont ceux de
 * ses écrans, avec leur point final (« Mon dressing. », « Ma valise. »), le second temps en italique terracotta ; la promesse est
 * celle de l'accueil de l'app (« La bonne tenue, au bon moment ») ; les images sont celles de Capsela (planches à plat du catalogue,
 * photos éditoriales des occasions, film). Aucun titre, slogan ni enchaînement d'un autre site.
 *
 * Règle du projet (CLAUDE.md) : aucune donnée inventée, et toute phrase sur ce que fait l'app doit être vraie dans le code. Les
 * avantages Premium reprennent PremiumScreen.tsx, sans la mise à plat (masquée tant que le plan Photoroom Plus n'est pas pris,
 * src/lib/miseAPlat.ts) ; les limites gratuites viennent de src/lib/premium.ts ; les occasions et leurs libellés, de OCCASIONS
 * (src/lib/data.ts). Pas d'avis, pas de statistiques : une section sans donnée réelle n'existe pas. Une capture d'écran montre ce
 * que dit son texte, sinon le chapitre montre seulement sa photo.
 *
 * `*texte*` : italique terracotta ; `\n` : retour à la ligne.
 */

export const LIEN_GOOGLE_PLAY = "https://play.google.com/store/apps/details?id=app.capsela";
export const EMAIL_CONTACT = "capsela.app@gmail.com";

/** Les occasions de l'agenda de l'app, avec leurs photos éditoriales (public/editorial/occasions). */
const OCCASIONS_FR = [
  ["quotidien", "Quotidien · Décontracté"],
  ["travail", "Travail · Bureau"],
  ["date", "Rendez-vous amoureux"],
  ["soiree", "Soirée"],
  ["sport", "Sport"],
  ["cocooning", "Cocooning · Maison"],
  ["deplacement", "Voyage · Déplacement"],
  ["evenement", "Événement · Cérémonie"],
];
const OCCASIONS_EN = [
  ["quotidien", "Everyday · Casual"],
  ["travail", "Work · Office"],
  ["date", "Date"],
  ["soiree", "Evening out"],
  ["sport", "Sport"],
  ["cocooning", "Cosy · Home"],
  ["deplacement", "Travel"],
  ["evenement", "Event · Ceremony"],
];

export const TEXTES = {
  fr: {
    langue: "fr",
    titrePage: "Capsela — La bonne tenue, au bon moment",
    description:
      "Capsela compose tes tenues avec les vêtements que tu as déjà, selon ton style, la météo et ton agenda. Sur Android, bientôt sur iPhone.",
    nav: { dressing: "Dressing", tenue: "Tenue du jour", agenda: "Agenda", valise: "Valise", premium: "Premium", telecharger: "Télécharger" },
    autreLangue: { libelle: "EN", lien: "/en/" },
    genre: { femme: "Femme", homme: "Homme", aria: "Afficher le site pour une femme ou pour un homme" },
    hero: {
      sur: "Ton dressing digital",
      titre: "La bonne tenue,\n*au bon moment.*",
      texte: "Capsela compose tes tenues avec les vêtements que tu as déjà, selon ton style, la météo et ce que tu as prévu.",
      googlePlay: "Télécharger sur Google Play",
      appStore: "Bientôt sur l'App Store",
      cartes: {
        femme: { sur: "Samedi soir", titre: "Pour *ta soirée*", alt: "Une tenue planifiée par Capsela pour samedi soir : robe blazer noire, collants, bottines à talon prune, petit sac bordeaux, manteau camel" },
        homme: { sur: "Pluie · 4°", titre: "Pour *ta journée*", alt: "Une tenue composée par Capsela pour la pluie à 4° : manteau camel, chemise bleu ciel, pantalon beige, bottines, écharpe" },
      },
    },
    manifeste: "Ton dressing, tes envies,\n*ta façon de les porter.*",
    chapitres: [
      {
        id: "dressing",
        sur: "Ton dressing",
        titre: "Mon *dressing.*",
        texte: "Prends une pièce en photo : Capsela en retire le fond, lit son type et sa couleur, et la range avec les autres.",
        points: ["Une photo par pièce, détourée", "Recherche et filtres par catégorie", "Ajout depuis un ticket de caisse (Premium)"],
        genres: { femme: { photo: "elle-dressing.webp", photoAlt: "Une femme photographie une veste camel posée sur son lit", ecran: "ecran-femme-2-dressing.webp" }, homme: { photo: "lui-dressing.webp", photoAlt: "Un homme photographie un pull noir posé sur son lit", ecran: "ecran-homme-2-dressing.webp" } },
        ecranAlt: "L'écran Mon dressing de Capsela",
      },
      {
        id: "tenue",
        sur: "Chaque matin",
        titre: "Ma tenue *du jour.*",
        texte: "Une tenue composée avec tes pièces, pour la météo de ta ville et ton occasion. Pas la même que les jours précédents.",
        points: ["Chaussures fermées sous la pluie, manteau quand il fait froid", "« Autre tenue » : la suivante, toujours compatible", "Variée sur les cinq derniers jours"],
        genres: { femme: { photo: "elle-rue-pluie.webp", photoAlt: "Une femme en manteau camel marche sous la pluie dans une rue de Paris", ecran: "ecran-femme-1-tenue.webp" }, homme: { photo: "lui-rue.webp", photoAlt: "Un homme en manteau camel marche sous la pluie dans une rue de Paris", ecran: "ecran-homme-1-tenue.webp" } },
        ecranAlt: "L'écran de la tenue du jour de Capsela",
      },
      {
        id: "agenda",
        sur: "Tes planifications",
        titre: "Mon *agenda.*",
        texte: "Un entretien jeudi, une soirée samedi : choisis le jour, le moment et l'occasion, ta tenue est prête à l'avance.",
        points: ["La prévision météo du jour choisi", "Une notification si la météo change", "Tes tenues et tes valises dans Mes planifications"],
        genres: { femme: { photo: "elle-soiree.webp", photoAlt: "Une femme en robe noire arrive à un dîner d'anniversaire, dans la tenue planifiée" }, homme: { photo: "lui-soiree.webp", photoAlt: "Un homme en chemise ivoire arrive à un dîner d'anniversaire, dans la tenue planifiée" } },
      },
      {
        id: "valise",
        sur: "En voyage",
        titre: "Ma *valise.*",
        texte: "Indique ta destination et tes dates : Capsela choisit les pièces à emporter et compose les looks du séjour.",
        points: ["Les looks d'après la météo de chaque destination", "L'esprit du séjour : conseils et idées d'activités", "Des pièces de ton dressing, rien de plus"],
        genres: { femme: { photo: "elle-valise.webp", photoAlt: "Une femme fait sa valise avec des vêtements pliés", ecran: "ecran-femme-6-esprit.webp" }, homme: { photo: "lui-valise.webp", photoAlt: "Un homme fait sa valise avec des vêtements pliés", ecran: "ecran-homme-6-esprit.webp" } },
        ecranAlt: "L'onglet L'esprit du séjour de la valise Capsela",
      },
    ],
    // LA PERSONNALISATION (07/12/2026, demandé : « illustrer que les recommandations prennent en compte les couleurs préférées, la
    // colorimétrie et la morphologie »). Chaque phrase est vraie dans le moteur : la préférence de palette (R-S10, logic.ts), la
    // colorimétrie près du visage et le métal des bijoux (colorimetrieMoteur.ts), la silhouette (silhouetteRonde, capsule.ts) et les
    // coupes préférées (coupesPieces.ts). La colorimétrie se déduit d'un questionnaire sur des traits déclarés, jamais d'une photo.
    perso: {
      sur: "Rien que pour toi",
      titre: "Tes couleurs, ta colorimétrie,\n*ta silhouette.*",
      texte: "Chaque tenue proposée tient compte de ce que tu as dit de toi.",
      couleurs: { titre: "Tes couleurs préférées", texte: "Choisis les teintes que tu aimes porter : Capsela les privilégie quand elle compose tes tenues." },
      colorimetrie: { titre: "Ta colorimétrie", texte: "Quelques questions sur tes yeux, tes cheveux, le blanc et le métal que tu préfères, jamais de photo : Capsela en déduit ta saison, place ses couleurs près du visage et accorde tes bijoux au bon métal.", saisons: ["Printemps", "Été", "Automne", "Hiver"] },
      silhouette: {
        femme: { titre: "Ta silhouette", texte: "Indique ta silhouette, ou découvre-la avec le quiz : Capsela privilégie les coupes qui la mettent en valeur." },
        homme: { titre: "Tes coupes", texte: "Ajustées, droites ou amples : Capsela fait passer en premier les coupes que tu préfères.", coupes: ["Ajustées", "Droites", "Amples"] },
      },
    },
    occasions: { sur: "Pour chaque occasion", titre: "Quelle est *l'occasion ?*", liste: OCCASIONS_FR },
    style: {
      sur: "Rien que pour toi",
      titre: "Mon *style.*",
      texte: "Choisis les styles qui te ressemblent : Capsela en tire ta capsule, une sélection de pièces pensée pour ton style et la saison. Ton dressing, ce sont tes pièces ; ta capsule les complète là où il en manque.",
      photo: "editorial-capsule.webp",
      photoAlt: "Une capsule de pièces posées à plat",
      genres: { femme: { ecran: "ecran-femme-5-style.webp" }, homme: { ecran: "ecran-homme-5-style.webp" } },
      ecranAlt: "L'écran Quel style te ressemble de Capsela",
      // Les styles de l'onboarding (STYLE_CONFIG et EXPOSED_STYLE_IDS, profile.ts) : neuf pour les femmes, sept pour les hommes, chacun
      // avec une photo de look porté de l'app (public/images/styles/looks/<genre>). Libellés et descriptions repris de l'app.
      galerie: {
        femme: {
          titre: "Neuf styles,\n*un seul qui te ressemble.*",
          liste: [
            ["minimaliste", "Minimaliste", "Épuré, essentiel et intemporel."],
            ["casual-chic", "Casual chic", "Décontracté mais soigné, facile au quotidien."],
            ["classique-chic", "Classique chic", "Élégant, féminin et toujours approprié."],
            ["romantique", "Romantique", "Douceur, fluidité et détails féminins."],
            ["boheme", "Bohème", "Naturel, libre et inspiré des voyages."],
            ["streetwear", "Streetwear", "Urbain, confort et attitude décontractée."],
            ["preppy", "Preppy", "Soigné, frais et esprit collégial."],
            ["glamour", "Glamour", "Sophistiqué, audacieux et résolument élégant."],
            ["creatif", "Créatif", "Imprimés, couleurs et lignes inattendues."],
          ],
        },
        homme: {
          titre: "Sept styles,\n*un seul qui te ressemble.*",
          liste: [
            ["minimaliste", "Minimaliste", "Épuré, essentiel et intemporel."],
            ["casual-chic", "Casual chic", "Décontracté mais soigné, facile au quotidien."],
            ["classique-chic", "Classique chic", "Élégant et toujours approprié."],
            ["boheme", "Bohème", "Naturel, libre et inspiré des voyages."],
            ["streetwear", "Streetwear", "Urbain, confort et attitude décontractée."],
            ["preppy", "Preppy", "Soigné, frais et esprit collégial."],
            ["creatif", "Créatif / Artistique", "Original, expressif, hors des codes classiques."],
          ],
        },
      },
    },
    film: { sur: "Capsela en images", titre: "Une journée,\n*une tenue.*", aria: "Film de présentation de Capsela" },
    premium: {
      sur: "Pour aller plus loin",
      titre: "Capsela *Premium.*",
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
      titre: "Tes *questions.*",
      questions: [
        { q: "Capsela est-elle gratuite ?", r: "Oui. L'application est gratuite ; l'abonnement Premium, facultatif, lève les limites (dressing, tenues, valises) et ajoute des services." },
        { q: "Sur quels téléphones ?", r: "Capsela est disponible sur Android, via Google Play. La version iPhone arrive bientôt sur l'App Store." },
        { q: "Dois-je photographier tout mon dressing ?", r: "Non. Sans aucune pièce, Capsela te propose déjà des tenues à partir d'une capsule adaptée à ton style. Chaque pièce que tu ajoutes rend les propositions plus personnelles." },
        { q: "Que deviennent mes photos et mes données ?", r: "Elles servent à faire fonctionner ton dressing et tes tenues. Tu peux supprimer ton compte et tes données à tout moment, depuis l'app ou par e-mail. Le détail est dans la politique de confidentialité." },
      ],
    },
    final: { titre: "Ta prochaine tenue\n*t'attend.*" },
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
    nav: { dressing: "Wardrobe", tenue: "Today's outfit", agenda: "Plans", valise: "Suitcase", premium: "Premium", telecharger: "Download" },
    autreLangue: { libelle: "FR", lien: "/" },
    genre: { femme: "Women", homme: "Men", aria: "Show the site for women or for men" },
    hero: {
      sur: "Your digital wardrobe",
      titre: "The right outfit,\n*at the right moment.*",
      texte: "Capsela builds outfits from the clothes you already own, based on your style, the weather and your plans.",
      googlePlay: "Get it on Google Play",
      appStore: "Coming soon to the App Store",
      cartes: {
        femme: { sur: "Saturday night", titre: "For *your evening*", alt: "An outfit planned by Capsela for Saturday night: black blazer dress, tights, plum heeled ankle boots, small burgundy bag, camel coat" },
        homme: { sur: "Rain · 4°", titre: "For *your day*", alt: "An outfit composed by Capsela for rain at 4°: camel coat, sky-blue shirt, beige trousers, ankle boots, scarf" },
      },
    },
    manifeste: "Your wardrobe, your mood,\n*your way of wearing them.*",
    chapitres: [
      {
        id: "dressing",
        sur: "Your wardrobe",
        titre: "My *wardrobe.*",
        texte: "Take a photo of a piece: Capsela removes the background, reads its type and colour, and files it with the rest.",
        points: ["One photo per piece, background removed", "Search and filters by category", "Add from a receipt (Premium)"],
        genres: { femme: { photo: "elle-dressing.webp", photoAlt: "A woman photographs a camel jacket laid on her bed", ecran: "ecran-femme-2-dressing.webp" }, homme: { photo: "lui-dressing.webp", photoAlt: "A man photographs a black sweater laid on his bed", ecran: "ecran-homme-2-dressing.webp" } },
        ecranAlt: "Capsela's My wardrobe screen",
      },
      {
        id: "tenue",
        sur: "Every morning",
        titre: "Today's *outfit.*",
        texte: "An outfit made from your pieces, for your city's weather and your occasion. Not the same as the days before.",
        points: ["Closed shoes in the rain, a coat when it's cold", "“Another outfit”: the next one, always compatible", "Varied over the last five days"],
        genres: { femme: { photo: "elle-rue-pluie.webp", photoAlt: "A woman in a camel coat walks through the rain on a Paris street", ecran: "ecran-femme-1-tenue.webp" }, homme: { photo: "lui-rue.webp", photoAlt: "A man in a camel coat walks through the rain on a Paris street", ecran: "ecran-homme-1-tenue.webp" } },
        ecranAlt: "Capsela's outfit of the day screen",
      },
      {
        id: "agenda",
        sur: "Your plans",
        titre: "My *plans.*",
        texte: "An interview on Thursday, a party on Saturday: pick the day, the time and the occasion, your outfit is ready ahead of time.",
        points: ["The weather forecast for the chosen day", "A notification if the weather changes", "Your outfits and suitcases in My plans"],
        genres: { femme: { photo: "elle-soiree.webp", photoAlt: "A woman in a black dress arrives at a birthday dinner, in her planned outfit" }, homme: { photo: "lui-soiree.webp", photoAlt: "A man in an ivory shirt arrives at a birthday dinner, in his planned outfit" } },
      },
      {
        id: "valise",
        sur: "On the road",
        titre: "My *suitcase.*",
        texte: "Enter your destination and dates: Capsela picks the pieces to pack and builds the looks for your stay.",
        points: ["Looks based on each destination's weather", "The spirit of the trip: tips and activity ideas", "Pieces from your wardrobe, nothing more"],
        genres: { femme: { photo: "elle-valise.webp", photoAlt: "A woman packs a suitcase with folded clothes", ecran: "ecran-femme-6-esprit.webp" }, homme: { photo: "lui-valise.webp", photoAlt: "A man packs a suitcase with folded clothes", ecran: "ecran-homme-6-esprit.webp" } },
        ecranAlt: "The spirit of the trip tab of Capsela's suitcase",
      },
    ],
    perso: {
      sur: "Just for you",
      titre: "Your colours, your colour season,\n*your silhouette.*",
      texte: "Every outfit suggested takes into account what you told Capsela about yourself.",
      couleurs: { titre: "Your favourite colours", texte: "Pick the shades you love to wear: Capsela favours them when it builds your outfits." },
      colorimetrie: { titre: "Your colour season", texte: "A few questions about your eyes, your hair, the white and the metal you prefer, never a photo: Capsela works out your season, keeps its colours near your face and matches your jewellery to the right metal.", saisons: ["Spring", "Summer", "Autumn", "Winter"] },
      silhouette: {
        femme: { titre: "Your silhouette", texte: "Share your silhouette, or find it with the quiz: Capsela favours the cuts that flatter it." },
        homme: { titre: "Your fits", texte: "Slim, straight or relaxed: Capsela puts the fits you prefer first.", coupes: ["Slim", "Straight", "Relaxed"] },
      },
    },
    occasions: { sur: "For every occasion", titre: "What's *the occasion?*", liste: OCCASIONS_EN },
    style: {
      sur: "Just for you",
      titre: "My *style.*",
      texte: "Choose the styles that feel like you: Capsela builds your capsule from them, a selection of pieces designed for your style and the season. Your wardrobe is your own pieces; your capsule fills in where some are missing.",
      photo: "editorial-capsule.webp",
      photoAlt: "A capsule of pieces laid flat",
      genres: { femme: { ecran: "ecran-femme-5-style.webp" }, homme: { ecran: "ecran-homme-5-style.webp" } },
      ecranAlt: "Capsela's style selection screen",
      galerie: {
        femme: {
          titre: "Nine styles,\n*one that feels like you.*",
          liste: [
            ["minimaliste", "Minimalist", "Clean, essential and timeless."],
            ["casual-chic", "Casual chic", "Relaxed yet polished, easy every day."],
            ["classique-chic", "Classic chic", "Elegant, feminine and always appropriate."],
            ["romantique", "Romantic", "Softness, fluidity and feminine details."],
            ["boheme", "Boho", "Natural, free and travel-inspired."],
            ["streetwear", "Streetwear", "Urban, comfortable and laid-back."],
            ["preppy", "Preppy", "Neat, fresh and collegiate."],
            ["glamour", "Glamour", "Sophisticated, bold and truly elegant."],
            ["creatif", "Creative", "Prints, colours and unexpected lines."],
          ],
        },
        homme: {
          titre: "Seven styles,\n*one that feels like you.*",
          liste: [
            ["minimaliste", "Minimalist", "Clean, essential and timeless."],
            ["casual-chic", "Casual chic", "Relaxed yet polished, easy every day."],
            ["classique-chic", "Classic chic", "Elegant and always appropriate."],
            ["boheme", "Boho", "Natural, free and travel-inspired."],
            ["streetwear", "Streetwear", "Urban, comfortable and laid-back."],
            ["preppy", "Preppy", "Neat, fresh and collegiate."],
            ["creatif", "Creative / Artistic", "Original, expressive, beyond the classic codes."],
          ],
        },
      },
    },
    film: { sur: "Capsela in pictures", titre: "One day,\n*one outfit.*", aria: "Capsela presentation film (in French)" },
    premium: {
      sur: "To go further",
      titre: "Capsela *Premium.*",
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
      titre: "Your *questions.*",
      questions: [
        { q: "Is Capsela free?", r: "Yes. The app is free; the optional Premium subscription lifts the limits (wardrobe, outfits, suitcases) and adds services." },
        { q: "Which phones?", r: "Capsela is available on Android, through Google Play. The iPhone version is coming soon to the App Store." },
        { q: "Do I have to photograph my whole wardrobe?", r: "No. With no pieces at all, Capsela already suggests outfits from a capsule suited to your style. Every piece you add makes the suggestions more personal." },
        { q: "What happens to my photos and data?", r: "They are used to run your wardrobe and outfits. You can delete your account and data at any time, from the app or by email. The details are in the privacy policy (in French)." },
      ],
    },
    final: { titre: "Your next outfit\n*is waiting.*" },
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
