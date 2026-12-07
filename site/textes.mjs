/*
 * LES TEXTES DU SITE VITRINE (07/12/2026, demandé : un site vitrine pour capsela.app, en français et en anglais).
 *
 * UNE IDENTITÉ PROPRE À CAPSELA (07/12/2026, arbitré par la propriétaire : « il ne faut surtout pas copier [le site envoyé en
 * exemple], reprends l'esprit mais le design system et la charte Capsela »). Le site parle comme l'app : les titres sont ceux de
 * ses écrans, avec leur point final, le second temps en italique terracotta ; les images sont celles de Capsela.
 *
 * LA REFONTE DU 07/12/2026 (brief « Refonte UX/UI, direction artistique et conversion ») : la capsule juste après l'accueil, le
 * dressing et la capsule bien distingués (le dressing, ce sont TES pièces ; la capsule, la sélection que Capsela te propose),
 * l'onglet Femme / Homme qui change aussi les titres de personnalisation et l'affiche du film, Premium en deux cartes de prix, une
 * FAQ réordonnée.
 *
 * RÈGLE DU PROJET (CLAUDE.md) : aucune donnée inventée, et toute phrase sur ce que fait l'app doit être vraie dans le code.
 *   · La capsule : computeDefaultCapsule, STRATEGIE_PRODUCTION (capsule.ts) — style, saison, couleurs préférées et colorimétrie
 *     (colorimetrieCapsule « hierarchie »), coupes préférées, silhouette. Elle complète le dressing là où il manque des pièces
 *     (composeWardrobePool). Un lien partenaire n'existe que pour certaines pièces (lien_affiliation, en stock).
 *   · Le ticket de caisse n'est PAS cité : il est masqué partout dans l'app (TICKET_DE_CAISSE_VISIBLE, 16/11/2026).
 *   · Premium : les limites de premium.ts (50 pièces, 2 tenues générées par jour, 2 valises) et les prix de PremiumScreen.tsx.
 *     « L'œil de Capsela » est Premium (AVIS_DE_STYLISTE, autorisations.ts, 07/12/2026), comme le dit l'écran Premium de l'app.
 *   · La mise à plat n'est pas citée : masquée tant que le plan Photoroom Plus n'est pas pris (miseAPlat.ts).
 * Pas d'avis, pas de statistiques. Une capture d'écran montre ce que dit son texte, sinon le chapitre montre sa seule photo.
 *
 * `*texte*` : italique terracotta ; `\n` : retour à la ligne.
 */

export const LIEN_GOOGLE_PLAY = "https://play.google.com/store/apps/details?id=app.capsela";
export const EMAIL_CONTACT = "capsela.app@gmail.com";

/*
 * LES PIÈCES DE LA CAPSULE MONTRÉES SUR LE SITE : des pièces du catalogue, rognées (site/medias). `lien` reste vide : deux d'entre elles
 * ont un lien partenaire (cabas 483, sac 942), mais un lien d'affiliation posé sur le site suppose que le site soit déclaré comme espace
 * de diffusion chez Awin, et la page, statique, ne saurait pas qu'une pièce est épuisée. À remplir seulement après accord de la
 * propriétaire : le bouton « Voir la pièce » et la mention « Lien partenaire » n'apparaissent que pour une pièce dont `lien` est rempli.
 */
