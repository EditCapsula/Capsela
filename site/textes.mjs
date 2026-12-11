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
 *   · Premium : les limites de premium.ts (30 pièces, 2 tenues générées par jour, 2 valises) et les prix de PremiumScreen.tsx.
 *     « L'œil de Capsela » est Premium (AVIS_DE_STYLISTE, autorisations.ts, 07/12/2026), comme le dit l'écran Premium de l'app.
 *   · La mise à plat n'est pas citée : masquée tant que le plan Photoroom Plus n'est pas pris (miseAPlat.ts).
 * Pas d'avis, pas de statistiques. Une capture d'écran montre ce que dit son texte, sinon le chapitre montre sa seule photo.
 *
 * LE LANCEMENT (09/12/2026, briefs « Optimiser le site vitrine » et « Retravailler les visuels ») : l'accueil part de la tenue du jour
 * (« Qu'est-ce que tu portes aujourd'hui ? ») et suit quatre questions — que porter aujourd'hui, faut-il tout photographier, les
 * suggestions vont-elles me ressembler, et pour une occasion à venir ; une page « Pour les marques » (vouvoiement) explique où
 * apparaît une pièce partenaire. Faits vérifiés pour ces textes :
 *   · jusqu'à TROIS styles (MAX_STYLES, profile.ts, 11/11/2026) : « Neuf styles, jusqu'à trois pour toi » ;
 *   · la fenêtre « Suggestion Capsela » de l'app (RemplacementPiece.tsx, 09/12/2026) : photo, marque, nom, « Découvrir la pièce » vers la
 *     boutique, mention « Lien partenaire » ;
 *   · le moteur est neutre : une pièce qui a un lien n'est pas proposée plus souvent (MentionPartenaire.tsx) ;
 *   · le stock relu chaque matin dans le flux produit (stock-affiliation.yml) ; les liens passent par Awin, la commission est sans surcoût
 *     (CGU, « Liens partenaires ») ;
 *   · les tenues montrées en exemple sont des EXEMPLES, dits comme tels ; aucune marque n'est nommée tant qu'un partenariat n'est pas
 *     confirmé par la propriétaire.
 *
 * `*texte*` : italique terracotta ; `\n` : retour à la ligne.
 */

export const LIEN_GOOGLE_PLAY = "https://play.google.com/store/apps/details?id=app.capsela";
export const EMAIL_CONTACT = "capsela.app@gmail.com";

/*
 * LES PIÈCES DE LA CAPSULE MONTRÉES SUR LE SITE (09/12/2026, demande de la propriétaire) : celles de l'écran Capsule de l'app, et
 * aucune pièce déjà montrée ailleurs sur le site (planches du hero, veste camel, pièce partenaire). Détourées depuis les originaux du
 * catalogue (vestiaire_universel, id en commentaire), sans retouche, sauf la jupe et le jean, photos fournies par la propriétaire ; collier et écharpe sont la même image pour les deux genres.
 * `lien` reste vide : un lien d'affiliation posé sur le site suppose que le site soit déclaré comme espace de diffusion chez Awin, et
 * la page, statique, ne saurait pas qu'une pièce est épuisée. À remplir seulement après accord de la propriétaire : le bouton « Voir la
 * pièce » et la mention « Lien partenaire » n'apparaissent que pour une pièce dont `lien` est rempli.
 */
const PIECES_CAPSULE = {
  femme: [
    { fichier: "cap-f-pull.webp", fr: "Pull col V", en: "V-neck sweater", lien: null }, // 454
    { fichier: "cap-f-jupe.webp", fr: "Jupe midi satinée", en: "Satin midi skirt", lien: null }, // photo fournie par la propriétaire le 09/12/2026, détourée
    { fichier: "cap-f-tshirt.webp", fr: "T-shirt blanc", en: "White T-shirt", lien: null }, // 448
    { fichier: "cap-f-baskets.webp", fr: "Baskets blanches", en: "White sneakers", lien: null }, // 478
    { fichier: "cap-collier.webp", fr: "Collier chaîne fine", en: "Fine chain necklace", lien: null }, // 686
    { fichier: "cap-echarpe.webp", fr: "Écharpe", en: "Scarf", lien: null }, // 1207
  ],
  homme: [
    { fichier: "cap-h-manteau.webp", fr: "Manteau droit en laine", en: "Straight wool coat", lien: null }, // 512
    { fichier: "cap-h-pull.webp", fr: "Pull col V", en: "V-neck sweater", lien: null }, // 503
    { fichier: "cap-h-jean.webp", fr: "Jean droit clair", en: "Light straight jeans", lien: null }, // photo fournie par la propriétaire le 09/12/2026, détourée
    { fichier: "cap-h-sac.webp", fr: "Sac bandoulière", en: "Crossbody bag", lien: null }, // 756
    { fichier: "cap-collier.webp", fr: "Chaîne fine", en: "Fine chain", lien: null }, // 489
    { fichier: "cap-echarpe.webp", fr: "Écharpe fine", en: "Light scarf", lien: null }, // 833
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
    titrePage: "Capsela | Ta tenue du jour, composée avec ton dressing",
    description:
      "Capsela est une application de mode qui compose chaque jour des idées de tenues à partir de ton dressing, en fonction de la météo, de ta morphologie et de ton style. Commence dans ton navigateur, ou télécharge l'application sur Google Play.",
    nav: { tenue: "Tenue du jour", dressing: "Le dressing", style: "Mon style", agenda: "Agenda", premium: "Premium", marques: "Pour les marques", telecharger: "Télécharger", commencer: "Commencer", googlePlay: "Google Play", proposer: "Proposer ma marque", menu: "Menu", connexion: "Se connecter", connexionAria: "Se connecter à Capsela depuis le navigateur, si tu as déjà un compte" },
    autreLangue: { libelle: "EN", lien: "/en/", aria: "English version" },
    genre: { femme: "Femme", homme: "Homme", aria: "Voir les exemples pour une femme ou pour un homme" },
    defiler: "Fais défiler",
    hero: {
      sur: "Ton dressing digital",
      // Le curseur du hero (10/12/2026, brief « Slider interactif Tenue portée / Détails des pièces »), à la place de la bascule
      // « Voir les pièces » / « Voir le look porté ».
      comparateur: { porte: "Tenue portée", pieces: "Détails des pièces", aria: "Glisser pour passer de la tenue portée au détail de ses pièces" },
      scenes: {
        // 09/12/2026 : deux vraies photos Pexels (site/README.md) ; « Voir les pièces » montre les pièces du catalogue qui leur correspondent.
        femme: { sur: "Mi-saison · 16 °C", titre: "Un samedi après-midi", photo: "elle-vichy.webp", cadrage: "center 100%", cadrageMobile: "50% 100%", alt: "Une tenue portée : blazer croisé vichy vert, débardeur blanc, jean large bleu clair, sandales bleu clair à petit talon et petit sac beige" },
        homme: { sur: "Mi-saison · 14 °C", titre: "Un déjeuner en ville", photo: "lui-mur.webp", cadrageMobile: "72% 78%", alt: "Une tenue portée : blazer ample anthracite, chemise rayée, pantalon barrel marron, mocassins noirs et grande pochette en cuir bordeaux" },
      },
      titre: "Qu'est-ce que tu portes\n*aujourd'hui ?*",
      texte: "Chaque matin, Capsela compose une tenue à partir de ton dressing, ton style, selon la météo et ce que tu as prévu.",
      googlePlay: "Télécharger sur Google Play",
      // LES DESTINATIONS PAR PLATEFORME (11/12/2026, brief « site vitrine », 1) : l'app web (app.capsela.app, « Commencer » pour une
      // nouvelle personne) en premier sur iPhone et iPad, Google Play en premier sur Android, les deux sur ordinateur (construire.mjs, appels).
      // 11/12/2026, demandé : « Remplace “Commencer dans mon navigateur” par “commencer” ».
      web: "Commencer",
      webLien: "Ou commencer dans ton navigateur",
      voirTenue: "Voir une tenue du jour",
      iphone: "Version iPhone bientôt disponible",
      plateformes: [
        { nom: "Android", statut: "Disponible sur Google Play" },
        { nom: "iPhone", statut: "Bientôt sur l'App Store" },
      ],
      exemple: "Exemple",
      legende: { dressing: "Les autres pièces : dans ton dressing", suggeree: "Pièce suggérée" },
      cartes: {
        femme: {
          occasion: "Samedi soir · Anniversaire",
          meteo: "6°",
          titre: "Pour *ta soirée*",
          pourquoi: "Le manteau droit : 6° ce soir, Capsela l'ajoute par-dessus la robe.",
          alt: "Les pièces de la tenue, 16 degrés : blazer croisé vichy vert, débardeur blanc, jean large et sac beige, dans le dressing ; les sandales bleu clair, pièce suggérée par Capsela.",
        },
        homme: {
          occasion: "Mardi · Travail",
          meteo: "Pluie · 4°",
          titre: "Pour *ta journée*",
          pourquoi: "Les bottines en cuir : sous la pluie, Capsela choisit des chaussures fermées.",
          alt: "Les pièces de la tenue, 14 degrés : blazer ample anthracite, chemise rayée, pantalon barrel marron et pochette en cuir bordeaux, dans le dressing ; les mocassins noirs, pièce suggérée par Capsela.",
        },
      },
    },
    tenue: {
      id: "tenue",
      sur: "Chaque matin",
      titre: "Que vais-je porter\n*aujourd'hui ?*",
      texte: "Une tenue complète t'attend à l'ouverture de l'app : composée avec tes pièces, complétée par ta capsule là où il en manque.",
      points: [
        "La météo de ta ville : chaussures fermées sous la pluie, manteau quand il fait froid",
        "Ton occasion du jour : travail, soirée, rendez-vous, sport…",
        "« Autre tenue » : une autre idée en un geste, toujours compatible",
        "Pas la même tenue que les jours précédents",
      ],
      genres: { femme: { photo: "elle-rue-pluie.webp", photoAlt: "Une femme en manteau camel marche sous la pluie dans une rue de Paris", ecran: "ecran-femme-1-tenue.webp" }, homme: { photo: "lui-rue.webp", photoAlt: "Un homme en manteau camel marche sous la pluie dans une rue de Paris", ecran: "ecran-homme-1-tenue.webp" } },
      ecranAlt: "L'écran de la tenue du jour de Capsela",
    },
    dressing: {
      sur: "Mon dressing",
      titre: "Ton pull préféré.\n*De nouvelles façons de le porter.*",
      // Raccourci le 11/12/2026 (brief « site vitrine », 3) : les deux informations utiles, une photo suffit, le dressing s'enrichit au fil du temps.
      texte: "Une photo suffit pour commencer : Capsela détoure ta pièce et l'associe à tes autres vêtements. Ajoute le reste de ton dressing à ton rythme.",
      // LA MÊME PIÈCE EN TROIS TEMPS, POUR CHAQUE GENRE (11/12/2026) : le pull corail pour une femme ; pour un homme, la chemise à carreaux
      // de la photo Pexels 7621039 (pièce 1470), détourée dans p-chemise-carreaux, puis associée par le moteur de l'app (planche « vesteHomme »).
      etapesAria: { femme: "Un pull corail, de la photo à la tenue", homme: "Une chemise à carreaux, de la photo à la tenue" },
      etapes: {
        femme: [
          { titre: "Tu le photographies", texte: "Une photo suffit.", alt: "Une femme tient devant elle un pull ajouré corail, un téléphone posé sur un trépied à côté" },
          { titre: "Capsela le détoure", texte: "Le fond disparaît, le pull rejoint ton dressing.", alt: "Le même pull corail, détouré, tel qu'il apparaît dans le dressing" },
          { titre: "Tu le retrouves dans ta tenue", texte: "Avec un pantalon à pinces, des bottines et un cabas.", alt: "Le pull corail dans une tenue : pantalon beige à pinces, bottines et cabas cognac" },
        ],
        homme: [
          { titre: "Tu la photographies", texte: "Une photo suffit.", alt: "Un homme photographie avec son téléphone une chemise à carreaux bleue suspendue à un cintre" },
          { titre: "Capsela la détoure", texte: "Le fond disparaît, la chemise rejoint ton dressing.", alt: "La même chemise à carreaux bleue, détourée, telle qu'elle apparaît dans le dressing" },
          { titre: "Tu la retrouves dans ta tenue", texte: "Avec un pantalon à pinces, des chelsea boots et un manteau camel.", alt: "La chemise à carreaux bleue dans une tenue : pantalon beige à pinces, chelsea boots marron et manteau long camel" },
        ],
      },
      nomVeste: { femme: "Pull ajouré corail", homme: "Chemise à carreaux bleue" },
      dansDressing: "Dans ton dressing",
    },
    capsule: {
      sur: "En attendant tes pièces",
      titre: "Ta *capsule.*",
      texte: {
        femme: "Capsela sélectionne des pièces selon ton style, la saison, tes couleurs, ta colorimétrie et ta silhouette.",
        homme: "Capsela sélectionne des pièces selon ton style, la saison, tes couleurs, ta colorimétrie et tes coupes préférées.",
      },
      complement: "Ce ne sont pas tes vêtements : c'est une sélection pour composer des tenues dès le premier jour, et découvrir ce qui pourrait compléter ton dressing.",
      cta: "Télécharger sur Google Play",
      voirPiece: "Voir la pièce",
      lienPartenaire: "Lien affilié",
      ecran: { femme: "ecran-femme-3-capsule.webp", homme: "ecran-homme-3-capsule.webp" },
      ecranAlt: "L'écran Ma capsule de Capsela",
      pieces: pieces("fr"),
    },
    partenaire: {
      sur: "Pièces partenaires",
      titre: "Une pièce\n*qui complète ta tenue.*",
      texte: "Quand il manque une pièce à ton dressing, Capsela peut proposer celle d'une marque partenaire. Elle est signalée comme telle, et l'achat se fait sur le site de la marque.",
      dressing: "Dans ton dressing",
      partenaire: "Pièce partenaire",
      mention: "Lien affilié",
      explication: "Si tu achètes après avoir suivi un lien partenaire, Capsela peut percevoir une commission de la marque, sans surcoût pour toi. Une pièce partenaire n'est jamais proposée plus souvent qu'une autre.",
      alt: "Exemple : un pull noir et un pantalon beige du dressing, complétés par des bottines cognac, pièce partenaire",
      lienMarques: "Vous êtes une marque ? Le partenariat",
    },
    style: {
      id: "style",
      sur: "Ton style",
      titre: "Est-ce que les suggestions\n*vont me ressembler ?*",
      texte: "Avant ta première tenue, tu choisis jusqu'à trois styles, tes couleurs préférées et ta colorimétrie. Capsela s'en sert, saison après saison, pour ta capsule et pour chacune de tes tenues.",
      galerie: {
        aria: "Les styles, à faire défiler",
        carte: "Les styles de Capsela",
        noms: "Aller directement à un style",
        precedent: "Style précédent",
        suivant: "Style suivant",
        sur: "sur",
        compo: "Les pièces du style %s, à plat",
        femme: {
          titre: "Neuf styles,\n*jusqu'à trois pour toi.*",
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
          titre: "Sept styles,\n*jusqu'à trois pour toi.*",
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
    exemple: {
      sur: "Un exemple",
      profil: "Minimaliste · camel, noir et beige · automne",
      texte: "Pour ce profil, la capsule d'automne privilégie un manteau droit camel, un col roulé fin noir et un pantalon à pinces beige.",
      pieces: ["cf-manteau.webp", "cf-pull.webp", "cf-pantalon.webp"],
      alt: "Un manteau droit camel, un col roulé noir et un pantalon à pinces beige",
    },
    perso: {
      sur: "Ma personnalisation",
      titre: { femme: "Tes couleurs, ta colorimétrie,\n*ta silhouette.*", homme: "Tes couleurs, ta colorimétrie,\n*tes coupes.*" },
      texte: {
        femme: "Choisis tes couleurs et indique ta silhouette : Capsela en tient compte pour sélectionner les pièces de ta capsule et composer tes tenues.",
        homme: "Choisis tes couleurs et tes coupes : Capsela en tient compte pour sélectionner les pièces de ta capsule et composer tes tenues.",
      },
      couleurs: { titre: "Tes couleurs préférées", texte: "Choisis les teintes que tu aimes porter : Capsela les privilégie dans ta capsule et dans tes tenues." },
      colorimetrie: { titre: "Ta colorimétrie", texte: "Les couleurs qui s'accordent naturellement avec ton teint, tes yeux et tes cheveux, rangées en quatre saisons. Quelques questions suffisent, jamais de photo : Capsela place ces couleurs près du visage et accorde tes bijoux au bon métal.", saisons: ["Printemps", "Été", "Automne", "Hiver"] },
      silhouette: {
        femme: { titre: "Ta silhouette", texte: "Indique ta silhouette, ou découvre-la avec le quiz : Capsela privilégie les coupes qui la mettent en valeur." },
        homme: { titre: "Tes coupes", texte: "Ajustées, droites ou amples : Capsela fait passer en premier les coupes que tu préfères.", coupes: ["Ajustées", "Droites", "Amples"] },
      },
    },
    avance: {
      id: "agenda",
      sur: "À l'avance",
      titre: "Et pour une occasion\n*à venir ?*",
      texte: "Planifie la tenue d'un jour précis, ou laisse Capsela préparer ta valise.",
      situations: [
        {
          id: "planifier",
          sur: "Mon agenda",
          titre: "Une soirée *samedi*",
          texte: "Choisis le jour, le moment et l'occasion : ta tenue est prête à l'avance et suit la prévision météo du jour choisi.",
          points: ["Une notification si la météo change", "Tes tenues planifiées dans Mes planifications"],
          genres: { femme: { photo: "elle-soiree-pexels.webp", alt: "Une femme en robe longue satinée ivoire, un blazer noir sur les épaules, dans une rue de Paris" }, homme: { photo: "lui-soiree-pexels.webp", alt: "Un homme en manteau sombre et chemise bleu ciel, en chemin pour la soirée devant une façade illuminée" } },
        },
        {
          id: "valise",
          sur: "Ma valise",
          titre: "Un *week-end* à emporter",
          texte: "Indique ta destination et tes dates : Capsela choisit les pièces de ton dressing à emporter et compose les tenues du séjour.",
          points: ["La météo de chaque destination", "L'esprit du séjour : conseils et idées d'activités"],
          genres: { femme: { photo: "elle-valise-pexels.webp", alt: "Une valise ouverte, remplie de vêtements roulés et pliés, avec deux sacs en crochet" }, homme: { photo: "lui-valise-pexels.webp", alt: "Un homme range ses vêtements roulés dans sa valise" } },
        },
      ],
    },
    occasions: { sur: "Pour chaque occasion", titre: "Quelle est *l'occasion ?*", liste: OCCASIONS_FR, aria: "Les occasions, à faire défiler" },
    film: { sur: "Capsela en images", titre: "Une journée,\n*une tenue.*", aria: "Film de présentation de Capsela, sans son" },
    premium: {
      sur: "Gratuit ou Premium",
      titre: "Capsela *Premium.*",
      texte: "Capsela est gratuite, sans limite de temps. Premium lève les limites de la version gratuite.",
      gratuit: { titre: "Gratuit", points: ["Jusqu'à 30 pièces dans ton dressing", "2 tenues générées par jour", "2 valises gardées à la fois", "Ta capsule, ton agenda, l'esprit du séjour"] },
      premium: { titre: "Premium", points: ["Dressing illimité", "Tenues sans limite", "Valises sans limite", "L'œil de Capsela : un avis sur la photo de ta tenue"] },
      formules: [
        { nom: "Mensuel", prix: "4,99 €", periode: "par mois", note: "Sans engagement" },
        { nom: "Annuel", prix: "54,99 €", periode: "par an", note: "Soit 4,58 € par mois" },
      ],
      paiement: "Abonnement par Google Play, géré depuis ton compte Google Play.",
      // L'ŒIL DE CAPSELA EN EXEMPLE (11/12/2026) : un avis RENDU PAR L'APP sur la photo Pexels 5900416, analysée par la propriétaire depuis
      // son compte Premium (capture du 11/12/2026, onglet « Atouts »). Textes repris mot pour mot ; profil d'analyse : style Preppy.
      oeil: {
        sur: "L'œil de Capsela · Premium",
        titre: "Un regard *sur ta tenue.*",
        ecranTitre: "L'œil de *Capsela.*",
        ecranAria: "L'écran de L'œil de Capsela, avec l'avis rendu sur la photo d'une tenue, à faire défiler",
        texte: "Photographie ta tenue : Capsela te dit ce qui fonctionne, ce que tu pourrais ajuster et quoi essayer.",
        verdictSur: "Le verdict",
        fonctionne: "Ce qui fonctionne",
        // Un exemple par genre, suivi du choix Femme / Homme du site. Chacun est un avis réellement rendu par l'app, repris mot pour mot.
        exemples: [
          {
            pour: "femme",
            photo: "oeil-exemple-femme.webp",
            photoAlt: "Une femme en béret noir, veste en tweed noire portée sur les épaules, chemise blanche à col brodé, pantalon noir à pinces et escarpins",
            verdict: "Très *réussi*",
            tags: ["Palette harmonieuse", "Allure preppy", "Silhouette structurée"],
            resume: "Ta tenue fonctionne très bien : le duo noir et blanc crée une allure nette et chic, avec une touche preppy très maîtrisée. L'ensemble est structuré et élégant, sans effort visible.",
            atouts: [
              { titre: "Couleurs", texte: "Le contraste noir/blanc donne un rendu net et très lisible." },
              { titre: "Structure", texte: "La veste et le pantalon dessinent une silhouette structurée et chic." },
              { titre: "Style", texte: "Le béret et les escarpins ajoutent une touche preppy raffinée." },
            ],
            mention: "Exemple d'avis rendu par l'app sur cette photo, pour un profil de style Preppy. Photo : Pexels.",
          },
          {
            pour: "homme",
            photo: "oeil-exemple-homme.webp",
            photoAlt: "Un homme en casquette plate, veste et gilet sombres, chemise bleu clair, pantalon gris et chaussures cognac, sur le seuil d'une porte ancienne",
            verdict: "Très *réussi*",
            tags: ["Palette harmonieuse", "Superposition maîtrisée", "Allure raffinée"],
            resume: "Très belle base classique chic : les superpositions sont maîtrisées et la palette sombre fonctionne très bien. Le contraste avec la chemise claire apporte du relief et une vraie présence.",
            atouts: [
              { titre: "Structure", texte: "La superposition veste-gilet-chemise donne une silhouette structurée et élégante." },
              { titre: "Harmonie", texte: "Les tons gris, noir et bleu clair créent une harmonie sobre et raffinée." },
              { titre: "Couleurs", texte: "Les chaussures cognac apportent une touche chaleureuse qui dynamise l'ensemble." },
            ],
            mention: "Exemple d'avis rendu par l'app sur cette photo, pour un profil de style Classique chic. Photo : Pexels.",
          },
        ],
      },
    },
    faq: {
      titre: "Tes *questions.*",
      questions: [
        { q: "Comment fonctionne Capsela ?", r: "Tu choisis jusqu'à trois styles et tes couleurs, tu ajoutes tes pièces si tu le souhaites. Chaque jour, Capsela compose une tenue selon la météo et ton occasion. Tu peux aussi planifier tes tenues à l'avance et préparer ta valise." },
        { q: "Dois-je photographier tout mon dressing ?", r: "Non. Tu peux commencer avec une capsule personnalisée, sélectionnée selon ton style, tes couleurs et, pour les femmes, ta silhouette. Tu peux ensuite ajouter tes propres pièces pour rendre les tenues encore plus personnelles." },
        { q: "Comment fonctionne la capsule ?", r: "Capsela sélectionne dans son catalogue des pièces adaptées à ton style, à la saison, à tes couleurs et à ta colorimétrie, ainsi qu'à ta silhouette ou à tes coupes préférées. Là où ton dressing n'a pas encore de pièce, tes tenues s'appuient sur elles." },
        { q: "Comment les tenues sont-elles personnalisées ?", r: "Chaque tenue tient compte de la météo de ta ville, de ton occasion, de tes styles, de tes couleurs préférées, de ta colorimétrie (les couleurs de ta saison près du visage) et de ta silhouette ou de tes coupes. Capsela varie aussi ses propositions d'un jour à l'autre." },
        { q: "Comment fonctionnent les liens partenaires ?", r: "Certaines pièces suggérées mènent au site d'une marque partenaire, avec la mention « Lien partenaire ». Si tu achètes après l'avoir suivi, Capsela peut percevoir une commission, sans surcoût pour toi ; l'achat se fait chez la marque. Une pièce partenaire n'est jamais proposée plus souvent qu'une autre." },
        { q: "L'application est-elle gratuite ?", r: "Oui, sans limite de temps. La version gratuite garde jusqu'à 30 pièces et 2 valises, et génère 2 tenues par jour." },
        { q: "Comment fonctionne Capsela Premium ?", r: "Premium lève ces limites : dressing, tenues et valises sans limite, et donne accès à L'œil de Capsela, un avis sur la photo de ta tenue. 4,99 € par mois sans engagement, ou 54,99 € par an, par Google Play." },
        { q: "L'application est-elle disponible sur iPhone ?", r: "L'application iPhone arrive bientôt sur l'App Store. En attendant, tu peux commencer dès maintenant dans le navigateur de ton iPhone ou de ton iPad, sur app.capsela.app, avec « Commencer ». Sur Android, Capsela est disponible sur Google Play." },
        { q: "Comment sont utilisées mes données ?", r: "Tes photos et tes réponses servent à faire fonctionner ton dressing, ta capsule et tes tenues. La colorimétrie ne demande jamais de photo de toi. Le détail est dans la politique de confidentialité." },
        { q: "Puis-je supprimer mon compte ?", r: "Oui, à tout moment, depuis les réglages de ton compte dans l'app, ou par e-mail. Tes données sont alors supprimées." },
      ],
    },
    final: { titre: "Ta prochaine tenue\n*t'attend.*" },
    consentement: {
      titre: "Mesure d'audience",
      // Plus court le 11/12/2026 (brief « site vitrine », 2) : le bandeau tient en peu de lignes sur téléphone.
      texte: "Nous aimerions mesurer la fréquentation du site avec Google Analytics. Si tu refuses, le site fonctionne pareil.",
      refuser: "Refuser",
      accepter: "Accepter",
      enSavoirPlus: "En savoir plus",
      gerer: "Gérer les cookies",
    },
    pied: {
      contact: "Nous écrire",
      marques: "Pour les marques",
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
    marques: {
      chemin: "/marques/",
      titrePage: "Capsela pour les marques | Vos pièces dans des tenues complètes",
      description: "Capsela recommande des pièces de mode dans des tenues complètes, selon la météo, l'occasion et le style de chacun. Proposez votre marque pour un partenariat d'affiliation pilote.",
      sur: "Pour les marques",
      titre: "Vos pièces, dans une tenue\n*qui leur donne du sens.*",
      texte: "Chaque jour, Capsela compose des tenues à partir du dressing de chaque personne. Quand une pièce manque, l'app peut proposer celle d'une marque partenaire, à sa place dans une tenue complète.",
      cta: "Proposer ma marque",
      voirExemple: "Voir un exemple",
      exemple: {
        sur: "Exemple de présentation",
        titre: "Où votre pièce\n*apparaît.*",
        dressing: "Dans le dressing",
        partenaire: "Pièce partenaire",
        alt: "Exemple : un pull noir et un pantalon beige du dressing, complétés par des bottines cognac, pièce partenaire",
        fiche: { entete: "Suggestion Capsela", marque: "Votre marque", nom: "Bottines en cuir", bouton: "Découvrir la pièce", mention: "Lien partenaire", alt: "Maquette de la fiche d'une pièce partenaire : photo des bottines, nom de la marque, nom de la pièce, bouton vers la boutique" },
        etapes: [
          { titre: "Dans la tenue", texte: "La pièce complète un pull et un pantalon déjà présents dans le dressing, selon l'occasion et la météo du jour." },
          { titre: "Sur sa fiche", texte: "Sa photo, le nom de votre marque et celui de la pièce, signalés comme pièce partenaire." },
          { titre: "Chez vous", texte: "« Découvrir la pièce » ouvre la fiche produit de votre boutique : l'achat se fait sur votre site, à vos conditions." },
        ],
        note: "Maquette d'illustration, sur le modèle de la fenêtre « Suggestion Capsela » de l'app.",
      },
      fonctionnement: {
        titre: "Comment *ça fonctionne.*",
        items: [
          { titre: "Vos pièces dans le catalogue", texte: "Capsela intègre vos produits à son catalogue : photo détourée, nom, marque, catégorie, couleur et lien vers votre fiche produit." },
          { titre: "Des recommandations neutres", texte: "Une pièce partenaire n'est pas proposée plus souvent qu'une autre : elle apparaît quand elle convient au style, à la saison, à l'occasion et à la météo de la personne." },
          { titre: "Le stock relu chaque matin", texte: "Votre flux produit est relu chaque jour : une pièce épuisée n'affiche plus de lien, et le retrouve dès son retour en stock." },
          // AWIN, LES MODALITÉS RÉELLES DU PILOTE (11/12/2026, brief « site vitrine », 4) : les liens de l'app passent par Awin (CGU, « Liens
          // partenaires »), et le stock est relu dans le flux produit Awin du partenaire (docs/stock-affiliation.md). Plus d'« ou votre programme existant ».
          { titre: "Clics et ventes suivis", texte: "Les liens passent par votre programme sur la plateforme d'affiliation Awin, qui mesure les clics et attribue les ventes." },
          { titre: "Signalé comme partenaire", texte: "Chaque lien porte la mention « Lien partenaire », et la commission est expliquée dans les conditions d'utilisation." },
        ],
        appel: { titre: "Et votre marque ?", texte: "Quelques informations suffisent pour ouvrir la discussion." },
      },
      pilote: {
        titre: "Un partenariat\n*pilote.*",
        texte: "Capsela ouvre ses premiers partenariats de marque. Nous définirons ensemble :",
        points: ["La sélection des pièces présentées", "La commission, dans votre programme d'affiliation sur Awin", "La durée du pilote et le bilan partagé à son terme"],
        aFournir: "Pour démarrer : votre programme d'affiliation sur Awin, et son flux produit (photos, prix, disponibilité), que Capsela relit chaque matin.",
      },
      contact: {
        titre: "Proposer\n*votre marque.*",
        marque: "Nom de la marque",
        site: "Site web",
        email: "E-mail professionnel",
        bouton: "Proposer ma marque",
        objet: "Proposition de marque",
        corps: "Bonjour,\n\nNous souhaitons proposer notre marque à Capsela.\n\nMarque : {marque}\nSite : {site}\nE-mail : {email}\n",
        repli: "Ou écrivez-nous directement :",
        // L'ENVOI DIRECT (11/12/2026, brief « site vitrine », 4) : la fonction demande-marque confirme la réception (site.js).
        envoi: "Envoi en cours…",
        recu: "Votre demande a bien été reçue",
        recuTexte: "Nous revenons vers vous par e-mail.",
        echec: "L'envoi n'a pas abouti. Vos informations sont conservées : réessayez, ou écrivez-nous directement.",
        piege: "Ne pas remplir ce champ",
      },
    },
  },
  en: {
    langue: "en",
    titrePage: "Capsela | Today's outfit, built from your wardrobe",
    description:
      "Capsela is a fashion app that creates daily outfit ideas from your digital wardrobe, tailored to the weather, your body shape and personal style. Start in your browser, or get the app on Google Play.",
    nav: { tenue: "Today's outfit", dressing: "The wardrobe", style: "My style", agenda: "Plans", premium: "Premium", marques: "For brands", telecharger: "Download", commencer: "Get started", googlePlay: "Google Play", proposer: "Propose my brand", menu: "Menu", connexion: "Log in", connexionAria: "Log in to Capsela in your browser, if you already have an account" },
    autreLangue: { libelle: "FR", lien: "/", aria: "Version française" },
    genre: { femme: "Women", homme: "Men", aria: "Show the examples for women or for men" },
    defiler: "Swipe",
    hero: {
      sur: "Your digital wardrobe",
      comparateur: { porte: "Worn outfit", pieces: "Piece details", aria: "Slide to go from the worn outfit to the details of its pieces" },
      scenes: {
        femme: { sur: "Mid-season · 16 °C", titre: "A Saturday afternoon", photo: "elle-vichy.webp", cadrage: "center 100%", cadrageMobile: "50% 100%", alt: "An outfit, worn: green gingham double-breasted blazer, white tank top, light-blue wide jeans, light-blue kitten-heel sandals and a small beige bag" },
        homme: { sur: "Mid-season · 14 °C", titre: "Lunch in town", photo: "lui-mur.webp", cadrageMobile: "72% 78%", alt: "An outfit, worn: relaxed charcoal blazer, striped shirt, brown barrel trousers, black loafers and a large burgundy leather pouch" },
      },
      titre: "What are you wearing\n*today?*",
      texte: "Every morning, Capsela builds an outfit from your wardrobe and your style, around the weather and what you have planned.",
      googlePlay: "Get it on Google Play",
      web: "Get started",
      webLien: "Or start in your browser",
      voirTenue: "See an outfit of the day",
      iphone: "iPhone version coming soon",
      plateformes: [
        { nom: "Android", statut: "Available on Google Play" },
        { nom: "iPhone", statut: "Coming soon to the App Store" },
      ],
      exemple: "Example",
      legende: { dressing: "The other pieces: in your wardrobe", suggeree: "Suggested piece" },
      cartes: {
        femme: {
          occasion: "Saturday night · Birthday",
          meteo: "6°",
          titre: "For *your evening*",
          pourquoi: "The straight coat: 6° tonight, so Capsela adds it over the dress.",
          alt: "The outfit's pieces, 16 degrees: green gingham double-breasted blazer, white tank top, wide jeans and beige bag from the wardrobe; the light-blue sandals, a piece suggested by Capsela.",
        },
        homme: {
          occasion: "Tuesday · Work",
          meteo: "Rain · 4°",
          titre: "For *your day*",
          pourquoi: "The leather ankle boots: in the rain, Capsela picks closed shoes.",
          alt: "The outfit's pieces, 14 degrees: relaxed charcoal blazer, striped shirt, brown barrel trousers and burgundy leather pouch from the wardrobe; the black loafers, a piece suggested by Capsela.",
        },
      },
    },
    tenue: {
      id: "tenue",
      sur: "Every morning",
      titre: "What am I wearing\n*today?*",
      texte: "A complete outfit is waiting when you open the app: built with your pieces, completed by your capsule wherever something is missing.",
      points: [
        "Your city's weather: closed shoes in the rain, a coat when it's cold",
        "Today's occasion: work, evening out, date, sport…",
        "“Another outfit”: a new idea in one tap, always compatible",
        "Not the same outfit as the previous days",
      ],
      genres: { femme: { photo: "elle-rue-pluie.webp", photoAlt: "A woman in a camel coat walks in the rain down a Paris street", ecran: "ecran-femme-1-tenue.webp" }, homme: { photo: "lui-rue.webp", photoAlt: "A man in a camel coat walks in the rain down a Paris street", ecran: "ecran-homme-1-tenue.webp" } },
      ecranAlt: "Capsela's outfit of the day screen",
    },
    dressing: {
      sur: "My wardrobe",
      titre: "Your favourite jumper.\n*New ways to wear it.*",
      texte: "One photo is enough to start: Capsela cuts out your piece and pairs it with the rest of your clothes. Add the rest of your wardrobe at your own pace.",
      etapesAria: { femme: "A coral jumper, from photo to outfit", homme: "A check shirt, from photo to outfit" },
      etapes: {
        femme: [
          { titre: "You take a photo", texte: "One photo is enough.", alt: "A woman holds up a coral openwork jumper, a phone on a tripod beside her" },
          { titre: "Capsela cuts it out", texte: "The background disappears, the jumper joins your wardrobe.", alt: "The same coral jumper, cut out, as it appears in the wardrobe" },
          { titre: "You find it in your outfit", texte: "With pleated trousers, ankle boots and a tote.", alt: "The coral jumper in an outfit: beige pleated trousers, cognac ankle boots and tote" },
        ],
        homme: [
          { titre: "You take a photo", texte: "One photo is enough.", alt: "A man photographs with his phone a blue check shirt hanging on a hanger" },
          { titre: "Capsela cuts it out", texte: "The background disappears, the shirt joins your wardrobe.", alt: "The same blue check shirt, cut out, as it appears in the wardrobe" },
          { titre: "You find it in your outfit", texte: "With pleated trousers, Chelsea boots and a camel coat.", alt: "The blue check shirt in an outfit: beige pleated trousers, brown Chelsea boots and long camel coat" },
        ],
      },
      nomVeste: { femme: "Coral openwork jumper", homme: "Blue check shirt" },
      dansDressing: "In your wardrobe",
    },
    capsule: {
      sur: "Until your pieces are in",
      titre: "Your *capsule.*",
      texte: {
        femme: "Capsela curates a selection based on your style, the season, your colours, your colour season and your body shape.",
        homme: "Capsela curates a selection based on your style, the season, your colours, your colour season and your preferred fits.",
      },
      complement: "These aren't your clothes: it's a selection to build outfits from day one, and to discover what could complement your wardrobe.",
      cta: "Get it on Google Play",
      voirPiece: "View the piece",
      lienPartenaire: "Affiliate link",
      ecran: { femme: "ecran-femme-3-capsule.webp", homme: "ecran-homme-3-capsule.webp" },
      ecranAlt: "Capsela's My capsule screen",
      pieces: pieces("en"),
    },
    partenaire: {
      sur: "Partner pieces",
      titre: "A piece\n*that completes your outfit.*",
      texte: "When your wardrobe is missing a piece, Capsela may suggest one from a partner brand. It is clearly labelled, and you buy it on the brand's own website.",
      dressing: "In your wardrobe",
      partenaire: "Partner piece",
      mention: "Affiliate link",
      explication: "If you buy after following a partner link, Capsela may earn a commission from the brand, at no extra cost to you. A partner piece is never suggested more often than any other.",
      alt: "Example: a black sweater and beige trousers from the wardrobe, completed by cognac ankle boots, a partner piece",
      lienMarques: "Are you a brand? The partnership",
    },
    style: {
      id: "style",
      sur: "Your style",
      titre: "Will the suggestions\n*feel like me?*",
      texte: "Before your first outfit, you pick up to three styles, your favourite colours and your colour season. Capsela uses them, season after season, for your capsule and every outfit.",
      galerie: {
        aria: "Styles, swipe to see more",
        carte: "Capsela's styles",
        noms: "Go straight to a style",
        precedent: "Previous style",
        suivant: "Next style",
        sur: "of",
        compo: "The %s style's pieces, laid flat",
        femme: {
          titre: "Nine styles,\n*up to three for you.*",
          liste: [
            ["minimaliste", "Minimalist", "Clean, essential and timeless."],
            ["casual-chic", "Casual chic", "Relaxed yet polished, easy every day."],
            ["classique-chic", "Classic chic", "Elegant, feminine and always appropriate."],
            ["romantique", "Romantic", "Softness, fluidity and feminine details."],
            ["boheme", "Boho", "Natural, free and travel-inspired."],
            ["streetwear", "Streetwear", "Urban, comfortable and laid-back."],
            ["preppy", "Preppy", "Neat, fresh and collegiate."],
            ["glamour", "Glamour", "Sophisticated, bold and elegant."],
            ["creatif", "Creative", "Prints, colours and unexpected lines."],
          ],
        },
        homme: {
          titre: "Seven styles,\n*up to three for you.*",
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
    exemple: {
      sur: "An example",
      profil: "Minimalist · camel, black and beige · autumn",
      texte: "For this profile, the autumn capsule favours a straight camel coat, a fine black roll-neck and beige pleated trousers.",
      pieces: ["cf-manteau.webp", "cf-pull.webp", "cf-pantalon.webp"],
      alt: "A straight camel coat, a black roll-neck and beige pleated trousers",
    },
    perso: {
      sur: "My personalisation",
      titre: { femme: "Your colours, your colour season,\n*your silhouette.*", homme: "Your colours, your colour season,\n*your fits.*" },
      texte: {
        femme: "Pick your colours and tell us your silhouette: Capsela takes them into account to select your capsule and build your outfits.",
        homme: "Pick your colours and your fits: Capsela takes them into account to select your capsule and build your outfits.",
      },
      couleurs: { titre: "Your favourite colours", texte: "Pick the shades you love to wear: Capsela favours them in your capsule and your outfits." },
      colorimetrie: { titre: "Your colour season", texte: "The colours that naturally suit your skin, eyes and hair, grouped into four seasons. A few questions are enough, never a photo: Capsela puts those colours near your face and matches your jewellery to the right metal.", saisons: ["Spring", "Summer", "Autumn", "Winter"] },
      silhouette: {
        femme: { titre: "Your silhouette", texte: "Tell us your silhouette, or discover it with the quiz: Capsela favours the cuts that flatter it." },
        homme: { titre: "Your fits", texte: "Slim, straight or relaxed: Capsela puts the fits you prefer first.", coupes: ["Slim", "Straight", "Relaxed"] },
      },
    },
    avance: {
      id: "agenda",
      sur: "Ahead of time",
      titre: "And for an occasion\n*coming up?*",
      texte: "Plan the outfit for a given day, or let Capsela pack your suitcase.",
      situations: [
        {
          id: "planifier",
          sur: "My plans",
          titre: "A *Saturday* evening",
          texte: "Pick the day, the time and the occasion: your outfit is ready ahead of time and follows that day's forecast.",
          points: ["A notification if the weather changes", "Your planned outfits in My plans"],
          genres: { femme: { photo: "elle-soiree-pexels.webp", alt: "A woman in an ivory satin maxi dress, a black blazer over her shoulders, on a Paris street" }, homme: { photo: "lui-soiree-pexels.webp", alt: "A man in a dark coat and light blue shirt, on his way to the evening in front of a lit-up façade" } },
        },
        {
          id: "valise",
          sur: "My suitcase",
          titre: "A *weekend* to pack for",
          texte: "Enter your destination and dates: Capsela picks the pieces of your wardrobe to take and builds the outfits for your stay.",
          points: ["The weather at each destination", "The spirit of the trip: tips and activity ideas"],
          genres: { femme: { photo: "elle-valise-pexels.webp", alt: "An open suitcase filled with rolled and folded clothes, with two crochet bags" }, homme: { photo: "lui-valise-pexels.webp", alt: "A man packs rolled-up clothes into his suitcase" } },
        },
      ],
    },
    occasions: { sur: "For every occasion", titre: "What's *the occasion?*", liste: OCCASIONS_EN, aria: "Occasions, swipe to see more" },
    film: { sur: "Capsela in pictures", titre: "One day,\n*one outfit.*", aria: "Capsela presentation film, no sound" },
    premium: {
      sur: "Free or Premium",
      titre: "Capsela *Premium.*",
      texte: "Capsela is free, with no time limit. Premium lifts the limits of the free version.",
      gratuit: { titre: "Free", points: ["Up to 30 pieces in your wardrobe", "2 generated outfits a day", "2 suitcases kept at a time", "Your capsule, your plans, the spirit of the trip"] },
      premium: { titre: "Premium", points: ["Unlimited wardrobe", "Unlimited outfits", "Unlimited suitcases", "L'œil de Capsela: feedback on a photo of your outfit"] },
      formules: [
        { nom: "Monthly", prix: "€4.99", periode: "per month", note: "No commitment" },
        { nom: "Yearly", prix: "€54.99", periode: "per year", note: "That's €4.58 a month" },
      ],
      paiement: "Subscription through Google Play, managed from your Google Play account.",
      oeil: {
        sur: "L'œil de Capsela · Premium",
        titre: "A fresh eye *on your outfit.*",
        ecranTitre: "L'œil de *Capsela.*",
        ecranAria: "The L'œil de Capsela screen, with the feedback given on a photo of an outfit, scrollable",
        texte: "Take a photo of your outfit: Capsela tells you what works, what you could adjust and what to try.",
        verdictSur: "The verdict",
        fonctionne: "What works",
        exemples: [
          {
            pour: "femme",
            photo: "oeil-exemple-femme.webp",
            photoAlt: "A woman in a black beret, a black tweed jacket over her shoulders, a white shirt with an embroidered collar, black pleated trousers and pumps",
            verdict: "Really *well done*",
            tags: ["Harmonious palette", "Preppy look", "Structured silhouette"],
            resume: "Your outfit works really well: the black and white duo creates a neat, chic look, with a well-judged preppy touch. The whole outfit is structured and elegant, with no visible effort.",
            atouts: [
              { titre: "Colours", texte: "The black/white contrast gives a crisp, very readable result." },
              { titre: "Structure", texte: "The jacket and trousers draw a structured, chic silhouette." },
              { titre: "Style", texte: "The beret and pumps add a refined preppy touch." },
            ],
            mention: "Example of feedback given by the app on this photo, for a Preppy style profile (translated from French). Photo: Pexels.",
          },
          {
            pour: "homme",
            photo: "oeil-exemple-homme.webp",
            photoAlt: "A man in a flat cap, dark jacket and waistcoat, light blue shirt, grey trousers and cognac shoes, on the step of an old doorway",
            verdict: "Really *well done*",
            tags: ["Harmonious palette", "Well-judged layering", "Refined look"],
            resume: "A really good classic chic base: the layering is well judged and the dark palette works very well. The contrast with the light shirt adds depth and real presence.",
            atouts: [
              { titre: "Structure", texte: "Layering the jacket, waistcoat and shirt gives a structured, elegant silhouette." },
              { titre: "Harmony", texte: "The grey, black and light blue tones create a sober, refined harmony." },
              { titre: "Colours", texte: "The cognac shoes add a warm touch that livens up the whole outfit." },
            ],
            mention: "Example of feedback given by the app on this photo, for a Classic chic style profile (translated from French). Photo: Pexels.",
          },
        ],
      },
    },
    faq: {
      titre: "Your *questions.*",
      questions: [
        { q: "How does Capsela work?", r: "Pick up to three styles and your colours, and add your own pieces if you like. Every day, Capsela builds an outfit around the weather and your occasion. You can also plan outfits ahead and pack your suitcase." },
        { q: "Do I have to photograph my whole wardrobe?", r: "No. You can start with a personalised capsule based on your style, colours and, for women, body shape. Add pieces from your own wardrobe whenever you like to make your outfit suggestions more personal." },
        { q: "How does the capsule work?", r: "Capsela picks pieces from its catalogue to suit your style, the season, your colours and colour season, and your silhouette or preferred fits. Wherever your wardrobe has no piece yet, your outfits draw on them." },
        { q: "How are outfits personalised?", r: "Every outfit takes into account your city's weather, your occasion, your styles, your favourite colours, your colour season (its shades near your face) and your silhouette or fits. Capsela also varies its suggestions from one day to the next." },
        { q: "How do partner links work?", r: "Some suggested pieces lead to a partner brand's website, labelled “Partner link”. If you buy after following one, Capsela may earn a commission, at no extra cost to you; you buy from the brand. A partner piece is never suggested more often than any other." },
        { q: "Is the app free?", r: "Yes, with no time limit. The free version keeps up to 30 pieces and 2 suitcases, and generates 2 outfits a day." },
        { q: "How does Capsela Premium work?", r: "Premium lifts those limits: unlimited wardrobe, outfits and suitcases, plus L'œil de Capsela, feedback on a photo of your outfit. €4.99 a month with no commitment, or €54.99 a year, through Google Play." },
        { q: "Is the app available on iPhone?", r: "The iPhone app is coming soon to the App Store. In the meantime, you can start right now in your iPhone or iPad browser at app.capsela.app, with “Get started”. On Android, Capsela is available on Google Play." },
        { q: "How is my data used?", r: "Your photos and answers are used to run your wardrobe, your capsule and your outfits. Your colour season never requires a photo of you. The details are in the privacy policy (in French)." },
        { q: "Can I delete my account?", r: "Yes, at any time, from your account settings in the app, or by email. Your data is then deleted." },
      ],
    },
    final: { titre: "Your next outfit\n*is waiting.*" },
    consentement: {
      titre: "Audience measurement",
      texte: "We would like to measure visits to this site with Google Analytics. If you refuse, the site works just the same.",
      refuser: "Refuse",
      accepter: "Accept",
      enSavoirPlus: "Learn more (in French)",
      gerer: "Manage cookies",
    },
    pied: {
      contact: "Contact us",
      marques: "For brands",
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
    marques: {
      chemin: "/en/brands/",
      titrePage: "Capsela for brands | Your pieces in complete outfits",
      description: "Capsela recommends fashion pieces inside complete outfits, based on each person's weather, occasion and style. Propose your brand for a pilot affiliate partnership.",
      sur: "For brands",
      titre: "Your pieces, in an outfit\n*that gives them meaning.*",
      texte: "Every day, Capsela builds outfits from each person's own wardrobe. When a piece is missing, the app can suggest one from a partner brand, in its place within a complete outfit.",
      cta: "Propose my brand",
      voirExemple: "See an example",
      exemple: {
        sur: "Example presentation",
        titre: "Where your piece\n*appears.*",
        dressing: "In the wardrobe",
        partenaire: "Partner piece",
        alt: "Example: a black sweater and beige trousers from the wardrobe, completed by cognac ankle boots, a partner piece",
        fiche: { entete: "Capsela suggestion", marque: "Your brand", nom: "Leather ankle boots", bouton: "Discover the piece", mention: "Partner link", alt: "Mock-up of a partner piece card: photo of the ankle boots, brand name, piece name, button to the shop" },
        etapes: [
          { titre: "In the outfit", texte: "The piece completes a sweater and trousers already in the wardrobe, for the day's occasion and weather." },
          { titre: "On its card", texte: "Its photo, your brand name and the piece name, labelled as a partner piece." },
          { titre: "On your site", texte: "“Discover the piece” opens your shop's product page: the purchase happens on your website, on your terms." },
        ],
        note: "Illustrative mock-up, modelled on the app's “Capsela suggestion” sheet.",
      },
      fonctionnement: {
        titre: "How it *works.*",
        items: [
          { titre: "Your pieces in the catalogue", texte: "Capsela adds your products to its catalogue: cut-out photo, name, brand, category, colour and a link to your product page." },
          { titre: "Neutral recommendations", texte: "A partner piece is not suggested more often than any other: it appears when it suits the person's style, season, occasion and weather." },
          { titre: "Stock checked every morning", texte: "Your product feed is read daily: an out-of-stock piece loses its link, and gets it back as soon as it is restocked." },
          { titre: "Clicks and sales tracked", texte: "Links go through your programme on the Awin affiliate platform, which measures clicks and attributes sales." },
          { titre: "Labelled as a partner", texte: "Every link carries the “Partner link” label, and the commission is explained in the terms of use." },
        ],
        appel: { titre: "And your brand?", texte: "A few details are enough to start the conversation." },
      },
      pilote: {
        titre: "A pilot\n*partnership.*",
        texte: "Capsela is opening its first brand partnerships. Together, we will define:",
        points: ["The selection of pieces featured", "The commission, within your affiliate programme on Awin", "The length of the pilot and a shared review at its end"],
        aFournir: "To get started: your affiliate programme on Awin, and its product feed (photos, prices, availability), which Capsela reads every morning.",
      },
      contact: {
        titre: "Propose\n*your brand.*",
        marque: "Brand name",
        site: "Website",
        email: "Work email",
        bouton: "Propose my brand",
        objet: "Brand proposal",
        corps: "Hello,\n\nWe would like to propose our brand to Capsela.\n\nBrand: {marque}\nWebsite: {site}\nEmail: {email}\n",
        repli: "Or write to us directly:",
        envoi: "Sending…",
        recu: "Your request has been received",
        recuTexte: "We will get back to you by email.",
        echec: "Sending failed. Your details have been kept: please try again, or write to us directly.",
        piege: "Leave this field empty",
      },
    },
  },
};