const PIECES_CAPSULE = {
  femme: [
    { fichier: "cf-manteau.webp", fr: "Manteau droit en laine", en: "Straight wool coat", lien: null },
    { fichier: "cf-pull.webp", fr: "Pull col roulé fin", en: "Fine roll-neck sweater", lien: null },
    { fichier: "cf-pantalon.webp", fr: "Pantalon large à pinces", en: "Wide pleated trousers", lien: null },
    { fichier: "cf-bottines.webp", fr: "Bottines en cuir", en: "Leather ankle boots", lien: null },
    { fichier: "cf-cabas.webp", fr: "Cabas en cuir", en: "Leather tote", lien: null },
    { fichier: "cf-foulard.webp", fr: "Foulard", en: "Silk scarf", lien: null },
  ],
  homme: [
    { fichier: "p-manteau.webp", fr: "Manteau long", en: "Long coat", lien: null },
    { fichier: "p-pull.webp", fr: "Pull col roulé fin", en: "Fine roll-neck sweater", lien: null },
    { fichier: "p-chemise.webp", fr: "Chemise en popeline", en: "Poplin shirt", lien: null },
    { fichier: "p-pantalon.webp", fr: "Pantalon à pinces", en: "Pleated trousers", lien: null },
    { fichier: "p-bottines.webp", fr: "Bottines Chelsea", en: "Chelsea boots", lien: null },
    { fichier: "p-echarpe.webp", fr: "Écharpe épaisse", en: "Chunky scarf", lien: null },
  ],
};
const pieces = (langue) => ({
  femme: PIECES_CAPSULE.femme.map((p) => ({ fichier: p.fichier, nom: p[langue], lien: p.lien })),
  homme: PIECES_CAPSULE.homme.map((p) => ({ fichier: p.fichier, nom: p[langue], lien: p.lien })),
});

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
    titrePage: "Capsela — Dressing digital, capsule et tenue du jour",
    description:
      "Capsela sélectionne les pièces qui te ressemblent, organise ton dressing et compose ta tenue selon la météo et ton agenda. Gratuite sur Android.",
    nav: { capsule: "Capsule", dressing: "Dressing", tenue: "Tenue du jour", agenda: "Agenda", valise: "Valise", premium: "Premium", telecharger: "Télécharger", menu: "Menu" },
    autreLangue: { libelle: "EN", lien: "/en/", aria: "English version" },
    genre: { femme: "Femme", homme: "Homme", aria: "Afficher le site pour une femme ou pour un homme" },
    defiler: "Fais défiler",
    hero: {
      sur: "Ton dressing digital",
      titre: "La bonne tenue,\n*au bon moment.*",
      texte: "Capsela sélectionne les pièces qui te ressemblent, organise ton dressing et compose ta tenue selon la météo et ton agenda.",
      googlePlay: "Télécharger sur Google Play",
      decouvrir: "Découvrir la capsule",
      iphone: "Version iPhone bientôt disponible",
      cartes: {
        femme: { sur: "Samedi soir", titre: "Pour *ta soirée*", alt: "Une tenue planifiée par Capsela pour samedi soir : robe blazer noire, collants, bottines à talon prune, petit sac bordeaux, manteau camel" },
        homme: { sur: "Pluie · 4°", titre: "Pour *ta journée*", alt: "Une tenue composée par Capsela pour la pluie à 4° : manteau camel, chemise bleu ciel, pantalon beige, bottines, écharpe" },
      },
    },
    capsule: {
      sur: "Les bonnes pièces, pour toi",
      titre: "La *capsule.*",
      texte: {
        femme: "Capsela sélectionne des pièces selon ton style, la saison, tes couleurs, ta colorimétrie et ta silhouette.",
        homme: "Capsela sélectionne des pièces selon ton style, la saison, tes couleurs, ta colorimétrie et tes coupes préférées.",
      },
      complement: "Ce ne sont pas tes vêtements : c'est une sélection pour enrichir ton dressing et composer des tenues qui te ressemblent, même avant d'avoir photographié la moindre pièce.",
      shopping: "Une pièce te plaît ? Retrouve-la chez notre partenaire lorsqu'un lien est disponible.",
      cta: "Découvrir les pièces",
      voirPiece: "Voir la pièce",
      lienPartenaire: "Lien partenaire",
      ecran: { femme: "ecran-femme-3-capsule.webp", homme: "ecran-homme-3-capsule.webp" },
      ecranAlt: "L'écran Ma capsule de Capsela",
      pieces: pieces("fr"),
    },
    chapitres: [
      {
        id: "dressing",
        sur: "Tes pièces",
        titre: "Mon *dressing.*",
        texte: "Prends une pièce en photo : Capsela en retire le fond, lit son type et sa couleur, et la range avec les autres.",
        points: ["Une photo par pièce, détourée automatiquement", "Recherche et filtres par catégorie", "Le journal garde les tenues que tu as portées"],
        genres: { femme: { photo: "elle-dressing.webp", photoAlt: "Une femme photographie une veste camel posée sur son lit", ecran: "ecran-femme-2-dressing.webp" }, homme: { photo: "lui-dressing.webp", photoAlt: "Un homme photographie un pull noir posé sur son lit", ecran: "ecran-homme-2-dressing.webp" } },
        ecranAlt: "L'écran Mon dressing de Capsela",
      },
      {
        id: "tenue",
        sur: "Chaque matin",
        titre: "Ma tenue *du jour.*",
        texte: "Une tenue composée avec tes pièces, et celles de ta capsule là où il en manque, pour la journée qui t'attend.",
        points: ["La météo de ta ville : chaussures fermées sous la pluie, manteau quand il fait froid", "Ton style, tes couleurs et ta colorimétrie", "Ton occasion du jour, et pas la même tenue que les jours précédents", "« Autre tenue » : une autre idée, toujours compatible"],
        genres: { femme: { photo: "elle-rue-pluie.webp", photoAlt: "Une femme en manteau camel marche sous la pluie dans une rue de Paris", ecran: "ecran-femme-1-tenue.webp" }, homme: { photo: "lui-rue.webp", photoAlt: "Un homme en manteau camel marche sous la pluie dans une rue de Paris", ecran: "ecran-homme-1-tenue.webp" } },
        ecranAlt: "L'écran de la tenue du jour de Capsela",
      },
      {
        id: "agenda",
        sur: "Tes planifications",
        titre: "Mon *agenda.*",
        texte: "Un entretien jeudi, une soirée samedi : ta tenue est prête à l'avance.",
        points: ["Choisis le jour, le moment et l'occasion", "La tenue suit la prévision météo du jour choisi", "Une notification si la météo change", "Tes tenues et tes valises dans Mes planifications"],
        genres: { femme: { photo: "elle-soiree.webp", photoAlt: "Une femme en robe noire arrive à un dîner d'anniversaire, dans la tenue planifiée" }, homme: { photo: "lui-soiree.webp", photoAlt: "Un homme en chemise ivoire arrive à un dîner d'anniversaire, dans la tenue planifiée" } },
      },
      {
        id: "valise",
        sur: "En voyage",
        titre: "Ma *valise.*",
        texte: "Indique ta destination et tes dates : Capsela choisit les pièces à emporter et compose les tenues du séjour.",
        points: ["Les tenues suivent la météo de chaque destination", "L'esprit du séjour : conseils et idées d'activités", "Des pièces de ton dressing, rien de plus"],
        genres: { femme: { photo: "elle-valise.webp", photoAlt: "Une femme fait sa valise avec des vêtements pliés", ecran: "ecran-femme-6-esprit.webp" }, homme: { photo: "lui-valise.webp", photoAlt: "Un homme fait sa valise avec des vêtements pliés", ecran: "ecran-homme-6-esprit.webp" } },
        ecranAlt: "L'onglet L'esprit du séjour de la valise Capsela",
      },
    ],
    ctaFonctions: "Télécharger Capsela",
    occasions: { sur: "Pour chaque occasion", titre: "Quelle est *l'occasion ?*", liste: OCCASIONS_FR, aria: "Les occasions, à faire défiler" },
    style: {
      sur: "Rien que pour toi",
      titre: "Mon *style.*",
      texte: "Choisis les styles qui te ressemblent : Capsela s'en sert pour ta capsule et pour chacune de tes tenues.",
      photo: "editorial-capsule.webp",
      photoAlt: "Des pièces posées à plat, dans des tons chauds",
      genres: { femme: { ecran: "ecran-femme-5-style.webp" }, homme: { ecran: "ecran-homme-5-style.webp" } },
      ecranAlt: "L'écran Quel style te ressemble de Capsela",
      galerie: {
        aria: "Les styles, à faire défiler",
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
    perso: {
      sur: "Ma personnalisation",
      titre: { femme: "Tes couleurs, ta colorimétrie,\n*ta silhouette.*", homme: "Tes couleurs, ta colorimétrie,\n*tes coupes.*" },
      texte: {
        femme: "Choisis tes couleurs et indique ta silhouette : Capsela en tient compte pour sélectionner les pièces de ta capsule et composer tes tenues.",
        homme: "Choisis tes couleurs et tes coupes : Capsela en tient compte pour sélectionner les pièces de ta capsule et composer tes tenues.",
      },
      couleurs: { titre: "Tes couleurs préférées", texte: "Choisis les teintes que tu aimes porter : Capsela les privilégie dans ta capsule et dans tes tenues." },
      colorimetrie: { titre: "Ta colorimétrie", texte: "Quelques questions sur tes yeux, tes cheveux, le blanc et le métal que tu préfères, jamais de photo : Capsela en déduit ta saison, place ses couleurs près du visage et accorde tes bijoux au bon métal.", saisons: ["Printemps", "Été", "Automne", "Hiver"] },
      silhouette: {
        femme: { titre: "Ta silhouette", texte: "Indique ta silhouette, ou découvre-la avec le quiz : Capsela privilégie les coupes qui la mettent en valeur." },
        homme: { titre: "Tes coupes", texte: "Ajustées, droites ou amples : Capsela fait passer en premier les coupes que tu préfères.", coupes: ["Ajustées", "Droites", "Amples"] },
      },
    },
    film: { sur: "Capsela en images", titre: "Une journée,\n*une tenue.*", aria: "Film de présentation de Capsela, sans son" },
    premium: {
      sur: "Pour aller plus loin",
      titre: "Capsela *Premium.*",
      texte: "Capsela est gratuite, sans limite de temps. Premium lève les limites de la version gratuite.",
      gratuit: { titre: "Gratuit", points: ["Jusqu'à 50 pièces dans ton dressing", "2 tenues générées par jour", "2 valises gardées à la fois", "Ta capsule, ton agenda, l'esprit du séjour"] },
      premium: { titre: "Premium", points: ["Dressing illimité", "Tenues sans limite", "Valises sans limite", "L'œil de Capsela : un avis sur la photo de ta tenue"] },
      formules: [
        { nom: "Mensuel", prix: "4,99 €", periode: "par mois", note: "Sans engagement" },
        { nom: "Annuel", prix: "54,99 €", periode: "par an", note: "Soit 4,58 € par mois" },
      ],
      paiement: "Abonnement par Google Play, géré depuis ton compte Google Play.",
    },
    faq: {
      titre: "Tes *questions.*",
      questions: [
        { q: "Comment fonctionne Capsela ?", r: "Tu choisis tes styles et tes couleurs, tu ajoutes tes pièces si tu le souhaites. Chaque jour, Capsela compose une tenue selon la météo et ton occasion. Tu peux aussi planifier tes tenues à l'avance et préparer ta valise." },
        { q: "Dois-je photographier tout mon dressing ?", r: "Non. Tu peux commencer avec une capsule personnalisée, sélectionnée selon ton style, tes couleurs et, pour les femmes, ta silhouette. Tu peux ensuite ajouter tes propres pièces pour rendre les tenues encore plus personnelles." },
        { q: "Comment fonctionne la capsule ?", r: "Capsela sélectionne dans son catalogue des pièces adaptées à ton style, à la saison, à tes couleurs et à ta colorimétrie, ainsi qu'à ta silhouette ou à tes coupes préférées. Là où ton dressing n'a pas encore de pièce, tes tenues s'appuient sur elles. Quand un lien partenaire existe, tu peux retrouver la pièce chez la marque." },
        { q: "Comment les tenues sont-elles personnalisées ?", r: "Chaque tenue tient compte de la météo de ta ville, de ton occasion, de tes styles, de tes couleurs préférées, de ta colorimétrie (les couleurs de ta saison près du visage) et de ta silhouette ou de tes coupes. Capsela varie aussi ses propositions d'un jour à l'autre." },
        { q: "L'application est-elle gratuite ?", r: "Oui, sans limite de temps. La version gratuite garde jusqu'à 50 pièces et 2 valises, et génère 2 tenues par jour." },
        { q: "Comment fonctionne Capsela Premium ?", r: "Premium lève ces limites : dressing, tenues et valises sans limite, et donne accès à L'œil de Capsela, un avis sur la photo de ta tenue. 4,99 € par mois sans engagement, ou 54,99 € par an, par Google Play." },
        { q: "L'application est-elle disponible sur iPhone ?", r: "Pas encore : la version iPhone arrive bientôt sur l'App Store. Capsela est disponible sur Android, via Google Play." },
        { q: "Comment sont utilisées mes données ?", r: "Tes photos et tes réponses servent à faire fonctionner ton dressing, ta capsule et tes tenues. La colorimétrie ne demande jamais de photo de toi. Le détail est dans la politique de confidentialité." },
        { q: "Puis-je supprimer mon compte ?", r: "Oui, à tout moment, depuis les réglages de ton compte dans l'app, ou par e-mail. Tes données sont alors supprimées." },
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
    titrePage: "Capsela — Digital wardrobe, capsule and outfit of the day",
    description:
      "Capsela picks the pieces that suit you, organises your wardrobe and builds your outfit around the weather and your plans. Free on Android.",
    nav: { capsule: "Capsule", dressing: "Wardrobe", tenue: "Today's outfit", agenda: "Plans", valise: "Suitcase", premium: "Premium", telecharger: "Download", menu: "Menu" },
    autreLangue: { libelle: "FR", lien: "/", aria: "Version française" },
    genre: { femme: "Women", homme: "Men", aria: "Show the site for women or for men" },
    defiler: "Swipe",
    hero: {
      sur: "Your digital wardrobe",
      titre: "The right outfit,\n*at the right moment.*",
      texte: "Capsela picks the pieces that suit you, organises your wardrobe and builds your outfit around the weather and your plans.",
      googlePlay: "Get it on Google Play",
      decouvrir: "Discover the capsule",
      iphone: "iPhone version coming soon",
      cartes: {
        femme: { sur: "Saturday night", titre: "For *your evening*", alt: "An outfit planned by Capsela for Saturday night: black blazer dress, tights, plum heeled ankle boots, small burgundy bag, camel coat" },
        homme: { sur: "Rain · 4°", titre: "For *your day*", alt: "An outfit composed by Capsela for rain at 4°: camel coat, sky-blue shirt, beige trousers, ankle boots, scarf" },
      },
    },
    capsule: {
      sur: "Pieces chosen for you",
      titre: "Your *capsule.*",
      texte: {
        femme: "Capsela curates a selection based on your style, the season, your colours, your colour season and your body shape.",
        homme: "Capsela curates a selection based on your style, the season, your colours, your colour season and your preferred fits.",
      },
      complement: "These aren't your clothes: it's a selection to complement your wardrobe and inspire new outfits, even before you've photographed a single piece.",
      shopping: "Found a piece you love? Discover where to shop it when a partner link is available.",
      cta: "Discover the pieces",
      voirPiece: "View the piece",
      lienPartenaire: "Partner link",
      ecran: { femme: "ecran-femme-3-capsule.webp", homme: "ecran-homme-3-capsule.webp" },
      ecranAlt: "Capsela's My capsule screen",
      pieces: pieces("en"),
    },
    chapitres: [
      {
        id: "dressing",
        sur: "Your pieces",
        titre: "My *wardrobe.*",
        texte: "Snap a piece: Capsela removes the background, reads its type and colour, and files it with the rest.",
        points: ["One photo per piece, background removed automatically", "Search and filter by category", "Your journal keeps the outfits you wore"],
        genres: { femme: { photo: "elle-dressing.webp", photoAlt: "A woman photographs a camel jacket laid on her bed", ecran: "ecran-femme-2-dressing.webp" }, homme: { photo: "lui-dressing.webp", photoAlt: "A man photographs a black sweater laid on his bed", ecran: "ecran-homme-2-dressing.webp" } },
        ecranAlt: "Capsela's My wardrobe screen",
      },
      {
        id: "tenue",
        sur: "Every morning",
        titre: "Today's *outfit.*",
        texte: "An outfit made from your pieces, and from your capsule where something's missing, for the day ahead.",
        points: ["Your city's weather: closed shoes in the rain, a coat when it's cold", "Your style, your colours and your colour season", "Your occasion, and never the same outfit as the days before", "“Another outfit”: a fresh idea, always compatible"],
        genres: { femme: { photo: "elle-rue-pluie.webp", photoAlt: "A woman in a camel coat walks through the rain on a Paris street", ecran: "ecran-femme-1-tenue.webp" }, homme: { photo: "lui-rue.webp", photoAlt: "A man in a camel coat walks through the rain on a Paris street", ecran: "ecran-homme-1-tenue.webp" } },
        ecranAlt: "Capsela's outfit of the day screen",
      },
      {
        id: "agenda",
        sur: "Your plans",
        titre: "My *plans.*",
        texte: "An interview on Thursday, a party on Saturday: your outfit is ready ahead of time.",
        points: ["Pick the day, the time and the occasion", "The outfit follows the forecast for that day", "A notification if the weather changes", "Your outfits and suitcases in My plans"],
        genres: { femme: { photo: "elle-soiree.webp", photoAlt: "A woman in a black dress arrives at a birthday dinner, in her planned outfit" }, homme: { photo: "lui-soiree.webp", photoAlt: "A man in an ivory shirt arrives at a birthday dinner, in his planned outfit" } },
      },
      {
        id: "valise",
        sur: "On the road",
        titre: "My *suitcase.*",
        texte: "Enter your destination and dates: Capsela picks what to pack and builds the outfits for your stay.",
        points: ["Outfits that follow each destination's weather", "The spirit of the trip: tips and activity ideas", "Pieces from your wardrobe, nothing more"],
        genres: { femme: { photo: "elle-valise.webp", photoAlt: "A woman packs a suitcase with folded clothes", ecran: "ecran-femme-6-esprit.webp" }, homme: { photo: "lui-valise.webp", photoAlt: "A man packs a suitcase with folded clothes", ecran: "ecran-homme-6-esprit.webp" } },
        ecranAlt: "The spirit of the trip tab of Capsela's suitcase",
      },
    ],
    ctaFonctions: "Download Capsela",
    occasions: { sur: "For every occasion", titre: "What's *the occasion?*", liste: OCCASIONS_EN, aria: "Occasions, swipe to see more" },
    style: {
      sur: "Just for you",
      titre: "My *style.*",
      texte: "Choose the styles that feel like you: Capsela uses them for your capsule and for every outfit.",
      photo: "editorial-capsule.webp",
      photoAlt: "Pieces laid flat, in warm tones",
      genres: { femme: { ecran: "ecran-femme-5-style.webp" }, homme: { ecran: "ecran-homme-5-style.webp" } },
      ecranAlt: "Capsela's style selection screen",
      galerie: {
        aria: "Styles, swipe to see more",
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
    perso: {
      sur: "Made for you",
      titre: { femme: "Your colours, your colour season,\n*your silhouette.*", homme: "Your colours, your colour season,\n*your fit preferences.*" },
      texte: {
        femme: "Pick your colours and share your silhouette: Capsela uses them to curate your capsule and build your outfits.",
        homme: "Pick your colours and your fits: Capsela uses them to curate your capsule and build your outfits.",
      },
      couleurs: { titre: "Your favourite colours", texte: "Pick the shades you love to wear: Capsela favours them in your capsule and your outfits." },
      colorimetrie: { titre: "Your colour season", texte: "A few questions about your eyes, your hair, the white and the metal you prefer, never a photo: Capsela works out your season, keeps its colours near your face and matches your jewellery to the right metal.", saisons: ["Spring", "Summer", "Autumn", "Winter"] },
      silhouette: {
        femme: { titre: "Your silhouette", texte: "Share your silhouette, or find it with the quiz: Capsela favours the cuts that flatter it." },
        homme: { titre: "Your fits", texte: "Slim, straight or relaxed: Capsela puts the fits you prefer first.", coupes: ["Slim", "Straight", "Relaxed"] },
      },
    },
    film: { sur: "Capsela in pictures", titre: "One day,\n*one outfit.*", aria: "Capsela presentation film, no sound (French captions)" },
    premium: {
      sur: "To go further",
      titre: "Capsela *Premium.*",
      texte: "Capsela is free, with no time limit. Premium lifts the limits of the free version.",
      gratuit: { titre: "Free", points: ["Up to 50 pieces in your wardrobe", "2 generated outfits a day", "2 suitcases kept at a time", "Your capsule, your plans, the spirit of the trip"] },
      premium: { titre: "Premium", points: ["Unlimited wardrobe", "Unlimited outfits", "Unlimited suitcases", "L'œil de Capsela: feedback on a photo of your outfit"] },
      formules: [
        { nom: "Monthly", prix: "€4.99", periode: "per month", note: "No commitment" },
        { nom: "Yearly", prix: "€54.99", periode: "per year", note: "That's €4.58 a month" },
      ],
      paiement: "Subscription through Google Play, managed from your Google Play account.",
    },
    faq: {
      titre: "Your *questions.*",
      questions: [
        { q: "How does Capsela work?", r: "Pick your styles and colours, and add your own pieces if you like. Every day, Capsela builds an outfit around the weather and your occasion. You can also plan outfits ahead and pack your suitcase." },
        { q: "Do I have to photograph my whole wardrobe?", r: "No. You can start with a personalised capsule based on your style, colours and, for women, body shape. Add pieces from your own wardrobe whenever you like to make your outfit suggestions more personal." },
        { q: "How does the capsule work?", r: "Capsela picks pieces from its catalogue to suit your style, the season, your colours and colour season, and your silhouette or preferred fits. Wherever your wardrobe has no piece yet, your outfits draw on them. When a partner link exists, you can find the piece at the brand." },
        { q: "How are outfits personalised?", r: "Every outfit takes into account your city's weather, your occasion, your styles, your favourite colours, your colour season (its shades near your face) and your silhouette or fits. Capsela also varies its suggestions from one day to the next." },
        { q: "Is the app free?", r: "Yes, with no time limit. The free version keeps up to 50 pieces and 2 suitcases, and generates 2 outfits a day." },
        { q: "How does Capsela Premium work?", r: "Premium lifts those limits: unlimited wardrobe, outfits and suitcases, plus L'œil de Capsela, feedback on a photo of your outfit. €4.99 a month with no commitment, or €54.99 a year, through Google Play." },
        { q: "Is the app available on iPhone?", r: "Not yet: the iPhone version is coming soon to the App Store. Capsela is available on Android, through Google Play." },
        { q: "How is my data used?", r: "Your photos and answers are used to run your wardrobe, your capsule and your outfits. Your colour season never requires a photo of you. The details are in the privacy policy (in French)." },
        { q: "Can I delete my account?", r: "Yes, at any time, from your account settings in the app, or by email. Your data is then deleted." },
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
