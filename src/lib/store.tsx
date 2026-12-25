"use client";

import { messageErreurDressing } from "./messageErreur";
import { cleContexte, garderCarrousel, garderTenue, lireGardees, tenueRestituable } from "./tenuesGardees";
import { remplacerDansIds } from "./remplacementPiece";
import { oublierContexte } from "./memoireEcrans";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "./auth";
import { isSupabaseConfigured } from "./supabase";
import { CATALOG, type CatalogItem } from "./catalog";
import type { Humeur } from "./humeur";
import { computeDefaultCapsule, currentSeasonKey, saisonCalendairePour, saisonCapsuleDuJour, CHALEUR_HORS_SAISON, temperatureDeSaison, weatherForDay } from "./capsule";
import { borneJour, dateDuJour, occasionParDefaut } from "./jourConsulte";
import { sansPullDeNoelHorsNoel } from "./editionFetes";
import { avecIllustrations } from "./illustrations";
import { estPlanValise, loinDeLaValise, looksValiseDuJour, lookSuivantConforme, piecesDeLaValisePourLeJour, selonLaMeteo, valisePeutHabiller, valiseDuJour, PREFIXE_PLAN_VALISE, type ValiseDuJourConsulte } from "./valiseDuJour";
import { previsionPour, type MeteoMoment, type MomentJournee, type Prevision } from "./prevision";
import { fetchTenuesPlanifiees, plansDuJour, type TenuePlanifiee } from "./planifier";
import { clePlanApplique, doitAppliquerPlan, planPourTenueDuJour, sousChoixDuPlan } from "./planDuJour";
import { avecValise, enregistrerValise, fetchValises, fusionnerValises, garderValisesLocales, lireValisesLocales, supprimerValiseDuCompte, type ValiseGardee } from "./valises";
import { decisionAcces } from "./autorisations";
import { fetchVestiaireUniversel, rowToCatalogItem } from "./vestiaire";
import { donneesVitrine, estVitrine } from "./vitrine";
import {
  analyzeDressingPhoto,
  detourerPhoto,
  detourerPhotoAvecCause,
  type CodeMiseAPlat,
  deleteDressingItem,
  deleteDressingPhotos,
  deleteOutfitFeedback,
  deleteSavedLook,
  dressingPhotoPath,
  fetchDressingItems,
  PHOTOS_A_RESIGNER_APRES_MS,
  signerPhotosDressing,
  fetchOutfitHistory,
  fetchOutfitFeedbackDuJour,
  fetchSavedLooks,
  insertDressingItem,
  insertOutfitHistoryEntry,
  deleteOutfitHistoryAt,
  insertSavedLook,
  renommerSavedLook,
  upsertOutfitFeedback,
  updateDressingItem,
  updateDressingItemRevente,
  updateDressingItemManches,
  updateDressingItemMotif,
  updateDressingItemForme,
  updateDressingItemSaisons,
  updateDressingItemWorn,
  updateSavedLook,
  PhotoNonPreparee,
  uploadDressingPhoto,
} from "./dressing";
import { ensureCatalogImage, resolveItemImage } from "./catalogImages";
import { choisirMeteo, fetchPrevisionByCity, fetchVilles, fetchWeatherByCity, fetchWeatherByCoords, getBrowserPosition, type SourceMeteo } from "./weather";
import { CATS, CITIES, DATE_CONTEXTS, ONBOARDING_SLIDES, PALETTE, PALETTE_BIJOU, SUBTYPE_REQUIRED, WORK_MODES, type Weather } from "./data";
import { aDesManches } from "./manches";
import { aUnMotif } from "./motifs";
import { aUneCouche, aUneLongueur } from "./forme";
import { plusDifferente } from "./alternativesTenue";
import { lookContreLaMeteo } from "./meteoDuLook";
import { empreinteDuProfil, lirePartagees, partager, tenuePartagee, type ContextePartage } from "./tenuesPartagees";
import { genererTenueDiversifiee, recentsDuJour } from "./diversite";
import { ecrireCartes, ecrireRecommandation, lireCartes, lireRecommandations, recentsDeLaCarte, type TableCartes, type TableRecommandations } from "./recommandationsRecentes";
import { ecrirePiecesEcartees, lirePiecesEcartees } from "./piecesEcartees";
import { ajouterPasPourMoi, ecrirePasPourMoi, lirePasPourMoi, piecesPasPourMoi, retirerPasPourMoi, type TablePasPourMoi } from "./pasPourMoi";
import { ecrireVotes, fusionnerVotes, lireVotes, piecesEcarteesParVotes, voter, type EtatSuggestion, type TableVotes } from "./votesSuggestions";
import { ecrireVoteDuCompte, envoyerVotesAuCompte, lireVotesDuCompte } from "./votesSuggestionsCompte";
import { basculerSaison, saisonsDe, seasonDepuisSaisons } from "./saisons";
import { composeWardrobePool } from "./selectors";
import { notifLookSauvegarde, notifPieceAjoutee, notifValiseEnregistree } from "./centreNotifications";
import { noterNotifications } from "./notificationsStore";
import { fetchEtatPremium, peutAjouter, type EtatPremium, peutCreerValise } from "./premium";
import { cleSlideIds, porteeLe, tenuePorteeLe } from "./retourPiece";

/** L'instant présent, lu au geste (porter, annuler : 17/11/2026) et jamais pendant un rendu. */
const instantPresent = (): number => Date.now();
import { etatSimule, lireProfilSimule } from "./simulationPremium";
import { contexteDepuisProfil, demanderAvis, type AvisStyliste, type PieceSuggeree, type ResultatDemande } from "./avisStylisteClient";
import { AVIS_A_RELIRE_APRES_MS, enregistrerAvis, enregistrerReconnaissanceAvis, listerAvis, supprimerAvis, type AvisEnregistre } from "./avisJournal";
import { appliquerChoix, type ChoixReconnaissance, type VetementReconnu } from "./reconnaissance";
import { type Verdict, appliquerAvis, clePieces, jourLocal } from "./outfitFeedback";
import {
  type GeneratedOutfitWithFallback,
  choisirVariation,
  varieSubstantiellement,
  clePrincipale,
  isCompleteOutfit,
  tenueAUnSocle,
  generateOutfitWithFallback,
  piecesPrincipales,
  swapOutfitPiece,
  violatesOuterwearRule,
  type ItemOutfitVariation,
} from "./logic";
import type { FamilleLook } from "./ideesLooks";
import { exposedStyleIds, paletteHexes, type ProfilePrefs, type StyleId } from "./profile";
import { plafondDuSousType } from "./plafondManteau";
import { colorimetrieMoteur } from "./colorimetrieMoteur";
import { feteDuJour, paysDuCalendrier, type PaysDuCalendrier } from "./feriesEtFetes";
import { NB_SLIDES_INITIALES, SLIDES, slideDeLOccasion, slidesDuJour, typeDeJour, type SlideId } from "./carrousel";
import {
  accessoireTypeFor,
  detectAccessoireType,
  detectBijouType,
  detectCoupe,
  detectMatiere,
  detectSacType,
  detectSubtype,
  suggestName,
} from "./attributes";
import type {
  EvenementConsulte,
  AccessoireType,
  VueReglages,
  AppState,
  BijouType,
  CapsuleSeason,
  CategoryKey,
  Couche,
  Longueur,
  Manches,
  Motif,
  ChoixRevente,
  City,
  Coupe,
  DateContext,
  HistoryEntry,
  Item,
  Matiere,
  OccasionKey,
  SacType,
  SavedLook,
  Screen,
  ShoeType,
  TravelMode,
  WorkMode,
  FiltrePieces,
} from "./types";

/** Photo préparée de l'Avis de styliste (cf. photoAvis.ts) — URL locale blob:, jamais envoyée hors analyse. */
export interface PhotoAvis {
  fichier: File;
  url: string;
  largeur: number;
  hauteur: number;
}
export type AnalyseAvis =
  | { etat: "inactive" }
  | { etat: "en_cours" }
  | {
      etat: "reussie";
      analyseId: string;
      avis: AvisStyliste;
      dressing: PieceSuggeree[];
      /** Pièces du dressing reconnues sur la photo, corrections comprises (reconnaissance.ts) — la composition que lisent toutes les actions. */
      reconnaissance: VetementReconnu[];
      /** Avis restants ce mois-ci après celui-ci (plafond mensuel), ou null quand la réponse ne le dit pas. */
      restants: number | null;
    }
  | { etat: "echouee"; code: Extract<ResultatDemande, { ok: false }>["code"]; raison?: Extract<ResultatDemande, { ok: false }>["raison"] };
export interface SessionAvisStyliste {
  photo: PhotoAvis | null;
  analyse: AnalyseAvis;
  /** Enregistrement du résultat dans le Journal — automatique à la réception (26/09/2026). */
  enregistrement: "aucun" | "en_cours" | "fait" | "echec";
  /** Identifiant de l'avis une fois enregistré : c'est lui que la reconnaissance met à jour. */
  avisEnregistreId?: string;
  /**
   * Report de la reconnaissance (et de ses corrections) sur l'avis enregistré
   * — écriture isolée, qui échoue seule avant la migration 0037.
   */
  reconnaissanceJournal?: "en_cours" | "faite" | "echec";
}

/** Écrans qui s'ouvrent depuis le profil : jamais retenus comme « retour » du profil. */
const SOUS_ECRANS_PROFIL = new Set<Screen>(["profile", "profileSetup", "preferences", "legal", "adminCatalogue"]);

/** Occasion par défaut suggérée en arrivant sur "Tenue du jour" sans choix explicite (recette 13/08/2026) — toujours modifiable manuellement ensuite. */
// La règle vit dans jourConsulte.ts depuis le 27/09/2026 (occasionParDefaut),
// pour s'appliquer aussi aux jours consultés à l'avance ; celle-ci en est la
// forme « aujourd'hui », gardée pour ses appelants.
export function defaultOccasionToday(prefs: ProfilePrefs): OccasionKey {
  return occasionParDefaut(prefs, new Date());
}

/** Dernière position géolocalisée avec succès (persistée) — fallback prioritaire sur la ville de profil si la géolocalisation échoue ensuite (recette 17/08/2026). */
const LAST_KNOWN_CITY_KEY = "capsela.lastKnownCity";

function buildInitialState(): AppState {
  return {
    // Le dressing réel démarre vide : la capsule par défaut prend le relais.
    items: [],
    suggestedExcluded: [],
    replacingId: null,
    editingId: null,
    addReturn: null,
    screen: "welcome",
    profileReturn: "home",
    jourDecalage: 0,
    preferencesReturn: "profile",
    preferencesSection: null,
    preferencesDirect: false,
    legalReturn: "profile",
    notificationsRetour: "home",
    legalDoc: null,
    premiumReturn: "home",
    loginRetour: "auth",
    premiumOrigine: null,
    profileSetupStep: "genre",
    profileSetupFromEdit: false,
    profileSetupReturn: "profile",
    onbStep: 0,
    authName: "",
    activeId: 0,
    activeSuggested: false,
    pieceReturn: "wardrobe",
    itemOutfitsReturn: "capsule",
    ideesTenuesPretes: null,
    ideeLookActive: null,
    catFilter: "all",
    addName: "",
    addNameTouched: false,
    addBrand: "",
    addCat: "haut",
    addCatTouched: false,
    addColor: { name: "Blanc cassé", hex: "#EDE4D6" },
    addColorTouched: false,
    addSize: null,
    addPhotoUrl: null,
    addPhotoUploading: false,
    addSaving: false,
    addErreur: null,
    addPhotoAnalyzing: false,
    addPhotoAnalysee: false,
    addPhotoCadrage: null,
    addPhotoDetourage: "repos",
    // Aucun choix tant que l'utilisatrice n'en fait pas : saveItem retient
    // alors saisonsParDefaut (27/09/2026), que l'écran montre présélectionnées.
    addSaisons: null,
    addSaisonsLues: false,
    addManches: null,
    addManchesIA: null,
    addMotif: null,
    addMotifIA: null,
    addMotifTouched: false,
    addLongueur: null,
    addLongueurIA: null,
    addLongueurTouched: false,
    addCouche: null,
    addCoucheIA: null,
    addCoucheTouched: false,
    addDone: false,
    addOccasion: [],
    addOccasionTouched: false,
    addShoeType: null,
    addShoeTypeTouched: false,
    addMatiere: null,
    addCoupe: null,
    addMatiereTouched: false,
    addManchesTouched: false,
    addCoupeTouched: false,
    addSacType: null,
    addBijouType: null,
    addAccessoireType: null,
    addSacTypeTouched: false,
    addBijouTypeTouched: false,
    addAccessoireTypeTouched: false,
    addSubtype: null,
    addSubtypeTouched: false,
    outfit: [],
    outfitMissingCats: [],
    outfitFormalityDowngraded: false,
    outfitOccasionRelachee: false,
    outfitNoCompleteOutfit: false,
    outfitFailureReason: null,
    outfitValidated: false,
    planAppliqueId: null,
    plansEcartes: [],
    dressingError: null,
    pieceAjoutee: null,
    occasion: "all",
    occasionManual: false,
    dismissedSuggestions: [],
    // Sous-occasions par défaut : la PREMIÈRE de chaque liste (arbitrage du 03/11/2026 — « Verre » l'était pour
    // « Rendez-vous amoureux » alors que la liste s'ouvre sur « Restaurant / date romantique »).
    workMode: WORK_MODES[0],
    travelMode: "Court trajet",
    travelTipDismissed: false,
    dateContext: DATE_CONTEXTS[0][0],
    capsuleSeason: null,
    exploredStyleId: null,
    lookCount: 0,
    history: [],
    outfitFeedbackDuJour: [],
    tenuesVues: [],
    autreTenueIndisponible: null,
    avisSource: null,
    planARouvrir: null,
    planAAdapter: null,
    planComposition: null,
    tenuesPlanifiees: [],
    planRetour: null,
    planJour: null,
    planDirect: false,
    carrousel: null,
    consultation: null,
    valises: [],
    valiseOuverte: null,
    valiseRetour: null,
    valiseStatut: null,
    savedLooks: [],
    lookDraftIds: [],
    lookDraftName: "",
    lookDraftOccasion: "all",
    lookDraftSaison: currentSeasonKey(),
    lookDraftHumeur: null,
    lookDraftDismissed: [],
    activeLookId: null,
    lookReturn: "wardrobe",
    filtrePieces: null,
    ficheSuggestion: null,
  };
}

export interface Actions {
  go: (screen: Screen) => void;
  startOnb: () => void;
  goWelcome: () => void;
  goAuth: () => void;
  enterApp: () => void;
  goHome: () => void;
  goWardrobe: () => void;
  goDernieresPieces: () => void;
  goCapsule: () => void;
  goTenues: () => void;
  goHistory: () => void;
  goPlanifier: () => void;
  /** Depuis la carte « Planifier mes looks » de l'accueil : ouvre directement la première étape de planification, retour vers l'accueil. */
  /** Planifier ouvert à sa première étape ; le retour ramène à `depuis` (l'accueil par défaut). */
  planifierDirect: (depuis?: Screen) => void;
  oublierPlanDirect: () => void;
  goNeverWorn: () => void;
  /** `filtre` : carte du vestiaire — n'affiche que les pièces de ses catégories techniques. */
  goWardrobePieces: (filtre?: FiltrePieces) => void;
  fermerFicheSuggestion: () => void;
  goLooks: () => void;
  /** Bascule entre les deux onglets du Dressing (15/11/2026) : change d'écran sans rien oublier — chaque onglet garde son contexte. */
  ongletDressing: (onglet: "wardrobe" | "looks") => void;
  goProfile: () => void;
  /**
   * Réglages Capsela (05/11/2026), ou l'une de ses sous-pages (`section`). Ouverte depuis un autre écran — la ligne météo de
   * l'Accueil et de Tenue, « Gérer mon compte » du Profil —, la sous-page ramène à cet écran ; ouverte depuis Réglages, à Réglages.
   */
  goPreferences: (section?: VueReglages) => void;
  /** Le retour de Réglages : d'une sous-page vers Réglages (ou vers l'écran qui l'a ouverte directement), de Réglages vers l'écran d'origine. */
  closePreferences: () => void;
  /** Change le jour consulté (0 aujourd'hui … JOUR_MAX) — Accueil et Tenue lisent le même. */
  choisirJour: (decalage: number) => void;
  /** « Gérer mon compte » (Profil) : la sous-page Compte et sécurité de Réglages. */
  goAccount: () => void;
  goLegal: () => void;
  /** Le centre de notifications (12/11/2026), en mémorisant d'où l'on vient ; son retour y ramène. */
  goNotifications: () => void;
  /** L'administration du catalogue (01/12/2026), depuis le Profil ; son Retour ramène au Profil. */
  goAdminCatalogue: () => void;
  quitterNotifications: () => void;
  /** Ouvre un texte légal par-dessus l'écran courant (01/10/2026) — sans quitter l'app ni perdre la saisie en cours. */
  openLegalDoc: (slug: string) => void;
  closeLegalDoc: () => void;
  /** Ouvre la page Premium en mémorisant d'où l'on vient. */
  goPremium: (origine?: "valise" | "mise_a_plat") => void;
  /**
   * Ouvre une valise (id) ou une nouvelle (null), selon la règle d'accès
   * PREPARER_VALISE : sous PREMIUM_REQUIRED, un refus mène à la page Premium.
   * Le retour ramène à l'écran d'origine (Accueil, Planifier).
   */
  ouvrirValise: (id: string | null) => Promise<void>;
  /** Quitte l'écran Valise vers l'écran d'où il a été ouvert. */
  quitterValise: () => void;
  /** Change la valise affichée sans quitter l'écran (null : nouvelle valise). */
  afficherValise: (id: string | null) => void;
  /** Garde la valise : liste, appareil tout de suite, compte un instant après. */
  sauverValise: (v: ValiseGardee) => void;
  supprimerValise: (id: string) => void;
  /** Écran « Avis de styliste » (docs/avis-de-styliste.md). Réservé Premium : l'accueil ouvre le Premium Gate à la place pour tout autre statut. */
  goAvisStyliste: () => void;
  /**
   * Relit le statut Premium quand il est encore inconnu, avant de trancher un
   * accès (arbitrage du 25/09/2026, point 7). Rend le statut obtenu — jamais
   * "premium" par défaut : sans Supabase, sans session, ou au-delà de 5 s, il
   * reste "inconnu", et la règle d'accès montre alors le Premium Gate.
   */
  verifierEtatPremium: () => Promise<EtatPremium>;
  /**
   * Un abonnement confirmé par le store (achat intégré, achats.ts) : le droit s'applique aussitôt, sans attendre que la fonction
   * revenuecat-webhook ait écrit premium_access (quelques secondes) ; la table reste la référence au prochain chargement.
   */
  premiumConfirmeParLeStore: () => void;
  /**
   * Pose (ou retire, avec null) la photo de l'Avis de styliste. Toute
   * nouvelle photo remet l'analyse à zéro ; l'URL locale de la précédente est
   * libérée. Sert aussi à « Nouvelle analyse » et à la suppression.
   */
  definirPhotoAvis: (photo: PhotoAvis | null) => void;
  /** Revient à l'aperçu de la photo actuelle, sans la perdre (après une erreur). */
  revenirAApercuAvis: () => void;
  /**
   * Lance l'analyse de la photo posée — uniquement sur « Analyser ma tenue »
   * [DÉCIDÉ]. Ignorée si une analyse est déjà en cours (pas de double
   * envoi). Elle continue si l'on quitte l'écran (point 16).
   */
  lancerAvisStyliste: () => void;
  /**
   * Enregistre dans le Journal le résultat affiché et sa photo. Appelée
   * automatiquement à la réception de l'avis (26/09/2026), et par
   * « Réessayer » après un échec ; ignorée pendant un enregistrement ou après
   * un succès (pas de doublon, §14).
   */
  enregistrerAvisStyliste: () => void;
  /** L'utilisatrice associe une autre pièce (ou aucune) au vêtement `index` de l'avis affiché ; reportée sur l'avis enregistré. */
  corrigerReconnaissanceAvis: (index: number, choix: ChoixReconnaissance) => void;
  /** Nouvel essai du report de la reconnaissance dans le Journal. */
  reessayerReconnaissanceJournal: () => void;
  /** Même correction, sur un avis rouvert depuis le Journal. false : non gardée (et retirée de l'écran). */
  corrigerReconnaissanceEnregistree: (avisId: string, index: number, choix: ChoixReconnaissance) => Promise<boolean>;
  /** Charge les avis enregistrés (Journal). */
  chargerAvisEnregistres: () => void;
  /** La liste des avis a été lue il y a plus de AVIS_A_RELIRE_APRES_MS : ses photos signées approchent de l'expiration. */
  avisEnregistresPerimes: () => boolean;
  /** Une photo importée ne s'est pas chargée : ses liens d'affichage sont renouvelés (au plus une fois par minute). */
  photoNonChargee: () => void;
  /** Ouvre un avis enregistré en consultation (depuis le Journal ou la liste complète, qui est retenue pour le retour). */
  ouvrirAvisEnregistre: (id: string) => void;
  /** Referme un avis enregistré : retour à l'écran d'où il a été ouvert. */
  fermerAvisEnregistre: () => void;
  /** Tous les avis enregistrés (« Voir tout » du Journal). */
  goAvisTous: () => void;
  /** Supprime un avis enregistré et sa photo (§14). Rend false en cas d'échec — l'avis reste alors affiché. */
  supprimerAvisEnregistre: (id: string) => Promise<boolean>;
  backFromLegal: () => void;
  goLogin: () => void;
  /** Le retour de « Se connecter » : l'écran d'où l'on venait (loginRetour). */
  quitterConnexion: () => void;
  /**
   * Ouvre le questionnaire profil à une étape donnée, identifiée par sa clé
   * (ex. "taille") plutôt qu'un index numérique — le nombre et l'ordre des
   * étapes ne sont plus fixes depuis la Tâche 4 (étape Morphologie
   * conditionnée au genre), un index absolu deviendrait rapidement faux.
   * fromEdit : retour vers l'édition à la fin.
   */
  goProfileSetup: (stepKey?: string, fromEdit?: boolean, options?: { enchainer?: boolean; retour?: Screen }) => void;
  openAdd: () => void;
  openAddBag: () => void;
  /** Ouvre l'ajout pré-rempli sur une catégorie donnée, en mémorisant l'écran d'origine pour y revenir (recette 24/08/2026, tuile "Ajouter un/une..." de Créer un look) — jamais utilisé pour openAdd/startReplace/startEditItem, qui gardent leur repli habituel. */
  openAddForCategory: (cat: CategoryKey, options?: { laPhotoDecide?: boolean }) => void;
  /** Ouvre l'ajout d'une pièce au dressing et revient ensuite à l'écran courant (la valise invite à compléter le dressing). */
  openAddEtRevenir: () => void;
  /**
   * « Ajouter cette pièce à mon dressing » depuis un vêtement NON RECONNU
   * d'un avis de styliste (26/09/2026) : le formulaire d'ajout s'ouvre sur sa
   * catégorie, le nom repris de ce que la styliste a vu (« Sandales noir »),
   * modifiable. L'enregistrement ramène à l'avis, où la pièce peut être
   * associée.
   */
  ajouterPieceNonReconnue: (cat: CategoryKey, nom: string) => void;
  addBack: () => void;
  setAuthName: (v: string) => void;
  onbBack: () => void;
  onbNext: () => void;
  onbPasser: () => void;
  /** Ouvre un écran précis de l'introduction (points de progression cliquables, 04/11/2026). */
  onbAller: (etape: number) => void;
  /** `depuisFeuille` : ouverte depuis une feuille, la fiche est toujours la page entière (jamais une feuille sur une feuille). */
  openItem: (id: number, suggested?: boolean, depuisFeuille?: boolean) => void;
  /**
   * Ouvre le module "Comment porter cette pièce ?" — pour une pièce de la
   * capsule (suggested = true, valeur par défaut, comportement historique)
   * ou, depuis la refonte PieceScreen (recette 24/08/2026, CTA "Voir des
   * tenues avec cette pièce"), pour une pièce réelle du dressing
   * (suggested = false) — sans quoi activeSuggested resterait figé à true
   * au retour sur PieceScreen et l'afficherait à tort comme une suggestion.
   */
  /** `variations` : idées déjà calculées pour cette pièce (calculerIdeesTenues), reprises telles quelles à l'arrivée. */
  openItemOutfits: (id: number, suggested?: boolean, variations?: ItemOutfitVariation[]) => void;
  /** Affiche une combinaison choisie depuis ce module sur l'écran Tenue — jamais un enregistrement automatique comme portée. */
  viewItemOutfit: (ids: number[], occasion: OccasionKey) => void;
  openIdeeLook: (pivotId: number, variations: ItemOutfitVariation[], famille: FamilleLook | null, look: { ids: number[]; occasion: OccasionKey; numero: number }) => void;
  closeIdeeLook: () => void;
  enregistrerIdeeLook: (ids: number[], occasion: OccasionKey) => void;
  /** Le cœur d'une idée de look (01/11/2026) : l'enregistre dans « Mes looks », ou retire le look qui rassemble déjà exactement ces pièces. */
  basculerIdeeLook: (ids: number[], occasion: OccasionKey) => void;
  /**
   * Vote sur une suggestion de la capsule (02/11/2026, votesSuggestions.ts), ou le retire (`etat` null). Gardé sur l'appareil tout de
   * suite, puis envoyé au compte ; « rejetee », « possedee » et « remplacee » écartent aussi la pièce de la capsule. Résout à false si
   * le compte n'a pas pu l'enregistrer (le vote reste sur l'appareil et repart à la visite suivante).
   */
  voterSuggestion: (pieceId: number, etat: EtatSuggestion | null) => Promise<boolean>;
  /**
   * « Pas pour moi » (13/11/2026, pasPourMoi.ts) : retire la suggestion de la capsule pour la saison en cours, sans préférence durable ;
   * `retirer` la remet (« Annuler »). Le refus définitif reste « Ne plus me proposer cette pièce » (voterSuggestion « rejetee »).
   */
  pasPourMoi: (pieceId: number, retirer?: boolean) => void;
  removeActive: () => void;
  /**
   * Enregistre le choix de l'utilisatrice face à une suggestion de revente
   * du Journal (« Garder dans mon dressing » / « Mettre de côté pour
   * vendre », null pour revenir sur son choix). Ne retire JAMAIS la pièce
   * du dressing. Résout à false si l'écriture échoue — l'état local est
   * alors remis comme avant, pour ne pas afficher un choix qui disparaîtrait
   * au prochain chargement.
   */
  choisirRevente: (id: number, choix: ChoixRevente | null) => Promise<boolean>;
  /** Retire plusieurs pièces du dressing d'un coup (sélection multiple depuis "Mes pièces"). Les pièces suggérées ne passent jamais par ici. */
  removeItems: (ids: number[]) => void;
  /** Écarte une suggestion de la capsule par défaut. */
  dismissSuggested: (id: number) => void;
  /**
   * Ouvre l'ajout d'une pièce pour remplacer une suggestion ("J'ai déjà
   * ça") — préremplit le formulaire avec tout ce que Capsela connaît déjà
   * sur cette pièce catalogue (brief design 22/08/2026, "Comment porter
   * cette pièce" section 4 : ne jamais redemander une information déjà
   * disponible). Chaque champ reste modifiable normalement ensuite (mêmes
   * drapeaux *Touched que la détection par nom/photo).
   *
   * `retour` (25/09/2026, « Je possède déjà cette pièce » de l'écran
   * Capsule) : écran où revenir après l'enregistrement ou l'abandon. Omis,
   * le repli habituel s'applique — ItemOutfits et Pièce n'en changent pas.
   */
  startReplace: (item: Item, retour?: Screen) => void;
  /** Ouvre l'écran Ajouter en mode édition pour une pièce réelle du dressing ("Modifier les informations"/"Changer la photo", recette 24/08/2026) — préremplit tous les champs, saveItem met alors à jour cette ligne plutôt que d'en créer une nouvelle. */
  startEditItem: (item: Item) => void;
  /** « Mettre à plat » (pièce déjà importée) : demande la version mise à plat de la photo ; rend son URL signée, ou null (service absent, plafond, plan sans accès). Rien n'est remplacé. */
  proposerMiseAPlat: (id: number) => Promise<{ url: string } | { code: CodeMiseAPlat }>;
  /** Garde la version mise à plat : la photo de la pièce est remplacée, l'ancienne supprimée du stockage si plus rien ne la référence. */
  adopterPhotoMiseAPlat: (id: number, urlMiseAPlat: string) => void;
  /** Refuse la version mise à plat : le fichier généré est supprimé du stockage, la pièce garde sa photo. */
  ecarterPhotoMiseAPlat: (urlMiseAPlat: string) => void;
  setCatFilter: (k: CategoryKey | "all") => void;
  setAddName: (v: string) => void;
  setAddBrand: (v: string) => void;
  setAddCat: (k: CategoryKey) => void;
  setAddColor: (c: { name: string; hex: string }) => void;
  setAddSize: (v: string | null) => void;
  setAddPhoto: (url: string | null) => void;
  /** Retire la photo de l'ajout (11/10/2026) : retour à l'état initial, sans garder le nom ni les champs lus sur elle. */
  retirerPhotoAjout: () => void;
  /** Aperçu local immédiat puis upload réel vers Supabase Storage (bucket dressing-photos) — remplace addPhotoUrl par l'URL définitive une fois terminé. */
  uploadAddPhoto: (file: File) => void;
  /** Coche ou décoche une des quatre saisons (basculerSaison, saisons.ts) — la dernière restante reste cochée. */
  basculerAddSaison: (s: CapsuleSeason) => void;
  /** Choisit la longueur des manches ; rappeler la valeur active la retire (retour à « inconnue »). */
  setAddManches: (m: Manches) => void;
  /** Remet les manches lues par l'analyse de la photo (« Rétablir »). */
  retablirAddManches: () => void;
  /** Choisit le motif ; rappeler la valeur active la retire (retour à « inconnu »). Facultatif. */
  setAddMotif: (m: Motif) => void;
  /** Remet le motif lu par l'analyse de la photo (« Rétablir »). */
  retablirAddMotif: () => void;
  setAddLongueur: (l: Longueur) => void;
  retablirAddLongueur: () => void;
  setAddCouche: (c: Couche) => void;
  retablirAddCouche: () => void;
  /** Bascule l'occasion dans la sélection multiple. */
  setAddOccasion: (o: OccasionKey) => void;
  setAddShoeType: (t: ShoeType) => void;
  setAddMatiere: (m: Matiere | null) => void;
  setAddCoupe: (c: Coupe | null) => void;
  setAddSacType: (t: SacType) => void;
  setAddBijouType: (t: BijouType) => void;
  setAddAccessoireType: (t: AccessoireType) => void;
  setAddSubtype: (t: string) => void;
  saveItem: () => void;
  /** Ouvre « Importer une tenue » (même garde de limite que l'ajout d'une pièce). */
  openImporterTenue: () => void;
  /**
   * Ajoute UNE pièce issue d'une tenue importée (10/10/2026) : insère, puis pose saisons et manches comme saveItem. Rend la pièce créée, ou
   * null (base indisponible, limite gratuite atteinte). Les pièces sont ajoutées une à une par l'écran, qui montre la progression.
   */
  ajouterPieceImportee: (piece: Omit<Item, "id">) => Promise<Item | null>;
  /** Ferme le bandeau de diagnostic temporaire dressingError (correctif 22/08/2026). */
  dismissDressingError: () => void;
  /** Ferme la confirmation « Pièce ajoutée à ton dressing » (pieceAjoutee). */
  fermerPieceAjoutee: () => void;
  setOccasion: (o: OccasionKey) => void;
  /** Sous-choix affiché uniquement pour l'occasion "travail_formel" ; régénère la tenue. */
  setWorkMode: (m: WorkMode) => void;
  /** Sous-choix affiché uniquement pour l'occasion "voyage" ; régénère la tenue. */
  setTravelMode: (m: TravelMode) => void;
  dismissTravelTip: () => void;
  /** Sous-choix affiché uniquement pour l'occasion "date" ; seul déterminant de sa formalité, régénère la tenue. */
  setDateContext: (c: DateContext) => void;
  /** Saison parcourue sur l'écran Capsule uniquement ; n'affecte jamais la tenue du jour. */
  setCapsuleSeason: (s: CapsuleSeason) => void;
  /** Explore un style autre que celui du profil sur l'écran Capsule ("Explorer d'autres styles", recette 24/08/2026) — jamais persisté dans profile.styles, ne modifie jamais le style principal. */
  setExploredStyle: (id: StyleId) => void;
  /** Quitte le mode exploration ("Revenir à mon style"). */
  clearExploredStyle: () => void;
  /** Génère (ou régénère) la tenue du jour à partir de la capsule du style exploré, pour l'occasion/le sous-choix courants — jamais via wardrobePool/regen() standard (recette 24/08/2026, "Voir ma tenue" depuis Capsule, et "Autre tenue" pendant l'exploration). Sans effet si exploredStyleId est null. */
  viewExploredOutfit: () => void;
  /** Remplace une pièce de la tenue par une autre de la même famille. */
  swapPiece: (id: number, cat: CategoryKey) => void;
  /** Ajoute une pièce à l'affichage de la tenue du jour (recette 23/08/2026, "Ajouter à la tenue" des suggestions R-S13/R-S14) — aperçu de composition, jamais une acquisition ; sans effet si déjà présente. */
  addPieceToOutfit: (id: number) => void;
  /** Remplace une pièce de la tenue du jour par une autre, à sa place (01/11/2026, « touche de couleur » : un haut choisi remplace le haut). */
  remplacerDansTenue: (ancienId: number, nouvelId: number) => void;
  /** Annule un addPieceToOutfit (toast "Annuler", recette 23/08/2026) — retire une pièce de l'affichage de la tenue du jour ; sans effet si absente. */
  removePieceFromOutfit: (id: number) => void;
  /** Déclenche la génération du visuel d'une pièce du catalogue si elle n'en a pas encore (sans effet sinon). */
  requestCatalogImage: (itemId: number) => void;
  regenOutfit: () => void;
  /** Y a-t-il une tenue vraiment différente de celle du jour ? À demander avant de décompter un essai gratuit (23/12/2026). */
  autreTenueExiste: () => boolean;
  /** « Autre idée » d'une slide du carrousel qui ne porte pas la tenue du jour : une autre proposition pour SON occasion, sans rien écrire ([] : aucune vraiment différente). Cherchée AVANT de décompter l'essai gratuit (23/12/2026). */
  /** Remplace une pièce d'une proposition du carrousel (12/11/2026, RemplacementPiece) ; les autres pièces ne bougent pas. */
  remplacerDansProposition: (slide: SlideId, ancienId: number, nouvelId: number) => void;
  autreIdeeSlide: (slide: SlideId) => number[];
  /** Pose dans la carte la tenue qu'`autreIdeeSlide` a trouvée. */
  poserIdeeSlide: (slide: SlideId, ids: number[]) => void;
  /** Tire la slide suivante du carrousel de l'accueil (calcul paresseux, 17/10/2026). */
  etendreCarrousel: () => void;
  /** « Voir le look » d'une slide : ouvre Tenue sur CETTE tenue, son occasion présélectionnée ; la tenue du jour est rendue en quittant Tenue (AppState.consultation). `planId` : la slide est le plan appliqué. */
  consulterTenue: (ids: number[], occasion: OccasionKey, planId: string | null, evenement?: EvenementConsulte | null) => void;
  dismissOutfitSuggestion: (key: string) => void;
  /**
   * Valide la tenue du jour comme portée. `sauf` : des pièces de la tenue à NE PAS compter comme portées — le manteau montré à part
   * dans « Pour l'extérieur » (04/11/2026, coucheExterieure.ts), facultatif tant qu'on ne choisit pas de le porter.
   */
  wearOutfitToday: (sauf?: number[]) => void;
  /**
   * « Porter cette tenue » d'une slide de l'accueil (17/11/2026) : la tenue du jour suit wearOutfitToday ; une proposition entre au
   * Journal telle quelle, sans devenir la tenue du jour. Une seule tenue portée par jour. `sauf` : comme pour wearOutfitToday.
   */
  porterCesPieces: (ids: number[], occasion: OccasionKey, sauf?: number[]) => void;
  /** Défait la dernière tenue portée aujourd'hui (« Annuler » du message de confirmation, 17/11/2026). */
  annulerPorteeDuJour: () => void;
  wearPieceToday: (id: number) => void;
  wearActiveToday: () => void;
  correctPiece: (id: number) => void;
  correctActive: () => void;
  /**
   * Fait de ces pièces la tenue du jour, à valider sur l'écran Tenue. Par
   * défaut, ouvre cet écran ; `rester` garde l'écran courant (« Porter
   * aujourd'hui » d'un avis de styliste, qui confirme sur place).
   */
  reWear: (ids: number[], options?: { rester?: boolean }) => void;
  /** Sans argument : la tenue du jour. Avec : une tenue planifiée (cf. AppState.avisSource). */
  openOpinionShare: (source?: AppState["avisSource"]) => void;
  closeOpinionShare: () => void;
  /** Planifier a rouvert le plan au retour du partage. */
  oublierPlanARouvrir: () => void;
  /** Ouvre Planifier sur le look adapté à la météo (cf. AppState.planAAdapter) ; `depuis` : l'écran où revenir. */
  adapterPlan: (plan: TenuePlanifiee, ids: number[], notes: string[], depuis: "home" | "tenues" | "calendrier") => void;
  oublierPlanAAdapter: () => void;
  /** Ouvre Planifier avec cette composition déjà faite (avis de styliste), pour demain ou une date à choisir. */
  planifierComposition: (ids: number[], demain: boolean, options?: { jour?: number | null; occasion?: OccasionKey | null }) => void;
  /** Planifier a repris la composition. */
  oublierPlanComposition: () => void;
  /** Remplace la liste des tenues planifiées (Planifier : chargement, ajout, retrait). */
  setTenuesPlanifiees: (maj: (l: TenuePlanifiee[]) => TenuePlanifiee[]) => void;
  /** Ouvre le détail d'une tenue planifiée depuis l'Accueil ou Tenue ; le retour y ramène. */
  ouvrirPlan: (t: TenuePlanifiee, depuis: "home" | "tenues" | "calendrier") => void;
  /** Ouvre le calendrier des tenues (icône du bandeau d'accueil). */
  goCalendrier: () => void;
  /** Ouvre Planifier depuis le calendrier avec la date choisie (décalage ≥ 1 : aujourd'hui, le Calendrier mène à la tenue du jour ; Planifier propose aujourd'hui depuis son propre calendrier, 04/11/2026). */
  planifierPour: (decalage: number) => void;
  /** Quitte la tenue planifiée du jour pour la proposition de Capsela (le plan est écarté ce jour-là). */
  voirAutreProposition: () => void;
  /** Ouvre Planifier depuis Tenue avec la date du jour consulté déjà choisie. */
  planifierLeJour: (decalage: number) => void;
  /** Planifier a repris la date préremplie. */
  oublierPlanJour: () => void;
  /** Quitte Planifier vers l'écran d'où il a été ouvert (planRetour). */
  quitterPlanifier: () => void;
  /** Le hub de Planifier s'est affiché : le retour vers l'Accueil ou Tenue ne vaut plus. */
  oublierPlanRetour: () => void;

  /** seedId : préremplit lookDraftIds avec cette pièce (recette 24/08/2026, PieceScreen "Ajouter à un look → Créer un nouveau look") — jamais renseigné hors de ce parcours. */
  goCreateLook: (seedId?: number) => void;
  cancelCreateLook: () => void;
  toggleLookDraftPiece: (id: number) => void;
  setLookDraftName: (v: string) => void;
  setLookDraftOccasion: (o: OccasionKey) => void;
  setLookDraftSaison: (saison: CapsuleSeason) => void;
  /** Bascule : repasser l'intention active la retire. */
  setLookDraftHumeur: (h: Humeur) => void;
  dismissLookDraftSuggestion: (key: string) => void;
  /** Avis rapide sur la tenue du jour — repasser le même verdict le retire. */
  /** `sauf` : le manteau montré à part (« Pour l'extérieur », 04/11/2026) n'entre pas dans le look enregistré par « J'adore ». */
  setOutfitFeedback: (verdict: Verdict, sauf?: number[]) => void;
  /**
   * Enregistre le look en création. Ne rend « ok » qu'une fois la ligne écrite (15/10/2026 : avant, l'écran revenait au Dressing
   * avant la réponse de la base, et un échec perdait le brouillon) ; « erreur » garde le brouillon intact, « refuse » quand les
   * règles l'interdisent (moins de 2 pièces, R-B9).
   */
  saveLook: () => Promise<"ok" | "erreur" | "refuse">;
  /** Enregistre (ou retire) la tenue du jour dans Mes looks ; `sauf` comme pour wearOutfitToday : le manteau à part n'y entre pas. */
  toggleSaveOutfitLook: (sauf?: number[]) => void;
  /**
   * Renomme un look (20/11/2026, détail d'un look). Le nom change à l'écran aussitôt ; si le compte refuse, il revient à l'ancien et la
   * promesse rend false (l'écran le dit).
   */
  renommerLook: (id: string, nom: string) => Promise<boolean>;
  openLook: (id: string) => void;
  closeLookDetail: () => void;
  deleteActiveLook: () => void;
  wearLookToday: (id: string) => void;
  /** Ajoute une pièce du dressing réel à un look existant (recette 24/08/2026, PieceScreen "Ajouter à un look") — persistance best-effort, jamais bloquant. */
  addPieceToLook: (lookId: string, pieceId: number) => void;
}

interface CapselaContextValue {
  state: AppState;
  weather: Weather;
  /** Ville affichée : position géolocalisée en direct si disponible, sinon la dernière position connue, sinon la ville de profil. */
  geoCity: City;
  /** true tant que la géolocalisation est en cours — aucune ville ne doit être affichée comme "courante" pendant ce délai. */
  geoLoading: boolean;
  /** true si geoCity reflète une position géolocalisée en direct (pas un fallback à signaler comme tel). */
  geoIsLive: boolean;
  /** D'où vient geoCity : position en direct, météo réelle de la ville du profil, dernière position connue, ou valeurs par défaut (cf. choisirMeteo). */
  sourceMeteo: SourceMeteo;
  /** Le pays dont les fériés et les fêtes s'appliquent (feriesEtFetes.ts) ; null : aucun calendrier connu. */
  paysCalendrier: PaysDuCalendrier | null;
  /** La météo de la ville tarde (plus de 4 s) : la tenue est composée sur le repli de saison, la réponse est encore attendue. */
  meteoEnRetard: boolean;
  /** La prévision de la ville de la météo (environ 9 jours, MET Norway) ; null tant qu'elle n'a pas répondu (04/12/2026, FeuillePrevisions). */
  previsionVille: Prevision | null;
  /** Météo du jour consulté — celle que la tenue reçoit ; `weather` aujourd'hui (cf. docs/navigation-par-date.md). */
  meteoDuJour: Weather;
  /**
   * La prévision de la ville de l'accueil pour le MOMENT du jour consulté (« Soirée », « Matin »…), ou null quand elle n'est pas connue ou que
   * le moment est passé. Pour juger un plan SANS lieu (12/10/2026) : jamais la météo actuelle ni les valeurs par défaut présentées comme celles
   * du jour de l'événement.
   */
  meteoPourMoment: (moment: MomentJournee) => MeteoMoment | null;
  /** Le jour consulté : sa date, sa prévision (null si aucune), et l'attente de celle-ci. */
  jourConsulte: {
    decalage: number;
    date: Date;
    meteoPrevue: { temp: number; label: string } | null;
    amplitude: { min: number; max: number } | null;
    previsionEnChargement: boolean;
    /** La minimale prévue du jour consulté (6 h – 24 h ; aujourd'hui, à partir de maintenant), ou null sans prévision — coucheExterieure.ts. */
    minDuJour: number | null;
  };
  /** Capsule par défaut personnalisée (suggestions du catalogue). */
  defaultCapsule: Item[];
  /** Pool actif : le dressing réel s'il contient des pièces, sinon la capsule par défaut. */
  wardrobePool: Item[];
  /** La valise du séjour en cours le jour consulté, et ses looks de ce jour (valiseDuJour.ts) ; null hors séjour. */
  valiseConsultee: ValiseDuJourConsulte | null;
  /** Source des suggestions — vestiaire universel (Supabase) si disponible, sinon le catalogue statique de secours. Utilisé par l'écran Capsule pour recalculer une capsule sur une saison différente de la saison courante. */
  vestiairePool: CatalogItem[];
  /**
   * Le vrai catalogue (vestiaire_universel) est chargé (20/11/2026) — toujours vrai en mode démo. Faux tant qu'il charge, ou s'il n'a pas
   * pu l'être : vestiairePool est alors le catalogue statique de secours, dont les ids n'existent pas dans le compte. Ce qui s'ENREGISTRE
   * avec des pièces du catalogue (une valise) l'attend, comme la première tenue du jour (recette du 26/09/2026).
   */
  catalogueDisponible: boolean;
  /**
   * true une fois les pièces, l'historique et les looks chargés.
   *
   * Exposé le 23/09/2026 pour l'état de chargement du Dressing : le drapeau
   * existait déjà en interne, mais l'écran ne pouvait pas distinguer « pas
   * encore chargé » de « dressing vide » — une utilisatrice qui a des pièces
   * voyait donc l'empty state le temps du fetch, avec son « Ajoute ta
   * première pièce ». Aucun comportement de chargement n'est modifié : la
   * valeur est seulement rendue lisible.
   */
  dressingLoaded: boolean;
  /**
   * Droit Premium. Dans le store et non dans un écran : le Dressing en a
   * besoin pour son compteur et son bouton d'ajout, le store lui-même pour
   * refuser une pièce de trop, et la page Premium pour se situer. Trois
   * lecteurs, donc une seule source.
   *
   * "inconnu" tant que la vérification n'a pas eu lieu OU n'a pas pu aboutir
   * — et dans cet état AUCUNE limite ne s'applique (cf. premium.ts).
   */
  etatPremium: EtatPremium;
  /**
   * Session de l'Avis de styliste (arbitrage du 25/09/2026, point 16) :
   * photo préparée, état de l'analyse, résultat. Dans le store et non dans
   * l'écran pour qu'une analyse lancée continue si l'on quitte l'écran, et
   * soit retrouvée — en cours, réussie ou échouée — en y revenant. EN MÉMOIRE
   * SEULEMENT : rien n'est persisté, tout disparaît à la fermeture de l'app.
   */
  avisStyliste: SessionAvisStyliste;
  /**
   * Avis enregistrés dans le Journal (migration 0036) — null tant qu'ils
   * n'ont pas été chargés (au premier affichage du Journal). Liste vide
   * avant la migration : la section reste masquée.
   */
  avisEnregistres: AvisEnregistre[] | null;
  /** Avis enregistré ouvert en consultation. */
  avisEnregistreActif: AvisEnregistre | null;
  /** Les votes sur les suggestions de la capsule (votesSuggestions.ts) : aimée, rejetée, possédée, remplacée. */
  votesSuggestions: TableVotes;
  actions: Actions;
}

/**
 * Photos personnelles devenues orphelines par le retrait de pièces
 * (09/09/2026, signalé) : jusqu'ici le fichier restait dans le bucket pour
 * toujours, sans plus rien pour le désigner — invisible, mais comptant dans
 * le quota de stockage.
 *
 * Deux garde-fous, et ils comptent autant que la suppression elle-même.
 * `dressingPhotoPath` écarte tout ce qui n'est pas une photo personnelle :
 * `startEditItem` retombe sur l'image de catalogue quand la pièce n'a pas de
 * photo propre, et ce visuel est PARTAGÉ par toutes les utilisatrices — le
 * supprimer le casserait pour tout le monde. Et une URL encore référencée
 * par une pièce conservée n'est jamais supprimée : deux pièces peuvent
 * pointer le même fichier.
 */
function photosDevenuesOrphelines(retirees: Item[], conservees: Item[]): string[] {
  // Comparaison par CHEMIN, pas par URL : deux URL signées d'un même fichier
  // diffèrent par leur jeton (bucket privé, 30/09/2026).
  const encoreUtilisees = new Set(conservees.map((it) => dressingPhotoPath(it.photoUrl)).filter(Boolean));
  const chemins = new Set<string>();
  for (const it of retirees) {
    const chemin = dressingPhotoPath(it.photoUrl);
    if (chemin && !encoreUtilisees.has(chemin)) chemins.add(chemin);
  }
  return [...chemins];
}

const CapselaContext = createContext<CapselaContextValue | null>(null);

/**
 * Retrouve une pièce par id dans un pool, puis dans le catalogue (pour
 * l'historique). `fallback` doit être le vestiaire vivant (vestiairePool),
 * pas la constante CATALOG : celle-ci n'est que le catalogue statique de
 * secours, remplacé par les lignes vestiaire_universel dès qu'elles sont
 * chargées. S'en tenir à CATALOG faisait échouer la résolution de toute
 * pièce catalogue chargée dynamiquement (ids 100000+) — notamment celles
 * d'une capsule de style exploré. CATALOG reste le défaut pour les appels
 * hors provider, où le vestiaire vivant n'est pas accessible.
 */
/** Les écrans d'onglet : y arriver met fin à une consultation (carrousel de l'accueil). */
const ECRANS_ONGLETS: Screen[] = ["home", "wardrobe", "capsule", "planifier", "history", "calendrier"];

export function findPiece(pool: Item[], id: number, fallback: Item[] = CATALOG): Item | undefined {
  return pool.find((i) => i.id === id) ?? fallback.find((i) => i.id === id);
}

/**
 * Les champs que l'analyse d'une photo a REMPLIS (jamais ceux que la personne a choisis elle-même : drapeaux *Touched) sont vidés quand la
 * photo change ou part : une nouvelle image ne garde pas silencieusement les manches, le motif, les saisons lues ou le nom de l'ancienne
 * (11/10/2026). `effacerNom` : le nom aussi, même saisi — le retrait de la photo ramène l'écran à son état initial.
 */
function sansLecturePrecedente(s: AppState, effacerNom: boolean): Partial<AppState> {
  return {
    addManches: s.addManchesTouched ? s.addManches : null,
    addManchesIA: null,
    addMotif: s.addMotifTouched ? s.addMotif : null,
    addMotifIA: null,
    addLongueur: s.addLongueurTouched ? s.addLongueur : null,
    addLongueurIA: null,
    addCouche: s.addCoucheTouched ? s.addCouche : null,
    addCoucheIA: null,
    ...(s.addSaisonsLues ? { addSaisons: null, addSaisonsLues: false } : {}),
    ...(effacerNom || !s.addNameTouched ? { addName: "", addNameTouched: false } : {}),
  };
}

/** Délai maximal de la position et de sa météo avant le repli sur la ville du profil (19/10/2026). */
const DELAI_POSITION_MS = 10_000;

export function CapselaProvider({ children }: { children: React.ReactNode }) {
  const { profile, ready, userId } = useAuth();
  const [etat, setState] = useState<AppState>(buildInitialState);
  const [vestiairePool, setVestiairePool] = useState<CatalogItem[]>(CATALOG);
  // LES PIÈCES SANS PHOTO, ILLUSTRÉES (22/12/2026, illustrations.ts) : dès l'état, pour que tout ce qui en découle (tenues, planches, valise)
  // montre la même image. `setState` travaille sur l'état d'origine : l'illustration est recalculée, jamais gardée comme une donnée.
  const itemsIllustres = useMemo(() => avecIllustrations(etat.items, vestiairePool, profile.gender), [etat.items, vestiairePool, profile.gender]);
  const state = useMemo(() => (itemsIllustres === etat.items ? etat : { ...etat, items: itemsIllustres }), [etat, itemsIllustres]);
  const stateRef = useRef(state);
  /** « id|pièces » du dernier plan appliqué comme tenue du jour — pour ne pas défaire les retouches de la personne (doitAppliquerPlan). */
  const planAppliqueCleRef = useRef<string | null>(null);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Garde-fou exploration de style (recette 24/08/2026) : un style exploré
  // devient invalide si le profil change de genre (styles exposés différents)
  // ou si l'un des styles du profil devient lui-même ce style exploré — jamais
  // laissé actif par erreur après un changement de profil fait ailleurs
  // (ProfileSetupScreen/ProfileEditScreen, hors de ce store). Ajustement
  // pendant le rendu (pattern React officiel, pas un effet) : évite un aller-
  // retour de rendu inutile pour une simple invalidation dérivée du profil.
  const profileStyleKey = `${profile.gender ?? ""}|${profile.styles.join(",")}`;
  const [lastProfileStyleKey, setLastProfileStyleKey] = useState(profileStyleKey);
  if (profileStyleKey !== lastProfileStyleKey) {
    setLastProfileStyleKey(profileStyleKey);
    if (state.exploredStyleId) {
      const stillValid = !profile.styles.includes(state.exploredStyleId) && exposedStyleIds(profile.gender).includes(state.exploredStyleId);
      if (!stillValid) setState((s) => ({ ...s, exploredStyleId: null }));
    }
  }

  // Bandeau de diagnostic temporaire (correctif 22/08/2026, signalé : pièces
  // ajoutées au dressing non conservées, silencieusement jusqu'ici) — logue
  // en console ET affiche le message dans l'UI, utile sur mobile où la
  // console développeur n'est pas accessible. À retirer une fois la cause
  // du problème de persistance identifiée et corrigée.
  const reportDressingError = (context: string, err: unknown) => {
    // La cause technique reste dans la console ; l'écran dit ce qui n'a pas marché, en clair (11/12/2026, messageErreur.ts).
    console.error("[dressing] échec " + context, err);
    setState((s) => ({ ...s, dressingError: messageErreurDressing(context, err) }));
  };

  // Dressing réel + historique (Supabase) — remplace le state []/[] initial
  // dès que la session est prête. En mode démo (ou déconnecté), rien à
  // charger : le state en mémoire reste la seule source, comme aujourd'hui.
  // dressingLoaded gate l'effet "première tenue" ci-dessous : sans ça, la
  // toute première génération se ferait sur un wardrobePool vide alors que
  // des pièces existent en base, le temps que la requête réponde.
  const [dressingLoaded, setDressingLoaded] = useState(false);
  const [etatPremium, setEtatPremium] = useState<EtatPremium>("inconnu");
  /* Comme poolRef/weatherRef : saveItem lit stateRef.current et non le rendu
     courant, il lui faut donc une référence et pas la valeur capturée. */
  const etatPremiumRef = useRef<EtatPremium>("inconnu");
  const [avisStyliste, setAvisStyliste] = useState<SessionAvisStyliste>({ photo: null, analyse: { etat: "inactive" }, enregistrement: "aucun" });
  const avisStylisteRef = useRef(avisStyliste);
  useEffect(() => {
    avisStylisteRef.current = avisStyliste;
  }, [avisStyliste]);
  /* Jeton de la session en cours : une réponse qui arrive après un
     changement de photo (ou « Nouvelle analyse ») est ignorée. */
  const jetonAvisRef = useRef(0);
  /* Posé de façon synchrone au clic : deux clics rapprochés n'envoient
     qu'une analyse, même avant le rendu suivant. */
  const analyseAvisEnCoursRef = useRef(false);
  const [avisEnregistres, setAvisEnregistres] = useState<AvisEnregistre[] | null>(null);
  // Quand la liste a été lue (et ses photos signées) : relue à l'affichage du Journal une fois trop vieille (05/11/2026).
  const avisChargesLeRef = useRef(0);
  // Quand les photos du dressing ont été signées (lecture du dressing, puis chaque renouvellement) : cf. rafraichirPhotos.
  const photosSigneesLeRef = useRef(0);
  const [avisEnregistreActifId, setAvisEnregistreActifId] = useState<string | null>(null);
  const [avisEnregistreRetour, setAvisEnregistreRetour] = useState<Screen>("history");
  const avisEnregistreActif = avisEnregistres?.find((a) => a.id === avisEnregistreActifId) ?? null;
  /** Numéro de la dernière écriture de reconnaissance : seule sa réponse fait foi. */
  const ecritureReconnaissanceRef = useRef(0);
  /**
   * Reporte la reconnaissance actuelle sur l'avis enregistré — sans effet
   * tant qu'il ne l'est pas (l'enregistrement la reportera à son tour). Deux
   * corrections rapides : la dernière écriture seule décide de l'état affiché.
   */
  const synchroniserReconnaissance = () => {
    const session = avisStylisteRef.current;
    if (session.analyse.etat !== "reussie" || !session.avisEnregistreId) return;
    const numero = ++ecritureReconnaissanceRef.current;
    const jeton = jetonAvisRef.current;
    const avisId = session.avisEnregistreId;
    const reconnaissance = session.analyse.reconnaissance;
    avisStylisteRef.current = { ...session, reconnaissanceJournal: "en_cours" };
    setAvisStyliste(avisStylisteRef.current);
    void enregistrerReconnaissanceAvis(avisId, reconnaissance).then((ok) => {
      if (numero !== ecritureReconnaissanceRef.current || jeton !== jetonAvisRef.current) return;
      if (ok) setAvisEnregistres((l) => (l ? l.map((a) => (a.id === avisId ? { ...a, reconnaissance } : a)) : l));
      avisStylisteRef.current = { ...avisStylisteRef.current, reconnaissanceJournal: ok ? "faite" : "echec" };
      setAvisStyliste(avisStylisteRef.current);
    });
  };
  useEffect(() => {
    etatPremiumRef.current = etatPremium;
  }, [etatPremium]);
  // Le dressing d'exemple de la vitrine (captures des stores, vitrine.ts), selon le genre du profil de démo. Hors vitrine : rien.
  useEffect(() => {
    if (!estVitrine || !ready) return;
    let annule = false;
    void donneesVitrine().then((d) => !annule && d && setState((s) => ({ ...s, items: d.dressing[profile.gender === "homme" ? "homme" : "femme"] })));
    return () => {
      annule = true;
    };
  }, [ready, profile.gender]);
  useEffect(() => {
    if (!ready) return;
    // Simulation du statut Premium : développement uniquement (null en
    // production, cf. simulationPremium.ts) — elle prime sur la base, y
    // compris en mode démo, pour parcourir chaque cas d'accès.
    // La condition sur NODE_ENV est écrite ICI, en constante, et pas seulement
    // dans lireProfilSimule : Next la remplace par "production" au build, le
    // minifieur réduit `simule` à null et retire tout le code de simulation du
    // bundle (vérifié le 25/09/2026 : plus aucune chaîne de simulation dans out/).
    const simule = process.env.NODE_ENV !== "production" ? lireProfilSimule() : null;
    if (!isSupabaseConfigured || !userId) {
      /* eslint-disable react-hooks/set-state-in-effect */
      if (simule) setEtatPremium(etatSimule(simule));
      setDressingLoaded(true);
      /* eslint-enable react-hooks/set-state-in-effect */
      return;
    }
    let cancelled = false;
    Promise.all([
      fetchDressingItems(userId),
      fetchOutfitHistory(userId),
      fetchSavedLooks(userId),
      // Les tenues planifiées : l'Accueil et Tenue rappellent celles du jour
      // consulté. La lecture ne jette jamais (rend [] en cas d'échec).
      fetchTenuesPlanifiees(userId),
      // Les avis du jour sont chargés en bloc : la tenue n'est pas encore
      // générée ici, donc on ne peut pas cibler la sienne. Un échec ne doit
      // PAS priver l'utilisatrice de son dressing — l'avis est accessoire,
      // le dressing ne l'est pas.
      fetchOutfitFeedbackDuJour(userId).catch((err) => {
        reportDressingError("fetchOutfitFeedbackDuJour", err);
        return [];
      }),
      // Le droit Premium ne jette jamais : il rend "inconnu" quand il ne sait
      // pas, et cet état n'applique aucune limite. Un échec ici ne doit pas
      // enfermer quelqu'un hors de son propre dressing.
      fetchEtatPremium(userId),
    ]).then(([items, history, savedLooks, tenuesPlanifiees, avis, premium]) => {
      if (cancelled) return;
      setEtatPremium(simule ? etatSimule(simule) : premium);
      setState((s) => ({
        ...s,
        items,
        history,
        savedLooks,
        tenuesPlanifiees,
        outfitFeedbackDuJour: avis.map((a) => ({ jour: a.jour, pieceIds: a.piece_ids, verdict: a.verdict })),
      }));
      photosSigneesLeRef.current = Date.now();
      setDressingLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [ready, userId]);

  /*
   * LES PHOTOS IMPORTÉES RESTENT VISIBLES TANT QU'ELLES NE SONT PAS SUPPRIMÉES (05/11/2026, demandé). Photos du dressing et des
   * avis sont privées : l'app les affiche par des URL signées, qui expirent (24 h). L'application, elle, reste ouverte des jours
   * en arrière-plan. Au retour dans l'app et toutes les 30 minutes, les URL trop vieilles sont donc renouvelées — sans relire le
   * dressing ni rien changer d'autre : seule l'adresse d'affichage d'une photo inchangée est remplacée.
   */
  const rafraichirPhotos = useCallback(
    (force = false) => {
      if (!isSupabaseConfigured || !userId) return;
      const maintenant = Date.now();
      if (photosSigneesLeRef.current > 0 && (force || maintenant - photosSigneesLeRef.current > PHOTOS_A_RESIGNER_APRES_MS)) {
        photosSigneesLeRef.current = maintenant;
        void signerPhotosDressing(stateRef.current.items).then((signees) => {
          const neuves = new Map(signees.map((it) => [it.id, it.photoUrl]));
          setState((s) => ({
            ...s,
            items: s.items.map((it) => {
              const neuve = neuves.get(it.id);
              // Seulement si la pièce a gardé la même photo pendant la signature.
              return neuve && neuve !== it.photoUrl && dressingPhotoPath(neuve) === dressingPhotoPath(it.photoUrl) ? { ...it, photoUrl: neuve } : it;
            }),
          }));
        });
      }
      if (avisChargesLeRef.current > 0 && (force || maintenant - avisChargesLeRef.current > AVIS_A_RELIRE_APRES_MS)) {
        avisChargesLeRef.current = maintenant;
        void listerAvis(userId).then(setAvisEnregistres);
      }
    },
    [userId]
  );
  useEffect(() => {
    const auRetour = () => {
      if (document.visibilityState === "visible") rafraichirPhotos();
    };
    document.addEventListener("visibilitychange", auRetour);
    const minuteur = window.setInterval(auRetour, 30 * 60 * 1000);
    return () => {
      document.removeEventListener("visibilitychange", auRetour);
      window.clearInterval(minuteur);
    };
  }, [rafraichirPhotos]);
  // Une photo qui ne se charge pas (lien expiré malgré tout) : un renouvellement forcé, au plus une fois par minute.
  const dernierForcageRef = useRef(0);

  /*
   * LES VALISES (27/09/2026) : celles de l'appareil d'abord, celles du
   * compte ensuite, qui l'emportent. Une valise locale pas encore acceptée
   * par le compte (hors ligne, ou avant la migration) reste dans la liste.
   */
  const minuteursValise = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const fileValises = useRef<Promise<void>>(Promise.resolve());
  /** Identifiant local → identifiant du compte, une fois la valise insérée. */
  const idsValisesCompte = useRef(new Map<string, string>());
  useEffect(() => {
    if (!ready) return;
    const locales = lireValisesLocales(userId);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState((s) => ({ ...s, valises: locales }));
    if (!userId) return;
    let annule = false;
    fetchValises(userId).then((duCompte) => {
      if (annule || !duCompte) return;
      const liste = fusionnerValises(duCompte, locales);
      garderValisesLocales(userId, liste);
      setState((s) => ({ ...s, valises: liste }));
    });
    return () => {
      annule = true;
    };
  }, [ready, userId]);

  // Dernière position géolocalisée avec succès, si une existe (survit aux
  // rechargements) — lue une seule fois après montage, jamais pendant le
  // rendu initial (mismatch d'hydratation, cf. auth.tsx).
  const [lastKnownCity, setLastKnownCity] = useState<City | null>(null);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LAST_KNOWN_CITY_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setLastKnownCity(JSON.parse(raw) as City);
    } catch {
      // stockage indisponible : pas de dernière position connue, on retombe sur la ville de profil.
    }
  }, []);

  // Géolocalisation en direct (OpenWeatherMap) quand "géolocalisation" +
  // "météo de ma position" sont activées (profile.prefs, écran "Localisation
  // & météo") — statut explicite (pas seulement liveWeather nullable) pour
  // distinguer "en cours" de "abandonnée sans résultat" : la ville et la
  // météo affichées ne doivent jamais rester sur une ancienne valeur pendant
  // que la vraie position se charge (recette 17/08/2026 "Règle de
  // géolocalisation sur la page Tenue du jour").
  const [liveWeather, setLiveWeather] = useState<City | null>(null);
  /** La position de l'appareil (24/11/2026) : seulement pour savoir si l'on est à la destination de la valise du jour (valiseDuJour.ts). */
  const [positionActuelle, setPositionActuelle] = useState<{ lat: number; lon: number } | null>(null);
  const [geoStatus, setGeoStatus] = useState<"disabled" | "loading" | "success" | "failed">("disabled");
  useEffect(() => {
    let cancelled = false;
    if (!profile.prefs.geoConsent || !profile.prefs.weatherFromGeo) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLiveWeather(null);
      setGeoStatus("disabled");
      return;
    }
    setGeoStatus("loading");
    (async () => {
      // 10 s au plus pour la position ET sa météo (19/10/2026) : le délai de getCurrentPosition ne court qu'une fois l'autorisation
      // donnée — une demande restée sans réponse, ou un service météo lent, bloquait la tenue du jour sur « Localisation… ». Passé ce
      // délai, échec : la ville du profil prend le relais, comme pour un refus.
      const w = await Promise.race([
        (async () => {
          const pos = await getBrowserPosition();
          if (pos && !cancelled) setPositionActuelle({ lat: pos.coords.latitude, lon: pos.coords.longitude });
          return pos ? await fetchWeatherByCoords(pos.coords.latitude, pos.coords.longitude) : null;
        })(),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), DELAI_POSITION_MS)),
      ]);
      if (cancelled) return;
      if (w) {
        setLiveWeather(w);
        setLastKnownCity(w);
        setGeoStatus("success");
        try {
          localStorage.setItem(LAST_KNOWN_CITY_KEY, JSON.stringify(w));
        } catch {
          // stockage indisponible : la position ne sera pas retrouvée hors ligne la prochaine fois, sans impact ici.
        }
      } else {
        setGeoStatus("failed");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [profile.prefs.geoConsent, profile.prefs.weatherFromGeo]);

  // En cours : aucune ville affichée tant que la vraie position n'est pas
  // connue (jamais une ancienne ville affichée comme si elle était la
  // position courante). Résolu (succès, échec ou géoloc désactivée) : ville
  // en direct, sinon dernière position connue, sinon la ville de profil —
  // geoIsLive distingue ce cas pour l'indiquer clairement à l'écran.
  // MÉTÉO RÉELLE DE LA VILLE DU PROFIL (correctif du 25/09/2026). Elle
  // n'était jamais demandée : le repli était une entrée de CITIES, à
  // température écrite en dur. Demandée à chaque changement de ville, une
  // fois le profil chargé (sinon on interrogerait la ville par défaut avant
  // la vraie).
  const [meteoVille, setMeteoVille] = useState<City | null>(null);
  const [villeStatus, setVilleStatus] = useState<"loading" | "done">("loading");
  // La demande de météo de la ville encore sans réponse, au-delà des 4 s d'attente : l'accueil montre un spinner (03/12/2026).
  const [villeEnCours, setVilleEnCours] = useState(false);
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    if ((!isSupabaseConfigured && !estVitrine) || !profile.city.trim()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMeteoVille(null);
      setVilleStatus("done");
      return;
    }
    setVilleStatus("loading");
    setVilleEnCours(true);
    // 4 s au plus : la tenue attend cette réponse quand aucune position
    // n'est disponible (cf. geoLoading) — un service lent ne doit pas la
    // bloquer. Passé ce délai, repli annoncé comme tel à l'écran.
    // LA RÉPONSE TARDIVE N'EST PLUS PERDUE (03/12/2026, signalé : « pourquoi lorsque je me connecte j'ai 24 degrés à Paris », max 10° et
    // min 6° affichés dessous). À la connexion, la fonction météo répondait après les 4 s : la réponse était jetée et la journée restait
    // sur les valeurs par défaut. Elle remplace désormais le repli dès qu'elle arrive ; la tenue est alors recomposée (villeTenue).
    const demande = fetchWeatherByCity(profile.city);
    Promise.race([demande, new Promise<null>((resolve) => setTimeout(() => resolve(null), 4000))]).then((w) => {
      if (cancelled) return;
      setMeteoVille(w);
      setVilleStatus("done");
    });
    void demande.then((w) => {
      if (cancelled) return;
      if (w) setMeteoVille(w);
      setVilleEnCours(false);
    });
    return () => {
      cancelled = true;
    };
  }, [ready, profile.city]);

  const geoIsLive = geoStatus === "success";
  // En attente tant que la position se cherche, OU tant que la météo de la
  // ville se cherche alors qu'aucune position n'est là pour la remplacer :
  // la tenue n'est jamais composée sur des valeurs par défaut puis changée
  // sous les yeux quand la vraie météo arrive.
  const geoLoading = geoStatus === "loading" || (!liveWeather && villeStatus === "loading");
  const { city: geoCity, source: sourceMeteo } = choisirMeteo({
    live: liveWeather,
    ville: meteoVille,
    derniere: lastKnownCity,
    geoActive: profile.prefs.geoConsent && profile.prefs.weatherFromGeo,
    villeProfil: profile.city,
    defauts: CITIES,
    tempDeSaison: temperatureDeSaison(currentSeasonKey()),
  });
  // LE PAYS DU CALENDRIER (25/12/2026, feriesEtFetes.ts) : celui de la ville de la météo, sinon la région de l'appareil. Ses fériés et
  // ses fêtes entrent dans l'occasion par défaut d'une date et dans le carrousel de l'accueil (« Pour Noël »).
  const paysCalendrier = paysDuCalendrier(geoCity.country, sourceMeteo === "defaut", typeof navigator === "undefined" ? null : navigator.language);
  // La capsule par défaut (defaultCapsule ci-dessous) est composée pour la
  // saison CALENDAIRE courante (currentSeasonKey(), ex. "Été" en août),
  // volontairement indépendante de la météo réelle du jour — décidé, cf. son
  // commentaire plus bas. Filtrer ensuite ses pièces avec seulement le bucket
  // météo réel (weather.seasons) revenait donc à écarter une bonne partie de
  // cette même capsule dès que la météo du jour sort de sa saison calendaire
  // (ex. 15° et nuageux en plein août) — jusqu'à vider entièrement le pool
  // vêtement pour certaines occasions, malgré une capsule par ailleurs bien
  // fournie (signalé 23/08/2026). weather.seasons inclut donc aussi le bucket
  // de la saison calendaire : la température précise (meteoMinTemp/
  // meteoMaxTemp, cf. applyTempFilter dans logic.ts) reste le filtre fin qui
  // protège contre une pièce réellement inadaptée (ex. un short par 5°) —
  // ce bucket grossier n'est qu'un premier tri, pas la protection météo réelle.
  const weather: Weather = useMemo(
    () => weatherForDay(geoCity.temp, geoCity.label, currentSeasonKey(), CHALEUR_HORS_SAISON),
    [geoCity]
  );

  /*
   * LA MÉTÉO DU JOUR CONSULTÉ (navigation par date, 27/09/2026 —
   * docs/navigation-par-date.md). Aujourd'hui : `weather`, inchangée. Un jour
   * à venir : la prévision de la ville affichée (fetchPrevisionByCity +
   * previsionPour, les mêmes que Planifier), sur toute la journée, avec la
   * saison de LA DATE. Sans prévision (lieu sans réponse, fonction Edge
   * antérieure à `mode=forecast`), la règle déjà en place dans Planifier :
   * la température mesurée aujourd'hui, la saison de la date — et l'écran le
   * dit. `weather` reste celle d'aujourd'hui pour tout le reste (capsule par
   * défaut, Dressing, Capsule) : seule la tenue suit le jour consulté.
   */
  const dateConsultee = useMemo(() => dateDuJour(state.jourDecalage), [state.jourDecalage]);
  const villeMeteo = geoCity.city;
  /*
   * LA VILLE DE LA TENUE (03/12/2026) : une tenue composée sur la météo PAR DÉFAUT (fonction météo sans réponse) est rangée à part de
   * celle de la même ville composée sur la vraie météo. Quand la vraie arrive, la clé change : la tenue est recomposée (même mécanisme
   * qu'un changement de ville, 02/12/2026), et la tenue du repli n'est jamais restaurée à sa place.
   */
  const villeTenue = sourceMeteo === "defaut" ? `${villeMeteo}~defaut` : villeMeteo;
  const [previsionJour, setPrevisionJour] = useState<{ ville: string; prevision: Prevision | null } | null>(null);
  useEffect(() => {
    if (geoLoading) return;
    if (previsionJour && previsionJour.ville === villeMeteo) return;
    let annule = false;
    fetchPrevisionByCity(villeMeteo).then((prevision) => {
      if (!annule) setPrevisionJour({ ville: villeMeteo, prevision });
    });
    return () => {
      annule = true;
    };
  }, [state.jourDecalage, villeMeteo, geoLoading, previsionJour]);
  const previsionEnChargement = state.jourDecalage > 0 && (geoLoading || !previsionJour || previsionJour.ville !== villeMeteo);
  const meteoPrevue = useMemo(
    () =>
      state.jourDecalage > 0 && previsionJour?.ville === villeMeteo && previsionJour.prevision
        ? previsionPour(previsionJour.prevision, jourLocal(dateConsultee), "Toute la journée")
        : null,
    [state.jourDecalage, previsionJour, villeMeteo, dateConsultee]
  );
  /*
   * L'AMPLITUDE DU JOUR (min · max, barre du jour de l'accueil, 07/10/2026) : la plage des créneaux de la prévision. Un jour à
   * venir : toute la journée. Aujourd'hui, la prévision commence à l'heure de la requête — passé le matin, le min réel de la
   * journée n'y est plus : on n'affiche l'amplitude que si le matin ET la soirée sont couverts, sinon rien (jamais un min ou un
   * max faussé). Sans prévision, rien non plus.
   */
  const amplitude = useMemo(() => {
    if (previsionJour?.ville !== villeMeteo || !previsionJour.prevision) return null;
    const cle = jourLocal(dateConsultee);
    if (state.jourDecalage === 0 && (!previsionPour(previsionJour.prevision, cle, "Matin") || !previsionPour(previsionJour.prevision, cle, "Soirée"))) return null;
    const m = previsionPour(previsionJour.prevision, cle, "Toute la journée");
    return m ? { min: Math.round(m.tempMin), max: Math.round(m.tempMax) } : null;
  }, [state.jourDecalage, previsionJour, villeMeteo, dateConsultee]);
  /*
   * LA MINIMALE DU JOUR, POUR LA COUCHE EXTÉRIEURE (16/11/2026, signalé : « pourquoi la strate extérieur s'affiche de façon aléatoire »,
   * arbitré : « avec le minimum du jour »). La strate « Pour l'extérieur » suivait la température de l'INSTANT : un jour entre 11° et 13°,
   * elle apparaissait et disparaissait au gré des rafraîchissements, de part et d'autre du seuil de 12°. Elle suit désormais la minimale
   * prévue de la journée (aujourd'hui, ce qu'il en reste), stable du matin au soir. Sans prévision : null, et la règle d'avant s'applique.
   */
  const minDuJour = useMemo(() => {
    if (previsionJour?.ville !== villeMeteo || !previsionJour.prevision) return null;
    const m = previsionPour(previsionJour.prevision, jourLocal(dateConsultee), "Toute la journée");
    return m ? Math.round(m.tempMin) : null;
  }, [previsionJour, villeMeteo, dateConsultee]);
  // LA SOIRÉE DU JOUR CONSULTÉ (01/11/2026, demandé : « il faut vérifier la température de fin de journée pour être pertinent ») :
  // la minimale des créneaux 18 h – 24 h, pour le conseil « il va faire frais ce soir ». Sans prévision, rien.
  const tempSoir = useMemo(() => {
    if (previsionJour?.ville !== villeMeteo || !previsionJour.prevision) return undefined;
    const soir = previsionPour(previsionJour.prevision, jourLocal(dateConsultee), "Soirée");
    return soir ? Math.round(soir.tempMin) : undefined;
  }, [previsionJour, villeMeteo, dateConsultee]);
  const meteoDuJour: Weather = useMemo(() => {
    const base =
      state.jourDecalage === 0
        ? weather
        : weatherForDay(meteoPrevue ? meteoPrevue.temp : geoCity.temp, meteoPrevue ? meteoPrevue.label : geoCity.label, saisonCalendairePour(dateConsultee), CHALEUR_HORS_SAISON);
    return tempSoir === undefined ? base : { ...base, tempSoir };
  }, [state.jourDecalage, weather, meteoPrevue, geoCity, dateConsultee, tempSoir]);

  // Vestiaire universel (Supabase) : remplace le catalogue statique dès qu'il
  // est disponible. En mode démo, si la requête échoue, ou si la table/les
  // colonnes ne sont pas encore en place, on retombe silencieusement sur le
  // catalogue statique (CATALOG) — jamais d'écran vide en attendant.
  // (`vestiairePool`, déclaré en tête : il illustre les pièces du dressing sans photo.)
  /**
   * Le vestiaire Supabase a répondu (lignes, vide ou échec). La première
   * tenue l'attend (recette du 26/09/2026) : générée sur CATALOG, le repli
   * statique, elle référençait des ids qui n'existent plus une fois le
   * vestiaire chargé — l'accueil n'affichait alors que les pièces réelles,
   * parfois un sac seul.
   */
  const [vestiaireResolu, setVestiaireResolu] = useState(!isSupabaseConfigured);
  const [catalogueDisponible, setCatalogueDisponible] = useState(!isSupabaseConfigured);
  useEffect(() => {
    let cancelled = false;
    // Le mode vitrine (captures des stores, vitrine.ts) : le vrai catalogue, lu dans le fichier préparé ; ailleurs, Supabase.
    (estVitrine
      ? donneesVitrine().then((d) => (d ? d.lignes.map(rowToCatalogItem).filter((it): it is CatalogItem => it !== null) : []))
      : fetchVestiaireUniversel()
    ).then((rows) => {
      if (cancelled) return;
      if (rows.length) {
        setVestiairePool(rows);
        setCatalogueDisponible(true);
      }
      setVestiaireResolu(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Déclenche la génération du visuel d'une pièce du catalogue quand elle
  // n'en a pas encore (recette 18/08/2026, gestion automatique des images
  // produit) — optimiste (image_status passe à "generating" immédiatement
  // pour l'affichage) puis met à jour vestiairePool à la réponse de l'Edge
  // Function ; jamais deux appels pour le même id (cf. ensureCatalogImage).
  const requestCatalogImage = (itemId: number) => {
    let alreadyHandled = false;
    setVestiairePool((pool) => {
      const idx = pool.findIndex((it) => it.id === itemId);
      const current = pool[idx];
      const hasReadyImage = current?.imageUrl && current.imageStatus === "ready";
      if (idx === -1 || hasReadyImage || current.imageStatus === "generating") {
        alreadyHandled = true;
        return pool;
      }
      const next = [...pool];
      next[idx] = { ...next[idx], imageStatus: "generating" };
      return next;
    });
    if (alreadyHandled) return;
    ensureCatalogImage(itemId).then((url) => {
      setVestiairePool((pool) => {
        const idx = pool.findIndex((it) => it.id === itemId);
        if (idx === -1) return pool;
        const next = [...pool];
        next[idx] = url
          ? { ...next[idx], imageUrl: url, imageStatus: "ready", imageSource: "generated" }
          : { ...next[idx], imageStatus: "error" };
        return next;
      });
    });
  };

  // Le vivier de la TENUE DU JOUR suit la MÉTÉO, pas le calendrier (arbitré le
  // 15/09/2026, cf. saisonCapsulePourMeteo). Une capsule bâtie pour l'automne à
  // 14° ne contient rien de portable à 28° : le filtre de température vidait
  // alors chaque catégorie, et l'échelle de repli ressortait un trench.
  //
  // L'écran Capsule, lui, reste calendaire — il calcule sa propre capsule
  // depuis `state.capsuleSeason || currentSeasonKey()` et n'utilise pas celle-ci.
  const saisonTenue = saisonCapsuleDuJour(weather.temp);
  const defaultCapsule = useMemo(
    () => computeDefaultCapsule(profile, weather, state.suggestedExcluded, saisonTenue, vestiairePool),
    [profile, weather, state.suggestedExcluded, saisonTenue, vestiairePool]
  );
  // Pool effectif : par catégorie, tes pièces réelles si tu en as, sinon les
  // suggestions de la capsule par défaut — jamais un mélange à l'intérieur
  // d'une même catégorie, mais jamais "tout ou rien" non plus (ajouter une
  // seule pièce réelle ne doit pas faire disparaître les suggestions des
  // autres catégories).
  /** Les clés de catégorie, dans l'ordre de `CATS` — l'ordre du pool reste celui d'avant l'extraction. */
  const CAT_KEYS = useMemo(() => CATS.map(([key]) => key), []);

  // Composition déléguée à `composeWardrobePool` (selectors.ts) plutôt que
  // recopiée ici : c'est la même fonction que les audits mesurent, si bien
  // qu'aucune dérive n'est possible entre ce que le moteur fait et ce qu'on
  // croit mesurer. Sans occasion, le comportement est celui d'avant — les
  // vraies pièces priment, catégorie par catégorie.
  /**
   * LA VALISE DU JOUR CONSULTÉ (20/10/2026, valiseDuJour.ts) : entre le départ et le retour d'une valise, la tenue du jour est le look
   * que la valise prévoit pour ce jour-là, et « Autre tenue » ne tire que dans SES pièces — jamais une pièce restée à la maison : le
   * vivier est celui de la valise, sans complément de la capsule.
   */
  const jourConsulteIso = jourLocal(dateDuJour(state.jourDecalage));
  /*
   * SANS GÉOLOCALISATION, LA VILLE DE LA MÉTÉO (30/11/2026, signalé : jupe, débardeur et sandales de la valise « Italie » à l'accueil, au
   * Raincy par 4°). La position de l'appareil n'existe que si la géolocalisation est activée ; sans elle, loinDeLaValise ne savait rien et
   * la valise s'appliquait. La ville dont l'accueil affiche la météo dit où l'app croit la personne : ses coordonnées (géocodage de
   * l'app, jamais inventées) servent alors de position. Cherchées seulement pendant un séjour en cours, une fois par ville, et seulement
   * pour une ville réelle (celle du profil ou la dernière position) : la ville par défaut, posée faute de mieux, ne dit rien de la personne.
   */
  const [positionDeLaVille, setPositionDeLaVille] = useState<{ ville: string; lat: number; lon: number } | null>(null);
  const paysMeteo = /^[A-Z]{2}$/.test(geoCity.country) ? geoCity.country : undefined;
  const villeReelle = sourceMeteo === "ville" || sourceMeteo === "derniere_position";
  const sejourAujourdhui = useMemo(() => valiseDuJour(state.valises, jourLocal(dateDuJour(0))) != null, [state.valises]);
  useEffect(() => {
    if (positionActuelle || !villeReelle || !sejourAujourdhui || !villeMeteo || positionDeLaVille?.ville === villeMeteo) return;
    let fini = false;
    void fetchVilles(villeMeteo, paysMeteo).then((v) => {
      const c = v?.[0];
      if (!fini && c) setPositionDeLaVille({ ville: villeMeteo, lat: c.lat, lon: c.lon });
    });
    return () => {
      fini = true;
    };
  }, [positionActuelle, villeReelle, sejourAujourdhui, villeMeteo, paysMeteo, positionDeLaVille?.ville]);
  const positionConnue = useMemo(
    () => positionActuelle ?? (villeReelle && positionDeLaVille && positionDeLaVille.ville === villeMeteo ? { lat: positionDeLaVille.lat, lon: positionDeLaVille.lon } : null),
    [positionActuelle, villeReelle, positionDeLaVille, villeMeteo]
  );
  const valiseConsultee: ValiseDuJourConsulte | null = useMemo(() => {
    const v = valiseDuJour(state.valises, jourConsulteIso);
    // Pas sur place aujourd'hui (24/11/2026, loinDeLaValise) : la tenue du jour revient au dressing. La position ne dit rien des autres jours.
    if (v && state.jourDecalage === 0 && loinDeLaValise(v, jourConsulteIso, positionConnue)) return null;
    const pool = [...state.items, ...vestiairePool];
    // Une valise qui ne peut composer aucune tenue ne prend pas la main sur la tenue du jour (valisePeutHabiller).
    // La météo du jour passe avant le look prévu (30/11/2026, selonLaMeteo) : un look qu'elle contredit laisse le moteur composer dans la valise.
    return v && valisePeutHabiller(piecesDeLaValisePourLeJour(v, pool)) ? selonLaMeteo(looksValiseDuJour(v, jourConsulteIso, pool), pool, meteoDuJour) : null;
  }, [state.valises, jourConsulteIso, state.jourDecalage, positionConnue, state.items, vestiairePool, meteoDuJour]);
  // LA CAPSULE DU JOUR CONSULTÉ (22/10/2026, demandé : « pioche dans les bonnes capsules » quand il fait chaud) : `defaultCapsule` est
  // bâtie sur la météo d'AUJOURD'HUI ; la tenue d'un autre jour reçoit la capsule de SA météo et de SA saison (saisonCapsuleDuJour),
  // comme Planifier. Aujourd'hui, c'est la même capsule.
  const capsuleDuJourConsulte = useMemo(
    () =>
      state.jourDecalage === 0
        ? defaultCapsule
        : computeDefaultCapsule(profile, meteoDuJour, state.suggestedExcluded, saisonCapsuleDuJour(meteoDuJour.temp, saisonCalendairePour(dateConsultee)), vestiairePool),
    [state.jourDecalage, defaultCapsule, profile, meteoDuJour, state.suggestedExcluded, dateConsultee, vestiairePool]
  );
  const capsuleGeneration = useMemo(() => (valiseConsultee ? [] : capsuleDuJourConsulte), [valiseConsultee, capsuleDuJourConsulte]);
  const wardrobePool = useMemo(
    () =>
      valiseConsultee
        ? composeWardrobePool(piecesDeLaValisePourLeJour(valiseConsultee.valise, [...state.items, ...vestiairePool]), [], CAT_KEYS)
        : composeWardrobePool(state.items, capsuleDuJourConsulte, CAT_KEYS),
    [valiseConsultee, state.items, vestiairePool, capsuleDuJourConsulte, CAT_KEYS]
  );

  const poolRef = useRef(wardrobePool);
  // La météo de GÉNÉRATION : celle du jour consulté (navigation par date).
  const weatherRef = useRef(meteoDuJour);
  // Repli de résolution des actions (findPiece) : poolRef ne sert qu'à la
  // génération et ne contient, par catégorie, que les pièces réelles ou les
  // suggestions de la capsule du profil courant. vestiaireRef couvre en plus
  // toute pièce catalogue référencée par l'historique ou un look enregistré,
  // y compris celles d'une capsule de style exploré. Les pièces réelles sont
  // déjà toutes dans poolRef (cf. wardrobePool), inutile de les redoubler.
  const vestiaireRef = useRef<Item[]>(vestiairePool);
  // La capsule sert à COMPLÉTER le pool au moment de générer (cf. regen) :
  // il faut donc la garder sous la main, comme le pool et la météo.
  const capsuleRef = useRef<Item[]>(defaultCapsule);
  /** Les pièces réelles où l'on tire : le dressing, ou les seules pièces de la valise pendant un séjour (20/10/2026, valiseDuJour.ts). */
  const itemsGeneration = useMemo(
    () => (valiseConsultee ? piecesDeLaValisePourLeJour(valiseConsultee.valise, [...state.items, ...vestiairePool]) : state.items),
    [valiseConsultee, state.items, vestiairePool]
  );
  const itemsGenerationRef = useRef<Item[]>(itemsGeneration);
  const valiseRef = useRef<ValiseDuJourConsulte | null>(valiseConsultee);
  useEffect(() => {
    poolRef.current = wardrobePool;
    weatherRef.current = meteoDuJour;
    vestiaireRef.current = vestiairePool;
    capsuleRef.current = capsuleGeneration;
    itemsGenerationRef.current = itemsGeneration;
    valiseRef.current = valiseConsultee;
  }, [wardrobePool, meteoDuJour, vestiairePool, capsuleGeneration, itemsGeneration, valiseConsultee]);

  // pool/meteo surchargeables : les références ne sont mises à jour que par
  // un effet, donc encore périmées pendant le rendu où le profil vient de
  // changer. L'ajustement de style plus bas passe les valeurs fraîches.
  /**
   * Enregistre une tenue dans « Mes looks » SI AUCUN look ne rassemble déjà
   * exactement ces pièces, quelle que soit sa source (recette du 26/09/2026,
   * « J'adore cette tenue »). Contrairement à toggleSaveOutfitLook, jamais de
   * suppression. Un double tap avant la réponse du réseau ne crée pas deux
   * lignes : la clé est tenue « en cours » jusqu'au retour de l'insertion.
   */
  const looksEnCours = useRef(new Set<string>());
  const enregistrerTenueSiAbsente = (outfit: number[], occasion: AppState["occasion"]) => {
    const ids = clePieces(outfit);
    if (ids.length < 2) return;
    const cle = ids.join(",");
    if (looksEnCours.current.has(cle)) return;
    if (stateRef.current.savedLooks.some((l) => clePieces(l.pieceIds).join(",") === cle)) return;
    const pieces = ids.map((id) => findPiece(poolRef.current, id, vestiaireRef.current)).filter((it): it is Item => Boolean(it));
    if (violatesOuterwearRule(pieces)) return;
    const now = new Date();
    const base: Omit<SavedLook, "id"> = {
      name: "Tenue du " + now.getDate().toString().padStart(2, "0") + "/" + (now.getMonth() + 1).toString().padStart(2, "0"),
      pieceIds: ids,
      createdAt: Date.now(),
      occasion: occasion && occasion !== "all" ? occasion : undefined,
      source: "saved",
    };
    if (isSupabaseConfigured && userId) {
      looksEnCours.current.add(cle);
      insertSavedLook(userId, base)
        .then((look) => setState((st) => ({ ...st, savedLooks: [look, ...st.savedLooks] })))
        .catch((err) => reportDressingError("insertSavedLook", err))
        .finally(() => looksEnCours.current.delete(cle));
      return;
    }
    const look: SavedLook = { id: "look" + Date.now(), ...base };
    setState((st) => ({ ...st, savedLooks: [look, ...st.savedLooks] }));
  };

  // Les recommandations des derniers jours, gardées sur l'appareil
  // (recommandationsRecentes.ts) : lues une fois le compte connu, mises à jour
  // à chaque tenue affichée. La diversification les lit dans regen.
  const recommandeesRef = useRef<TableRecommandations>({});
  // La mémoire des cartes de l'accueil (10/12/2026, recommandationsRecentes.ts) : chaque carte évite ce qu'elle a proposé les jours d'avant.
  const cartesRef = useRef<TableCartes>({});
  useEffect(() => {
    recommandeesRef.current = lireRecommandations(userId, jourLocal());
    cartesRef.current = lireCartes(userId, jourLocal());
  }, [userId]);

  // Les pièces de capsule écartées (« J'ai déjà », retrait), gardées sur
  // l'appareil (piecesEcartees.ts, 01/11/2026) : relues quand le compte est
  // connu (elles remplacent alors celles d'un autre compte ou du mode démo),
  // puis réécrites à chaque changement. `ecarteesDuCompte` ne passe au nouveau
  // compte qu'avec sa liste lue : on n'écrit jamais sous un compte la liste
  // d'un autre, ni la liste vide du démarrage.
  const [ecarteesDuCompte, setEcarteesDuCompte] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    const lues = lirePiecesEcartees(userId);
    // Lecture synchrone de l'appareil, une fois par compte : même exception que le chargement du dressing en mode démo.
    /* eslint-disable react-hooks/set-state-in-effect */
    setState((st) => ({ ...st, suggestedExcluded: lues }));
    setEcarteesDuCompte(userId);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [userId]);
  // « Pas pour moi » pour la saison (13/11/2026, pasPourMoi.ts) : ces pièces sont dans `suggestedExcluded` le temps de la saison, mais
  // jamais écrites avec les pièces écartées pour de bon — elles reviennent d'elles-mêmes la saison suivante.
  const pasPourMoiRef = useRef<TablePasPourMoi>({});
  const [pasPourMoiTable, setPasPourMoiTable] = useState<TablePasPourMoi>({});
  useEffect(() => {
    const t = lirePasPourMoi(userId);
    pasPourMoiRef.current = t;
    const ids = piecesPasPourMoi(t, new Date());
    /* eslint-disable react-hooks/set-state-in-effect */
    setPasPourMoiTable(t);
    if (ids.length) setState((st) => ({ ...st, suggestedExcluded: [...new Set([...st.suggestedExcluded, ...ids])] }));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [userId]);
  useEffect(() => {
    if (ecarteesDuCompte !== userId) return;
    const saison = new Set(piecesPasPourMoi(pasPourMoiTable, new Date()));
    ecrirePiecesEcartees(userId, state.suggestedExcluded.filter((id) => !saison.has(id)));
  }, [userId, ecarteesDuCompte, state.suggestedExcluded, pasPourMoiTable]);

  // LES VOTES SUR LES SUGGESTIONS (02/11/2026, votesSuggestions.ts) : ceux de l'appareil d'abord, puis ceux du compte, qui l'emportent
  // (table suggestions_capsule, migration 0056 — absente, la lecture rend null et l'appareil fait foi). Les pièces qu'ils écartent
  // rejoignent `suggestedExcluded`, APRÈS la lecture des pièces écartées ci-dessus (même rendu, mises à jour dans l'ordre).
  const [votesSuggestions, setVotesSuggestions] = useState<TableVotes>({});
  const votesRef = useRef<TableVotes>({});
  useEffect(() => {
    let annule = false;
    const ajouterEcartees = (table: TableVotes) => {
      const ids = piecesEcarteesParVotes(table);
      if (ids.length) setState((st) => ({ ...st, suggestedExcluded: [...new Set([...st.suggestedExcluded, ...ids])] }));
    };
    const local = lireVotes(userId);
    votesRef.current = local;
    /* eslint-disable react-hooks/set-state-in-effect */
    setVotesSuggestions(local);
    ajouterEcartees(local);
    /* eslint-enable react-hooks/set-state-in-effect */
    if (!isSupabaseConfigured || !userId) return;
    void lireVotesDuCompte(userId).then((compte) => {
      if (annule || !compte) return;
      const { fusion, aEnvoyer } = fusionnerVotes(votesRef.current, compte);
      votesRef.current = fusion;
      setVotesSuggestions(fusion);
      ecrireVotes(userId, fusion);
      ajouterEcartees(fusion);
      void envoyerVotesAuCompte(userId, aEnvoyer);
    });
    return () => {
      annule = true;
    };
  }, [userId]);
  const enregistrerVote = async (pieceId: number, etat: EtatSuggestion | null): Promise<boolean> => {
    const avant = votesRef.current[String(pieceId)];
    const ecartant = avant === "rejetee" || avant === "possedee" || avant === "remplacee";
    const suite = voter(votesRef.current, pieceId, etat);
    votesRef.current = suite;
    setVotesSuggestions(suite);
    ecrireVotes(userId, suite);
    if (etat === "rejetee" || etat === "possedee" || etat === "remplacee") {
      setState((st) => (st.suggestedExcluded.includes(pieceId) ? st : { ...st, suggestedExcluded: [...st.suggestedExcluded, pieceId] }));
    } else if (ecartant && !piecesPasPourMoi(pasPourMoiRef.current, new Date()).includes(pieceId)) {
      // Un refus défait (« Annuler », 13/11/2026) : la pièce revient dans la capsule.
      setState((st) => ({ ...st, suggestedExcluded: st.suggestedExcluded.filter((id) => id !== pieceId) }));
    }
    if (!isSupabaseConfigured || !userId) return true;
    return ecrireVoteDuCompte(userId, pieceId, etat);
  };

  const regen = (
    s: AppState,
    pool: Item[] = poolRef.current,
    w: Weather = weatherRef.current,
    capsule: Item[] = capsuleRef.current,
    /**
     * Tirage de secours de « Autre tenue » (recette du 26/09/2026) : pool
     * déjà composé par l'appelant, à ne pas recomposer. Absent : comportement
     * d'origine.
     */
    secours?: { poolDejaCompose: true },
    /** La carte de l'accueil tirée (10/12/2026) : ses tenues des cinq jours précédents entrent dans l'historique de diversité. */
    carte?: SlideId
  ): AppState => {
    // Complétion par occasion (correctif 10/09/2026, signalé : « pourquoi je
    // n'ai pas de tenues de sport »). Une catégorie dont aucune pièce réelle
    // ne sert l'occasion du jour se voit rendre les pièces de la capsule qui,
    // elles, la déclarent — sans jamais retirer une pièce réelle. Mesuré : le
    // sport passait de 100 % à 0 % de tenue dès qu'un dressing contenait des
    // pièces, parce qu'il est la seule occasion sans repli de formalité.
    // `composeWardrobePool` est idempotente sur un pool déjà composé : sur un
    // dressing vide, elle ne change rien.
    //
    // Et la capsule avant le relâchement (28/09/2026, signalé : une robe
    // déclarée Sortie / Date / Cérémonie proposée pour le travail) : une pièce
    // déclarée pour d'autres occasions n'entre plus dans ce pool, et une pièce
    // hors saison ne bloque plus le secours de sa catégorie — cf.
    // composeWardrobePool.
    const poolGeneration =
      s.occasion && !secours
        ? composeWardrobePool(pool, capsule, CAT_KEYS, { completerPourOccasion: s.occasion, saison: w, exclureHorsOccasion: true, pieceAdaptee: true, genre: profile.gender, workMode: s.workMode, temperature: w.temp, chaussuresPortables: true })
        : pool;
    // DIVERSIFICATION SUR CINQ JOURS (01/10/2026, diversite.ts). La date du jour
    // consulté recalcule la météo (w), l'occasion (s.occasion) ET la fenêtre des
    // cinq jours précédents : ce qui a été porté, planifié ou déjà recommandé,
    // et la tenue actuellement affichée (« Autre tenue »). Le moteur d'origine
    // reste seul juge de l'éligibilité — météo, occasion, saison, règles ; la
    // couche ne départage que des tenues qu'il a déjà produites.
    const recents = [
      ...recentsDuJour({
        jour: jourLocal(dateDuJour(s.jourDecalage)),
        portees: s.history,
        planifiees: s.tenuesPlanifiees,
        recommandees: recommandeesRef.current,
        actuelle: s.outfit.length ? { ids: s.outfit, temp: w.temp, label: w.label } : null,
      }),
      ...(carte ? recentsDeLaCarte(cartesRef.current, jourLocal(dateDuJour(s.jourDecalage)), carte) : []),
    ];
    const result = genererTenueDiversifiee({
      // Pas de pull de Noël au quotidien, sauf le 24 et le 25 décembre (16/12/2026, editionFetes.ts).
      pool: sansPullDeNoelHorsNoel(poolGeneration, dateDuJour(s.jourDecalage)),
      weather: w,
      occasion: s.occasion || "all",
      workMode: s.workMode,
      dateContext: s.dateContext,
      preferredHexes: paletteHexes(profile),
      gender: profile.gender,
      morphology: profile.morphology,
      // La colorimétrie du profil (30/09/2026) : couleurs de sa saison près du visage.
      colorimetrie: colorimetrieMoteur(profile.colorimetrie),
      coupesPreferees: profile.preferencesSilhouette?.coupes ?? null,
      recents,
    });
    // Tracking (repli progressif de formalité, section 8 du brief 21/08/2026)
    // — pas de pipeline analytics dans ce prototype : log console en
    // attendant, pour repérer les couples occasion×style×genre×saison qui
    // déclenchent fréquemment un repli et signalent un trou de couverture
    // catalogue (le repli est une sécurité produit, pas un remplacement de
    // l'enrichissement du catalogue).
    if (result.formalityDowngraded || result.noCompleteOutfit) {
      console.info("[formality-fallback]", {
        occasion: s.occasion,
        subOccasion: s.occasion === "date" ? s.dateContext : s.occasion === "travail_formel" ? s.workMode : null,
        styles: profile.styles,
        genre: profile.gender,
        saison: currentSeasonKey(),
        requestedFormality: result.requestedFormality,
        resolvedFormality: result.resolvedFormality,
        levelsDropped: result.requestedFormality - result.resolvedFormality,
        noCompleteOutfit: result.noCompleteOutfit,
      });
    }
    return {
      ...s,
      outfit: result.ids,
      outfitMissingCats: result.missingCats,
      outfitFormalityDowngraded: result.formalityDowngraded,
      outfitOccasionRelachee: result.occasionRelachee,
      outfitNoCompleteOutfit: result.noCompleteOutfit,
      outfitFailureReason: result.reason ?? null,
      outfitValidated: false,
      dismissedSuggestions: [],
      // Une nouvelle proposition remplace la tenue planifiée : ce plan est
      // écarté pour de bon, sinon l'effet ci-dessous le réimposerait aussitôt.
      planAppliqueId: null,
      plansEcartes: s.planAppliqueId && !s.plansEcartes.includes(s.planAppliqueId) ? [...s.plansEcartes, s.planAppliqueId] : s.plansEcartes,
    };
  };

  /**
   * « AUTRE TENUE » PENDANT UN SÉJOUR (20/10/2026, valiseDuJour.ts) : le look suivant de la valise, complet et composé pour ce voyage,
   * DANS L'OCCASION DE LA TENUE AFFICHÉE (22/10/2026, lookSuivantConforme). Le look de valise affiché est écarté comme une tenue
   * planifiée, pour ne pas revenir aussitôt. null hors séjour ou sans autre look de cette occasion : « Autre tenue » reprend alors son
   * tirage habituel, avec la même occasion, dans les seules pièces de la valise.
   */
  const versLookDeValise = (s: AppState, dejaVues?: ReadonlySet<string>): AppState | null => {
    const v = valiseRef.current;
    // Les looks déjà montrés pendant cette session sont passés (22/10/2026) : quand tous l'ont été, « Autre tenue » compose de nouvelles
    // tenues dans les pièces de la valise (regenOutfit) avant de revenir à eux.
    const resolution = [...s.items, ...vestiaireRef.current];
    const looks = v && dejaVues ? v.looks.filter((l) => !dejaVues.has(clePrincipale(l.ids, resolution))) : v?.looks;
    // L'occasion de la tenue affichée est gardée (22/10/2026) : seuls les looks qui la servent sont parcourus.
    const suivant = looks ? lookSuivantConforme(looks, s.outfit, s.occasion) : null;
    if (!suivant) return null;
    return {
      ...s,
      outfit: [...suivant.ids],
      occasionManual: false,
      outfitMissingCats: [],
      outfitFormalityDowngraded: false,
      outfitOccasionRelachee: false,
      outfitNoCompleteOutfit: false,
      outfitFailureReason: null,
      outfitValidated: false,
      dismissedSuggestions: [],
      planAppliqueId: null,
      plansEcartes: s.planAppliqueId && !s.plansEcartes.includes(s.planAppliqueId) ? [...s.plansEcartes, s.planAppliqueId] : s.plansEcartes,
    };
  };

  /**
   * UNE PROPOSITION DU MOTEUR POUR UNE OCCASION (carrousel de l'accueil, 14/10/2026) : le même `regen` que la tenue du jour — météo,
   * occasion, saison, règles, diversité —, appliqué à l'occasion de la slide sur une copie de l'état (aucune écriture). Rend [] quand
   * le moteur ne trouve rien de complet ou rien qui n'ait déjà été montré : la slide n'est alors pas affichée.
   */
  const proposerPourOccasion = (s: AppState, occasion: OccasionKey, p: { courante: number[]; aLecran: number[][]; vues: Set<string>; carte: SlideId }): number[] => {
    const resolution = [...s.items, ...vestiaireRef.current];
    // La tenue quittée entre dans l'historique de diversité, à l'écart 0 (23/12/2026) : ses pièces pèsent contre elles dans le tirage.
    const base: AppState = { ...s, occasion, outfit: p.courante, planAppliqueId: null, jourDecalage: 0 };
    // Une proposition est une tenue COMPLÈTE (haut + bas ou robe, ET chaussures — isCompleteOutfit) : une slide sans chaussures
    // n'est pas montrée (signalé le 14/10/2026).
    const complete = (st: AppState): boolean => {
      if (st.outfitNoCompleteOutfit || st.outfitMissingCats.length > 0 || st.outfit.length === 0) return false;
      const pieces = st.outfit.map((id) => findPiece(poolRef.current, id, vestiaireRef.current) ?? findPiece(capsuleRef.current, id, vestiaireRef.current)).filter((it): it is Item => Boolean(it));
      return pieces.length === st.outfit.length && isCompleteOutfit(pieces) && tenueAUnSocle(pieces);
    };
    // `aLecran` : la tenue du jour et les autres slides — jamais redonnées. `vues` : les tenues quittées par « Autre tenue » ces derniers
    // jours — seulement une préférence : comme la page Tenue, qui rend une tenue déjà vue plutôt que rien, une slide ne disparaît pas parce que
    // le dressing n'offre plus de tenue inédite (cause d'une slide manquante signalée le 14/10/2026).
    // Le choix entre les tirages : la plus DIFFÉRENTE, plus la plus garnie (23/12/2026, plusDifferente).
    const choisir = (tires: number[][]) => plusDifferente(tires, { courante: p.courante, aLecran: p.aLecran, vues: p.vues, pool: resolution });
    const tires: number[][] = [];
    for (let i = 0; i < 16; i++) {
      const st = regen(base, undefined, undefined, undefined, undefined, p.carte);
      if (complete(st)) tires.push(st.outfit);
      // « Autre tenue » : dès qu'une tenue inédite ne reprend rien de la précédente, inutile de chercher mieux.
      if (p.courante.length && i >= 3 && i % 4 === 3) {
        const m = choisir(tires);
        if (m?.inedite && m.reprises === 0) return m.ids;
      }
    }
    const premier = choisir(tires);
    if (!p.courante.length || premier?.inedite) return premier?.ids ?? [];
    // LE SECOURS PAR LA CAPSULE, comme la page Tenue (regenOutfit) : la priorité au réel verrouille le socle dès qu'une catégorie a une
    // pièce réelle. Second tour dans le dressing privé des pièces principales quittées, complété par la capsule ; mêmes règles.
    const quittees = new Set(piecesPrincipales(p.courante, resolution));
    const poolSecours = [...itemsGenerationRef.current.filter((i) => !quittees.has(i.id)), ...capsuleRef.current];
    for (let i = 0; i < 12; i++) {
      const st = regen(base, poolSecours, weatherRef.current, capsuleRef.current, { poolDejaCompose: true }, p.carte);
      if (complete(st)) tires.push(st.outfit);
    }
    return choisir(tires)?.ids ?? [];
  };

  /**
   * « Autre tenue » de la tenue du jour : la tenue suivante, ou la même (et `autreTenueIndisponible`) s'il n'y en a pas de vraiment
   * différente. Pure : `autreTenueExiste` s'en sert pour savoir, avant de décompter l'essai gratuit, s'il y a quelque chose à montrer.
   */
  const calculerAutreTenue = (s: AppState): AppState => {
    /** Assez de tenues nouvelles pour choisir la plus différente, sans tirer longtemps. */
    const COMPAREES = 4;
    const resolution = [...s.items, ...vestiaireRef.current];
    const quittee = clePrincipale(s.outfit, resolution);
    const avecQuittee = (st: AppState): AppState => ({ ...st, tenuesVues: quittee ? [...s.tenuesVues, quittee].slice(-30) : s.tenuesVues });
    const deLaValise = versLookDeValise(s, new Set([...s.tenuesVues, quittee]));
    if (deLaValise) return avecQuittee(deLaValise);
    const jour = jourLocal();
    const evitees = new Set([
      ...s.tenuesVues,
      ...s.outfitFeedbackDuJour
        .filter((a) => a.jour === jour && a.verdict === "pas_aujourdhui")
        .map((a) => clePrincipale(a.pieceIds, resolution)),
    ]);
    const idsDe = (st: AppState) => st.outfit;
    // Pendant un séjour, le vivier est petit (les pièces de la valise) : plus d'essais avant de conclure qu'il n'a rien de nouveau.
    const essais = valiseRef.current ? 40 : 12;
    const premier = choisirVariation(() => regen(s), idsDe, s.outfit, evitees, resolution, essais, COMPAREES);
    let choix = premier.choix;
    if (!premier.substantielle) {
      const quittees = new Set(piecesPrincipales(s.outfit, resolution));
      // Le secours tire dans les pièces de génération : le dressing, ou la valise pendant un séjour — jamais une pièce restée à la maison.
      const poolSecours = [...itemsGenerationRef.current.filter((i) => !quittees.has(i.id)), ...capsuleRef.current];
      const secours = choisirVariation(
        () => regen(s, poolSecours, weatherRef.current, capsuleRef.current, { poolDejaCompose: true }),
        idsDe,
        s.outfit,
        evitees,
        resolution,
        essais,
        COMPAREES
      );
      if (secours.substantielle) choix = secours.choix;
      else if (!valiseRef.current) {
        // UNE VRAIE AUTRE TENUE OU RIEN (01/11/2026, demandé). Une tenue au socle différent déjà vue vaut mieux que la même tenue
        // avec une veste ou un accessoire de plus ; à défaut, la tenue reste et l'écran dit qu'il n'y en a pas d'autre.
        const autre = [premier.choix, secours.choix].find((st) => varieSubstantiellement(s.outfit, st.outfit, resolution));
        if (autre) choix = autre;
        else return { ...s, autreTenueIndisponible: quittee || null };
      } else {
        // Pendant un séjour : une tenue jamais vue, même proche de l'actuelle, plutôt qu'un look déjà montré ; à défaut seulement, on
        // revient aux looks de la valise.
        const cleDe = (st: AppState) => clePrincipale(st.outfit, resolution);
        const jamaisVue = [premier.choix, secours.choix].find((st) => cleDe(st) !== quittee && !evitees.has(cleDe(st)));
        if (jamaisVue) choix = jamaisVue;
        else {
          const retourAuxLooks = versLookDeValise(s);
          if (retourAuxLooks) return avecQuittee(retourAuxLooks);
        }
      }
    }
    return avecQuittee(choix);
  };

  /** Une tenue du style exploré, et si elle est vraiment autre que celle affichée. Null hors exploration. N'écrit rien. */
  const tirerTenueExploree = (s: AppState): { choix: GeneratedOutfitWithFallback; autre: boolean } | null => {
    if (!s.exploredStyleId) return null;
    const exploredProfile = { ...profile, styles: [s.exploredStyleId] };
    // Même règle que la tenue du jour : à défaut de saison explicitement
    // choisie sur l'écran Capsule, c'est la météo qui décide, pas le
    // calendrier — une tenue explorée est une tenue, elle ne doit pas
    // échapper au correctif du 15/09.
    const season = s.capsuleSeason || saisonCapsuleDuJour(weatherRef.current.temp);
    // Pas de pull de Noël au quotidien, sauf le 24 et le 25 décembre (16/12/2026, editionFetes.ts).
    const capsulePool = sansPullDeNoelHorsNoel(computeDefaultCapsule(exploredProfile, weatherRef.current, s.suggestedExcluded, season, vestiairePool), dateDuJour(s.jourDecalage));
    const tirer = () =>
      generateOutfitWithFallback(
        capsulePool,
        weatherRef.current,
        s.occasion || "all",
        s.workMode,
        s.dateContext,
        paletteHexes(profile),
        profile.gender,
        // Même saison que la capsule construite juste au-dessus : sans elle,
        // la génération redérivait son bucket de la température réelle et
        // pouvait écarter les pièces de la capsule qu'elle vient de recevoir
        // (correctif 29/08/2026).
        season,
        undefined,
        colorimetrieMoteur(profile.colorimetrie)
      );
    // « Autre tenue » en exploration : même variation réelle que la tenue
    // du jour (recette du 26/09/2026). Première ouverture : aucune tenue
    // courante du style exploré, la première candidate convient.
    const { choix } = choisirVariation(tirer, (r) => r.ids, s.outfit, new Set(s.tenuesVues), capsulePool, 12, 4);
    return { choix, autre: varieSubstantiellement(s.outfit, choix.ids, [...capsulePool, ...s.items, ...vestiaireRef.current]) };
  };

  /** « Autre tenue » d'une carte de l'accueil : la nouvelle tenue, ou [] s'il n'y en a pas de vraiment différente. N'écrit rien. */
  const autreIdeePour = (s: AppState, slide: SlideId): number[] => {
    const def = SLIDES.find((d) => d.id === slide);
    if (!def || s.jourDecalage !== 0) return [];
    const propositions = s.carrousel?.propositions ?? {};
    const courante = propositions[slide] ?? [];
    const aLecran = [s.outfit, ...Object.values(propositions)].filter((ids): ids is number[] => Array.isArray(ids) && ids.length > 0);
    return proposerPourOccasion(s, def.occasion, { courante, aLecran, vues: new Set(s.tenuesVues), carte: def.id });
  };

  // Occasion par défaut du jour (recette 13/08/2026) — calculée une seule
  // fois, tant qu'aucune tenue n'a encore été générée et que l'utilisatrice
  // n'a jamais choisi d'occasion elle-même cette session, et appliquée
  // avant génération pour que la card correspondante apparaisse déjà cochée
  // dans le sélecteur (précision 13/08/2026 : jamais juste une valeur
  // interne sans retour visuel) — toujours remplaçable ensuite via les
  // chips d'occasion. Factorisé pour rester identique quel que soit le
  // déclencheur de la toute première génération (goTenues ci-dessous, ou
  // l'effet "première tenue" indépendant de l'écran affiché).
  // L'occasion par défaut est celle du JOUR CONSULTÉ (27/09/2026) : un lundi
  // travaillé consulté dimanche reçoit l'occasion travail.
  const withDefaultOccasion = (s: AppState): AppState =>
    s.occasionManual ? s : { ...s, occasion: occasionParDefaut(profile.prefs, dateDuJour(s.jourDecalage), paysCalendrier) };

  /*
   * LA MÊME TENUE D'UN ÉCRAN À L'AUTRE (24/12/2026, tenuesPartagees.ts). `partageePour` lit la tenue déjà composée ailleurs pour ce jour,
   * cette occasion et cette ville ; `aligner` la pose sur la tenue du jour et sur les cartes de l'accueil. Jamais pendant un séjour (les
   * looks viennent de la valise), ni sur la météo par défaut (elle n'est pas celle du lieu).
   */
  const empreinte = empreinteDuProfil(profile);
  const partageActif = sourceMeteo !== "defaut" && !valiseConsultee;
  const contextePartage = (s: AppState, occasion: OccasionKey, jourDecalage = s.jourDecalage): ContextePartage => ({
    jour: jourLocal(dateDuJour(jourDecalage)),
    occasion,
    workMode: s.workMode,
    dateContext: s.dateContext,
    ville: villeMeteo,
  });
  const partageePour = (s: AppState, occasion: OccasionKey | null, meteo: Weather): number[] | null => {
    if (!partageActif || !occasion || occasion === "all") return null;
    const resolution = [...s.items, ...vestiaireRef.current];
    return tenuePartagee(lirePartagees(userId, jourLocal()), contextePartage(s, occasion), empreinte, (ids) => {
      const pieces = ids.map((id) => resolution.find((p) => p.id === id)).filter((p): p is Item => Boolean(p));
      return pieces.length === ids.length && !lookContreLaMeteo(pieces, meteo);
    });
  };
  const poserPartagee = (s: AppState, ids: number[]): AppState => ({
    ...s,
    outfit: [...ids],
    outfitMissingCats: [],
    outfitFormalityDowngraded: false,
    outfitOccasionRelachee: false,
    outfitNoCompleteOutfit: false,
    outfitFailureReason: null,
    outfitValidated: s.jourDecalage === 0 && tenuePorteeLe(s.history, ids, Date.now()),
    dismissedSuggestions: [],
    planAppliqueId: null,
    plansEcartes: s.planAppliqueId && !s.plansEcartes.includes(s.planAppliqueId) ? [...s.plansEcartes, s.planAppliqueId] : s.plansEcartes,
  });
  /** Pose sur les cartes de l'accueil les tenues changées depuis un autre écran. Le même objet quand rien ne change. */
  const alignerCartes = (s: AppState): AppState => {
    if (s.jourDecalage !== 0 || !s.carrousel) return s;
    const propositions = { ...s.carrousel.propositions };
    let change = false;
    for (const def of SLIDES) {
      const ids = propositions[def.id];
      const autre = ids?.length ? partageePour(s, def.occasion, weather) : null;
      if (!autre || autre.join(",") === ids!.join(",")) continue;
      propositions[def.id] = autre;
      change = true;
    }
    return change ? { ...s, carrousel: { ...s.carrousel, propositions } } : s;
  };
  const aligner = (s: AppState): AppState => {
    const cartes = alignerCartes(s);
    // Une tenue déjà portée, planifiée ou explorée reste la sienne.
    if (!s.outfit.length || s.exploredStyleId || s.planAppliqueId || s.outfitValidated || s.consultation) return cartes;
    const autre = partageePour(s, s.occasion, meteoDuJour);
    return autre && autre.join(",") !== s.outfit.join(",") ? poserPartagee(cartes, autre) : cartes;
  };

  /*
   * LA TENUE GARDÉE AVANT TOUT NOUVEAU TIRAGE (16/11/2026, tenuesGardees.ts — demandé : « si j'actualise la page les tenues doivent
   * rester exactement les mêmes ; si je ferme l'app, les mêmes sauf si j'actualise via Autre tenue »). Pour aujourd'hui, et hors
   * exploration d'un style : la tenue déjà montrée pour ce contexte (occasion, mode de travail, type de rendez-vous) est rendue telle
   * quelle si toutes ses pièces se retrouvent ; sinon, le moteur compose, comme avant. « Autre tenue » n'y passe jamais : il tire.
   */
  const restaurerOuRegen = (s: AppState, ...args: Parameters<typeof regen> extends [AppState, ...infer R] ? R : never): AppState => {
    // La tenue de ce contexte sur les autres écrans d'abord (24/12/2026, tenuesPartagees.ts) ; ses réserves, si elle est aussi gardée ici.
    const partagee = s.exploredStyleId ? null : partageePour(s, s.occasion, args[1] ?? weatherRef.current);
    if (partagee) return poserPartagee(s, partagee);
    if (s.jourDecalage === 0 && !s.exploredStyleId) {
      const g = lireGardees(userId, jourLocal());
      const t = g.tenues[cleContexte({ occasion: s.occasion || "all", workMode: s.workMode, dateContext: s.dateContext, ville: villeTenue })];
      const resolution = [...s.items, ...vestiaireRef.current];
      if (tenueRestituable(t, (id) => resolution.some((p) => p.id === id))) {
        return {
          ...s,
          outfit: [...t.ids],
          outfitMissingCats: t.missingCats as AppState["outfitMissingCats"],
          outfitFormalityDowngraded: t.formalityDowngraded,
          outfitOccasionRelachee: t.occasionRelachee,
          outfitNoCompleteOutfit: t.noCompleteOutfit,
          outfitFailureReason: t.failureReason as AppState["outfitFailureReason"],
          // RENDUE TELLE QU'ELLE A ÉTÉ PORTÉE (09/12/2026) : rouvrir l'app garde « Tenue portée » si le Journal le dit pour aujourd'hui.
          outfitValidated: tenuePorteeLe(s.history, t.ids, Date.now()),
          dismissedSuggestions: [],
          planAppliqueId: null,
          plansEcartes: s.planAppliqueId && !s.plansEcartes.includes(s.planAppliqueId) ? [...s.plansEcartes, s.planAppliqueId] : s.plansEcartes,
        };
      }
    }
    return regen(s, ...args);
  };

  /*
   * UNE TENUE PAR JOUR CONSULTÉ (27/09/2026). Quitter un jour garde sa tenue
   * (et ses drapeaux) sous sa date ; y revenir la rend telle quelle — jamais
   * un nouveau tirage, et la tenue d'aujourd'hui (validée, notée) n'est pas
   * écrasée par celle de demain. Un jour jamais vu attend sa météo, puis est
   * composé par le même regen, avec l'occasion de son jour.
   */
  const tenuesParJourRef = useRef(new Map<string, Partial<AppState>>());
  const instantaneTenue = (s: AppState): Partial<AppState> => ({
    outfit: s.outfit,
    outfitMissingCats: s.outfitMissingCats,
    outfitFormalityDowngraded: s.outfitFormalityDowngraded,
    outfitOccasionRelachee: s.outfitOccasionRelachee,
    outfitNoCompleteOutfit: s.outfitNoCompleteOutfit,
    outfitFailureReason: s.outfitFailureReason,
    outfitValidated: s.outfitValidated,
    dismissedSuggestions: s.dismissedSuggestions,
    planAppliqueId: s.planAppliqueId,
    occasion: s.occasion,
    occasionManual: s.occasionManual,
    workMode: s.workMode,
    dateContext: s.dateContext,
  });
  useEffect(() => {
    if (state.jourDecalage === 0 || previsionEnChargement) return;
    if (!ready || !dressingLoaded || geoLoading || !vestiaireResolu) return;
    if (stateRef.current.outfit.length) return;
    setState((s) => (s.outfit.length || s.jourDecalage === 0 ? s : restaurerOuRegen(withDefaultOccasion(s), wardrobePool, meteoDuJour, capsuleGeneration)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.jourDecalage, state.outfit.length, previsionEnChargement, meteoDuJour, ready, dressingLoaded, geoLoading, vestiaireResolu]);

  // FIN D'UNE CONSULTATION (14/10/2026) : quitter Tenue pour un onglet rend la tenue du jour mise de côté par « Voir le look » ; une
  // tenue consultée puis portée (outfitValidated) devient celle du jour, rien n'est rendu. Avant la peinture : l'accueil ne montre jamais,
  // même un instant, la tenue d'une autre slide. Les écrans ouverts DEPUIS Tenue (fiche d'une pièce…) gardent la consultation.
  useLayoutEffect(() => {
    if (!state.consultation || !ECRANS_ONGLETS.includes(state.screen)) return;
    // Un seul passage : la consultation est vidée par cette même écriture. Écrit ici et non dans chaque navigation : il y en a des dizaines.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState((s) => {
      if (!s.consultation) return s;
      const { avant } = s.consultation;
      return s.outfitValidated ? { ...s, consultation: null } : { ...s, ...avant, consultation: null };
    });
  }, [state.screen, state.consultation]);

  // LES PROPOSITIONS DU CARROUSEL (14/10/2026) : tirées une fois que la tenue du jour existe (pour ne pas la répéter), seulement pour
  // aujourd'hui, et seulement quand l'accueil est affiché — jamais en arrière-plan. Recalculées si le jour, le dressing, la météo, le
  // profil ou le mode de travail changent (`cle`), jamais à chaque nouvelle tenue du jour : un « Autre idée » ailleurs ne bouge pas les autres slides.
  // L'ordre des slides suit « Mon rythme » (17/10/2026, slidesDuJour) : travail d'abord un jour travaillé, jamais un jour de repos.
  const feteCarrousel = feteDuJour(new Date(), paysCalendrier);
  const jourCarrousel = typeDeJour(occasionParDefaut(profile.prefs, new Date(), paysCalendrier));
  const cleCarrousel = [
    jourLocal(),
    jourCarrousel,
    feteCarrousel?.cle ?? "",
    state.items.map((i) => i.id).join("."),
    profile.styles.join("."),
    profile.gender ?? "",
    state.workMode,
    // LA VILLE (02/12/2026, signalé à Kuala Lumpur : un manteau de laine par 26°, tiré avec la météo de la ville d'avant) : changer de
    // ville recalcule les cartes ; une variation de température dans la même ville, non (16/11/2026, ci-dessous). La vraie météo qui
    // remplace celle par défaut aussi (villeTenue, 03/12/2026).
    villeTenue,
  ].join("|");
  // LA MÉTÉO N'EST PLUS DANS LA CLÉ (16/11/2026) : un degré de plus à l'instant recalculait toutes les cartes. Les cartes sont tirées
  // une fois la vraie météo connue (l'effet ci-dessous attend la localisation), puis gardées pour la journée (tenuesGardees.ts).
  /**
   * Tire les propositions des slides suivantes de l'ordre du jour, jusqu'à en avoir `cible` d'affichées (la tenue du jour comprise) ou
   * jusqu'au bout de l'ordre. Une slide tentée (même vide) ne l'est plus : `tentees`. La slide de la tenue du jour n'a pas besoin de
   * proposition. Calcul paresseux (17/10/2026) : chaque slide coûte jusqu'à 16 tirages du moteur ; huit d'un coup bloqueraient l'Accueil.
   */
  const completerCarrousel = (s: AppState, cle: string, cible: number): AppState => {
    const memeCle = s.carrousel?.cle === cle;
    const propositions: NonNullable<AppState["carrousel"]>["propositions"] = memeCle ? { ...s.carrousel!.propositions } : {};
    const tentees = new Set<SlideId>(memeCle ? (s.carrousel!.tentees ?? []) : []);
    const slideDuJour = s.outfit.length ? slideDeLOccasion(s.occasion) : null;
    const aLecran = [s.outfit, ...Object.values(propositions)].filter((ids): ids is number[] => Array.isArray(ids) && ids.length > 0);
    const vues = new Set<string>(s.tenuesVues);
    const affichees = () => Object.keys(propositions).filter((id) => id !== slideDuJour).length + (slideDuJour ? 1 : 0);
    for (const id of slidesDuJour(jourCarrousel, feteCarrousel)) {
      if (affichees() >= cible) break;
      if (tentees.has(id)) continue;
      tentees.add(id);
      if (id === slideDuJour) continue;
      const def = SLIDES.find((d) => d.id === id)!;
      const ids = partageePour(s, def.occasion, weather) ?? proposerPourOccasion(s, def.occasion, { courante: [], aLecran, vues, carte: def.id });
      if (ids.length === 0) continue;
      propositions[id] = ids;
      aLecran.push(ids);
    }
    return { ...s, carrousel: { cle, propositions, tentees: [...tentees] } };
  };
  useEffect(() => {
    if (state.screen !== "home" || state.jourDecalage !== 0) return;
    if (!ready || !dressingLoaded || geoLoading || !vestiaireResolu) return;
    if (stateRef.current.carrousel?.cle === cleCarrousel) return;
    if (!stateRef.current.outfit.length && !stateRef.current.outfitNoCompleteOutfit) return;
    setState((s) => {
      if (s.carrousel?.cle === cleCarrousel) return s;
      // Les cartes gardées pour aujourd'hui, dans le même contexte, si toutes leurs pièces se retrouvent (tenuesGardees.ts).
      const garde = lireGardees(userId, jourLocal()).carrousel;
      const resolution = [...s.items, ...vestiaireRef.current];
      const existe = (id: number) => resolution.some((p) => p.id === id);
      if (garde && garde.cle === cleCarrousel && Object.values(garde.propositions).every((ids) => ids.every(existe))) {
        // Seules les cartes TIRÉES reviennent (16/11/2026, signalé : « sur le web, je n'ai que des tenues pour le quotidien ») : une carte
        // tentée sans tenue (le moteur n'avait rien trouvé à ce moment-là) était gardée « tentée » et ne l'était plus jamais de la
        // journée — l'accueil n'affichait alors que la tenue du jour. Les cartes manquantes sont retentées, les gardées restent les mêmes.
        const propositions = garde.propositions as NonNullable<AppState["carrousel"]>["propositions"];
        const repris = { ...s, carrousel: { cle: garde.cle, propositions, tentees: Object.keys(propositions) as NonNullable<NonNullable<AppState["carrousel"]>["tentees"]> } };
        return completerCarrousel(alignerCartes(repris), cleCarrousel, NB_SLIDES_INITIALES);
      }
      return completerCarrousel(s, cleCarrousel, NB_SLIDES_INITIALES);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.screen, state.jourDecalage, state.outfit.length, state.outfitNoCompleteOutfit, cleCarrousel, ready, dressingLoaded, geoLoading, vestiaireResolu]);

  // GARDE LES CARTES DU CARROUSEL (16/11/2026) : à chaque tirage, « Autre tenue » d'une carte ou retouche, la journée les retrouve.
  useEffect(() => {
    const c = state.carrousel;
    if (!c || state.jourDecalage !== 0 || !c.cle.startsWith(`${jourLocal()}|`)) return;
    garderCarrousel(userId, jourLocal(), { cle: c.cle, propositions: c.propositions as Record<string, number[]>, tentees: (c.tentees ?? []) as string[] });
    // La mémoire des cartes (10/12/2026) : les cartes affichées aujourd'hui, avec la météo du jour, pour les cinq jours suivants.
    const cartes = Object.fromEntries(
      Object.entries(c.propositions)
        .filter((e): e is [string, number[]] => Array.isArray(e[1]) && e[1].length > 0)
        .map(([carte, ids]) => [carte, { ids, temp: weather.temp, label: weather.label }])
    );
    if (Object.keys(cartes).length) cartesRef.current = ecrireCartes(userId, jourLocal(), cartes, jourLocal());
    // Et les autres écrans rendent ces mêmes tenues (tenuesPartagees.ts). L'occasion de la tenue du jour est rangée par elle, plus bas.
    if (partageActif) {
      const s = stateRef.current;
      for (const def of SLIDES) {
        const ids = c.propositions[def.id];
        if (ids?.length && def.occasion !== s.occasion) partager(userId, jourLocal(), contextePartage(s, def.occasion, 0), { ids, empreinte });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.carrousel, state.jourDecalage, userId]);

  // GARDE LA TENUE DU JOUR (16/11/2026, tenuesGardees.ts) : aujourd'hui, hors exploration et hors tenue planifiée (qui a ses propres
  // pièces), la tenue affichée est gardée pour son contexte — c'est elle que rendent un rechargement et une réouverture.
  useEffect(() => {
    if (!ready || !dressingLoaded || !state.outfit.length || state.exploredStyleId || state.jourDecalage !== 0 || state.planAppliqueId) return;
    garderTenue(userId, jourLocal(), cleContexte({ occasion: state.occasion || "all", workMode: state.workMode, dateContext: state.dateContext, ville: villeTenue }), {
      ids: state.outfit,
      missingCats: state.outfitMissingCats,
      formalityDowngraded: state.outfitFormalityDowngraded,
      occasionRelachee: state.outfitOccasionRelachee,
      noCompleteOutfit: state.outfitNoCompleteOutfit,
      failureReason: state.outfitFailureReason ?? null,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.outfit, state.jourDecalage, state.exploredStyleId, state.planAppliqueId, ready, dressingLoaded, userId]);

  // PARTAGE LA TENUE AFFICHÉE (24/12/2026, tenuesPartagees.ts), aujourd'hui ou un autre jour : « Autre tenue » et « Remplacer » valent
  // ainsi partout. Pas une tenue d'édition fêtes, ni une tenue incomplète.
  useEffect(() => {
    if (!ready || !dressingLoaded || !partageActif || !state.outfit.length || state.exploredStyleId || !state.occasion || state.occasion === "all") return;
    if (state.consultation?.evenement || state.outfitNoCompleteOutfit || state.outfitMissingCats.length) return;
    partager(userId, jourLocal(), contextePartage(state, state.occasion), { ids: state.outfit, empreinte });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.outfit, state.jourDecalage, state.exploredStyleId, ready, dressingLoaded, userId]);
  // ET REPREND CE QU'UN AUTRE ÉCRAN A CHANGÉ, en arrivant sur l'accueil ou sur Tenue. Avant la peinture : jamais l'ancienne d'abord.
  useLayoutEffect(() => {
    if ((state.screen !== "home" && state.screen !== "tenues") || state.consultation || !ready || !dressingLoaded || geoLoading || !vestiaireResolu) return;
    // Calculé tout de suite : l'effet de partage ci-dessus s'exécute avant le rendu suivant, et écrirait sinon l'ancienne tenue par-dessus.
    const alignee = aligner(state);
    if (alignee === state) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState((prev) => (prev === state ? alignee : aligner(prev)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.screen, state.jourDecalage, Boolean(state.consultation), ready, dressingLoaded, geoLoading, vestiaireResolu]);

  // Mémorise la tenue AFFICHÉE pour le jour consulté, avec sa météo : c'est ce
  // que les jours suivants éviteront de reproposer. Jamais pendant l'exploration
  // d'un style (tenue hors profil) ni tant qu'aucune tenue n'existe.
  useEffect(() => {
    if (!ready || !dressingLoaded || !state.outfit.length || state.exploredStyleId) return;
    recommandeesRef.current = ecrireRecommandation(
      userId,
      jourLocal(dateDuJour(state.jourDecalage)),
      { ids: state.outfit, temp: meteoDuJour.temp, label: meteoDuJour.label },
      jourLocal()
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.outfit, state.jourDecalage, state.exploredStyleId, ready, dressingLoaded, userId]);

  // Première tenue : dès que le profil est chargé (la capsule par défaut en
  // dépend) ET que la géolocalisation a fini de se résoudre (succès, échec
  // ou désactivée) — jamais avant, sinon la toute première tenue générée
  // s'appuierait sur une météo de repli qui ne serait plus jamais
  // régénérée automatiquement par la suite (recette 17/08/2026). Ce
  // déclenchement ne dépend pas de l'écran affiché (la redirection post-
  // connexion mène désormais à Accueil, pas à Tenue) : sans
  // withDefaultOccasion ici, l'occasion resterait sur "all" et aucune card
  // n'apparaîtrait cochée à l'ouverture de Tenue.
  useEffect(() => {
    if (ready && dressingLoaded && !geoLoading && vestiaireResolu && !stateRef.current.outfit.length) {
      // La tenue gardée pour aujourd'hui d'abord (tenuesGardees.ts) : recharger ou rouvrir l'app rend la même.
      setState((s) => restaurerOuRegen(withDefaultOccasion(s)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, dressingLoaded, geoLoading, vestiaireResolu, defaultCapsule]);

  // RÉPARATION D'UNE TENUE DEVENUE INCOMPLÈTE (recette du 26/09/2026). Si des
  // pièces de la tenue affichée ne se retrouvent plus — vestiaire rechargé,
  // pièce supprimée du dressing —, elle n'est plus la tenue proposée : on en
  // compose une nouvelle, sur le vivier à jour. Ce n'est pas une alternative
  // demandée, elle ne passe donc pas par le quota. L'exploration d'un style
  // garde sa tenue (elle a son propre tirage).
  useEffect(() => {
    if (!ready || !dressingLoaded || geoLoading || !vestiaireResolu) return;
    const s = stateRef.current;
    if (!s.outfit.length || s.exploredStyleId) return;
    const resolution = [...s.items, ...vestiairePool];
    const perdue = s.outfit.some((id) => !resolution.some((p) => p.id === id));
    if (perdue) setState((st) => regen(st, wardrobePool, weather, capsuleGeneration));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vestiairePool, state.items, ready, dressingLoaded, geoLoading, vestiaireResolu]);

  /*
   * LA TENUE PLANIFIÉE DEVIENT LA TENUE DU JOUR (option C, 30/09/2026,
   * planDuJour.ts) : un plan « Toute la journée », « Matin » ou « Après-midi »
   * du jour consulté remplace la proposition, avec son occasion et son
   * sous-choix. Jamais pendant l'exploration d'un style, jamais par-dessus une
   * tenue déjà portée ce jour-là, jamais un plan écarté. Un plan retiré de
   * Planifier, ou devenu incomplet (pièce sortie du dressing), rend la main à
   * la proposition de Capsela — le rappel du plan dit pourquoi.
   */
  useEffect(() => {
    // La tenue planifiée n'attend PAS la localisation (19/10/2026, signalé : « Capsela compose ta tenue… » au chargement alors qu'une
    // tenue est planifiée pour aujourd'hui) : ses pièces sont fixées, la météo n'y change rien. Seul le retour à la proposition de
    // Capsela (plan retiré) attend la vraie météo, comme toute composition.
    if (!ready || !dressingLoaded || !vestiaireResolu) return;
    const s = stateRef.current;
    if (s.exploredStyleId || s.outfitValidated || s.consultation) return;
    // Les tenues planifiées par la personne d'abord, puis le look de la journée de la valise en cours (valiseDuJour.ts).
    const plans = [...plansDuJour(s.tenuesPlanifiees, jourLocal(dateDuJour(s.jourDecalage))), ...(valiseConsultee?.journee ? [valiseConsultee.journee] : [])];
    const choix = planPourTenueDuJour(plans, [...s.items, ...vestiairePool], s.plansEcartes);
    if (choix?.etat === "applicable") {
      const { plan } = choix;
      // Les retouches de la personne sur la tenue du plan (ajouter une veste, remplacer une pièce) ne sont pas annulées :
      // le plan n'est rejoué que s'il n'est pas déjà la tenue affichée, ou si ses pièces ont changé (doitAppliquerPlan).
      if (!doitAppliquerPlan(s.planAppliqueId, plan, planAppliqueCleRef.current)) return;
      planAppliqueCleRef.current = clePlanApplique(plan);
      setState((st) => ({
        ...st,
        ...sousChoixDuPlan(plan),
        outfit: [...plan.pieceIds],
        outfitMissingCats: [],
        outfitFormalityDowngraded: false,
        outfitOccasionRelachee: false,
        outfitNoCompleteOutfit: false,
        outfitFailureReason: null,
        outfitValidated: false,
        dismissedSuggestions: [],
        occasion: plan.occasion,
        occasionManual: false,
        planAppliqueId: plan.id,
      }));
    } else if (s.planAppliqueId && !geoLoading) {
      planAppliqueCleRef.current = null;
      setState((st) => regen(withDefaultOccasion({ ...st, occasionManual: false }), wardrobePool, meteoDuJour, capsuleGeneration));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.tenuesPlanifiees, state.jourDecalage, state.items, state.outfit.length, state.plansEcartes, vestiairePool, ready, dressingLoaded, geoLoading, vestiaireResolu, valiseConsultee?.journee?.id, valiseConsultee?.journee?.pieceIds.join(",")]);

  // Changer de style (ou de genre) redéfinit la capsule par défaut, donc le
  // vivier de suggestions : la tenue affichée doit suivre immédiatement.
  // Sans ça, elle restait celle de l'ancien style jusqu'à la prochaine
  // action — l'effet d'amorçage ci-dessus ne régénère que lorsque
  // state.outfit est vide, ce qui n'est plus le cas après le premier
  // chargement (signalé le 28/08/2026).
  //
  // Ajustement pendant le rendu, comme l'invalidation de l'exploration plus
  // haut, et non un effet : la régénération reçoit wardrobePool et weather
  // directement, déjà recalculés pour le nouveau style. Les références
  // poolRef/weatherRef, elles, ne sont mises à jour que par un effet — s'en
  // servir ici régénérerait la tenue sur l'ancien vivier.
  const [dernierStyleRegenKey, setDernierStyleRegenKey] = useState(profileStyleKey);
  if (profileStyleKey !== dernierStyleRegenKey) {
    setDernierStyleRegenKey(profileStyleKey);
    if (ready && dressingLoaded && !geoLoading) {
      setState((s) => {
        // Aucune tenue encore générée : l'effet d'amorçage s'en charge.
        if (!s.outfit.length) return s;
        // Exploration en cours : la tenue affichée vient délibérément d'un
        // autre style que celui du profil, la remplacer serait un contresens.
        // Si l'exploration est devenue caduque, le bloc ligne ~350 l'a déjà
        // annulée et ce garde-fou ne s'applique donc plus.
        if (s.exploredStyleId) return s;
        return regen(s, wardrobePool, weather, capsuleGeneration);
      });
    }
  }

  // UNE AUTRE VILLE, UNE AUTRE TENUE DU JOUR (02/12/2026, signalé à Kuala Lumpur : un manteau de laine par 26°). La tenue du jour n'était
  // composée qu'une fois, puis gardée pour la journée : changer de ville gardait celle de la ville d'avant. Dès que la météo de la nouvelle
  // ville est connue (geoLoading fini), la tenue est rendue pour cette ville — celle déjà gardée pour elle aujourd'hui, sinon une nouvelle
  // (restaurerOuRegen, clé de contexte avec la ville). Même ajustement pendant le rendu que pour le style, ci-dessus.
  const [derniereVilleRegen, setDerniereVilleRegen] = useState(villeTenue);
  if (!geoLoading && villeTenue !== derniereVilleRegen) {
    setDerniereVilleRegen(villeTenue);
    if (ready && dressingLoaded) {
      setState((s) => (!s.outfit.length || s.exploredStyleId || s.jourDecalage !== 0 ? s : restaurerOuRegen(s, wardrobePool, weather, capsuleGeneration)));
    }
  }

  const go = (screen: Screen) => setState((s) => ({ ...s, screen }));
  /** Ouvre le formulaire d'ajout, ou Premium quand la limite gratuite est atteinte (cf. openAdd). */
  const ouvrirAjout = (ouvrir: (s: AppState) => AppState) =>
    setState((s) =>
      peutAjouter(etatPremiumRef.current, s.items.length)
        ? ouvrir(s)
        : { ...s, premiumReturn: s.screen, premiumOrigine: null, screen: "premium" }
    );

  /**
   * Confirmation « Pièce ajoutée à ton dressing » (27/09/2026), refermée
   * seule après quelques secondes. Le délai vit ici, pas dans le composant
   * qui l'affiche : `actions` est recréé à chaque rendu, un effet qui en
   * dépendrait relancerait son minuteur à chaque rendu de l'app. Ne referme
   * que SA confirmation : un second ajout entre-temps garde la sienne.
   */
  /**
   * Écrit les quatre saisons d'une pièce déjà enregistrée (migration 0040).
   * Un échec — attendu tant que la migration n'est pas exécutée — retire les
   * saisons de l'état local : l'écran montre alors ce qui est réellement en
   * base, la valeur à trois choix, plutôt qu'un détail que le prochain
   * chargement effacerait. Et il le dit (reportDressingError).
   */
  const enregistrerSaisons = (id: number, saisons: CapsuleSeason[]) => {
    updateDressingItemSaisons(id, saisons).catch((err) => {
      setState((st) => ({ ...st, items: st.items.map((it) => (it.id === id ? { ...it, saisons: undefined } : it)) }));
      reportDressingError("updateDressingItemSaisons", err);
    });
  };

  /**
   * Écrit la longueur des manches d'une pièce (migration 0042). Un échec —
   * attendu tant que la migration n'est pas exécutée — remet l'état local à la
   * valeur d'avant : l'écran montre ce qui est réellement en base. Et il le
   * dit (reportDressingError). N'est appelé que lorsque la valeur change.
   */
  const enregistrerManches = (id: number, manches: Manches | null, avant: Manches | undefined) => {
    updateDressingItemManches(id, manches).catch((err) => {
      setState((st) => ({ ...st, items: st.items.map((it) => (it.id === id ? { ...it, manches: avant } : it)) }));
      reportDressingError("updateDressingItemManches", err);
    });
  };

  /** Écrit le motif d'une pièce (migration 0051) : même règle que les manches — un échec remet l'état d'avant et se dit. */
  const enregistrerMotif = (id: number, motif: Motif | null, avant: Motif | undefined) => {
    updateDressingItemMotif(id, motif).catch((err) => {
      setState((st) => ({ ...st, items: st.items.map((it) => (it.id === id ? { ...it, motif: avant } : it)) }));
      reportDressingError("updateDressingItemMotif", err);
    });
  };

  /**
   * Écrit la longueur ou la couche d'une pièce (migration 0062) : même règle que le motif — un échec remet l'état d'avant et se dit ; tant
   * que la migration n'est pas exécutée, rien n'est écrit et les deux champs ne sont plus proposés (formeDisponible).
   */
  const enregistrerForme = (
    id: number,
    champ: { longueur: Longueur | null } | { couche: Couche | null },
    avant: { longueur: Longueur | undefined } | { couche: Couche | undefined }
  ) => {
    updateDressingItemForme(id, champ).catch((err) => {
      setState((st) => ({ ...st, items: st.items.map((it) => (it.id === id ? { ...it, ...avant } : it)) }));
      reportDressingError("updateDressingItemForme", err);
    });
  };

  /** Pièces importées dont l'insertion est en cours : la limite gratuite les compte déjà (stateRef n'est à jour qu'au rendu suivant). */
  const piecesImporteesEnVol = useRef(0);

  const annoncerPieceAjoutee = (nom: string) => {
    const annonce = { nom, jeton: Date.now() };
    setState((st) => ({ ...st, pieceAjoutee: annonce }));
    setTimeout(() => setState((st) => (st.pieceAjoutee === annonce ? { ...st, pieceAjoutee: null } : st)), 4200);
  };

  const actions: Actions = {
    go,
    startOnb: () => setState((s) => ({ ...s, screen: "onboarding", onbStep: 0 })),
    goWelcome: () => go("welcome"),
    goAuth: () => go("auth"),
    enterApp: () => go("home"),
    goHome: () => go("home"),
    goWardrobe: () => setState((s) => ({ ...s, filtrePieces: null, screen: "wardrobe" })),
    goDernieresPieces: () => go("dernieresPieces"),
    goCapsule: () => go("capsule"),
    goTenues: () =>
      setState((s) => {
        const next: AppState = { ...s, screen: "tenues" };
        // Un jour à venir sans tenue attend sa météo : l'effet du jour consulté le compose.
        return next.outfit.length || next.jourDecalage > 0 ? next : regen(withDefaultOccasion(next));
      }),
    choisirJour: (n) => {
      const cible = borneJour(n);
      const s = stateRef.current;
      if (cible === s.jourDecalage) return;
      tenuesParJourRef.current.set(jourLocal(dateDuJour(s.jourDecalage)), instantaneTenue(s));
      const gardee = tenuesParJourRef.current.get(jourLocal(dateDuJour(cible)));
      setState((st) =>
        gardee
          ? { ...st, ...gardee, jourDecalage: cible }
          : {
              ...st,
              jourDecalage: cible,
              outfit: [],
              outfitMissingCats: [],
              outfitFormalityDowngraded: false,
              outfitOccasionRelachee: false,
              outfitNoCompleteOutfit: false,
              outfitFailureReason: null,
              outfitValidated: false,
              dismissedSuggestions: [],
              planAppliqueId: null,
              occasion: occasionParDefaut(profile.prefs, dateDuJour(cible), paysCalendrier),
              occasionManual: false,
            }
      );
    },
    goHistory: () => go("history"),
    goCalendrier: () => go("calendrier"),
    planifierPour: (decalage) =>
      setState((s) => ({ ...s, planJour: Math.max(1, decalage), planRetour: "calendrier", planComposition: null, screen: "planifier" })),
    // Ouverture ordinaire (barre du bas, cartes) : aucun retour particulier.
    goPlanifier: () => setState((s) => ({ ...s, planRetour: null, planJour: null, planDirect: false, screen: "planifier" })),
    // Depuis l'accueil de Planifier lui-même (menu d'actions flottant), pas d'écran de retour : le parcours revient à cet accueil.
    planifierDirect: (depuis = "home") => setState((s) => ({ ...s, planRetour: depuis === "planifier" ? null : depuis, planJour: null, planComposition: null, planDirect: true, screen: "planifier" })),
    oublierPlanDirect: () => setState((s) => (s.planDirect ? { ...s, planDirect: false } : s)),
    goNeverWorn: () => go("neverworn"),
    // « Mes pièces » est fusionné dans le Dressing (14/10/2026) : le filtre (catégorie, couleur venue de Tenue) s'applique à la grille du Dressing.
    // L'aperçu d'une pièce (ApercuPiece, 14/10/2026) et l'ouverture « fiche en feuille » à part sont retirés le 13/11/2026 : plus aucun
    // écran ne les ouvrait (harmonisation des fiches) — la feuille courte (VuePiece) et openItem les remplacent.
    fermerFicheSuggestion: () => setState((s) => (s.ficheSuggestion ? { ...s, ficheSuggestion: null } : s)),
    goWardrobePieces: (filtre) => setState((s) => ({ ...s, filtrePieces: filtre ?? null, screen: "wardrobe" })),
    // Ouvrir Mes looks depuis le Dressing repart à neuf ; seul le retour du détail d'un look retrouve le filtre et le défilement.
    goLooks: () => {
      oublierContexte("looks");
      go("looks");
    },
    ongletDressing: (onglet) => go(onglet),
    // LE RETOUR DU PROFIL NE MÉMORISE JAMAIS UN DE SES SOUS-ÉCRANS (25/09).
    // Avant : revenir de « Modifier » au profil enregistrait « Modifier »
    // comme écran de retour, et le chevron du profil y renvoyait — profil →
    // édition → profil → édition, en boucle. Depuis un sous-écran du profil,
    // on garde l'écran d'où l'on était venu au départ.
    goProfile: () =>
      setState((s) => ({
        ...s,
        profileReturn: SOUS_ECRANS_PROFIL.has(s.screen) ? s.profileReturn : s.screen,
        screen: "profile",
      })),
    goPreferences: (section) =>
      setState((s) => {
        const dejaLa = s.screen === "preferences";
        return {
          ...s,
          preferencesReturn: dejaLa ? s.preferencesReturn : s.screen,
          preferencesSection: section ?? null,
          preferencesDirect: dejaLa ? false : Boolean(section),
          screen: "preferences",
        };
      }),
    closePreferences: () =>
      setState((s) =>
        s.preferencesSection && !s.preferencesDirect
          ? { ...s, preferencesSection: null }
          : { ...s, screen: s.preferencesReturn, preferencesSection: null, preferencesDirect: false }
      ),
    goAccount: () =>
      setState((s) => ({
        ...s,
        preferencesReturn: s.screen === "preferences" ? s.preferencesReturn : s.screen,
        preferencesSection: "compte",
        preferencesDirect: s.screen !== "preferences",
        screen: "preferences",
      })),
    goLegal: () => setState((s) => ({ ...s, legalReturn: s.screen === "legal" ? s.legalReturn : s.screen, screen: "legal" })),
    goAdminCatalogue: () => setState((s) => ({ ...s, screen: "adminCatalogue" })),
    goNotifications: () =>
      setState((s) => ({ ...s, notificationsRetour: s.screen === "notifications" ? s.notificationsRetour : s.screen, screen: "notifications" })),
    quitterNotifications: () => setState((s) => ({ ...s, screen: s.notificationsRetour || "home" })),
    goPremium: (origine) =>
      setState((s) => ({
        ...s,
        premiumReturn: s.screen === "premium" ? s.premiumReturn : s.screen,
        premiumOrigine: origine ?? null,
        screen: "premium",
      })),
    goAvisStyliste: () => go("avisStyliste"),
    ouvrirValise: async (id) => {
      const ouvrir = () =>
        setState((s) => ({ ...s, valiseOuverte: id, valiseRetour: s.screen === "valise" ? s.valiseRetour : s.screen, screen: "valise" }));
      const versPremium = () =>
        setState((s) => ({ ...s, premiumReturn: s.screen === "premium" ? s.premiumReturn : s.screen, premiumOrigine: "valise", screen: "premium" }));
      // LA LIMITE DE VALISES GARDÉES (23/11/2026, premium.ts) : une NOUVELLE valise, en offre gratuite, au-delà de deux gardées, ouvre
      // Premium ; rouvrir une valise déjà gardée n'est jamais limité.
      if (id === null && !peutCreerValise(etatPremiumRef.current, stateRef.current.valises.length)) return versPremium();
      const decision = decisionAcces("PREPARER_VALISE", etatPremiumRef.current, false);
      if (decision === "acces") return ouvrir();
      if (decision === "gate") return versPremium();
      const etat = await actions.verifierEtatPremium();
      if (decisionAcces("PREPARER_VALISE", etat, true) === "acces") ouvrir();
      else versPremium();
    },
    quitterValise: () => setState((s) => ({ ...s, screen: s.valiseRetour ?? "home", valiseRetour: null, valiseOuverte: null })),
    afficherValise: (id) => setState((s) => ({ ...s, valiseOuverte: id })),
    sauverValise: (v) => {
      // « Valise enregistrée » (centre de notifications, 12/11/2026) : à la première sauvegarde d'une valise, pas à chaque retouche.
      if (!stateRef.current.valises.some((x) => x.id === v.id)) noterNotifications(notifValiseEnregistree(v));
      garderValisesLocales(userId, avecValise(stateRef.current.valises, v));
      setState((s) => ({ ...s, valises: avecValise(s.valises, v) }));
      if (!userId || !isSupabaseConfigured) {
        setState((s) => ({ ...s, valiseStatut: "appareil" }));
        return;
      }
      // Un instant après la dernière modification (plusieurs retraits ne font
      // qu'une écriture), et à la file : une valise pas encore acceptée par le
      // compte ne doit pas y être insérée deux fois.
      const attente = minuteursValise.current.get(v.id);
      if (attente) clearTimeout(attente);
      minuteursValise.current.set(
        v.id,
        setTimeout(() => {
          minuteursValise.current.delete(v.id);
          fileValises.current = fileValises.current.then(async () => {
            const idActuel = idsValisesCompte.current.get(v.id) ?? v.id;
            const courante = stateRef.current.valises.find((x) => x.id === idActuel);
            if (!courante) return;
            const r = await enregistrerValise(userId, courante);
            if (r.ok && r.id !== courante.id) {
              idsValisesCompte.current.set(courante.id, r.id);
              const renomme = (x: ValiseGardee) => (x.id === courante.id ? { ...x, id: r.id } : x);
              garderValisesLocales(userId, stateRef.current.valises.map(renomme));
              setState((s) => ({ ...s, valises: s.valises.map(renomme), valiseOuverte: s.valiseOuverte === courante.id ? r.id : s.valiseOuverte }));
            }
            setState((s) => ({ ...s, valiseStatut: r.ok ? "compte" : "appareil" }));
          });
        }, 500)
      );
    },
    supprimerValise: (id) => {
      const idCompte = idsValisesCompte.current.get(id) ?? id;
      const reste = stateRef.current.valises.filter((x) => x.id !== id && x.id !== idCompte);
      garderValisesLocales(userId, reste);
      setState((s) => ({ ...s, valises: s.valises.filter((x) => x.id !== id && x.id !== idCompte), valiseOuverte: s.valiseOuverte === id ? null : s.valiseOuverte }));
      void supprimerValiseDuCompte(idCompte);
    },
    definirPhotoAvis: (photo) => {
      const avant = avisStylisteRef.current.photo;
      if (avant && avant.url !== photo?.url) URL.revokeObjectURL(avant.url);
      jetonAvisRef.current += 1;
      analyseAvisEnCoursRef.current = false;
      const suivant: SessionAvisStyliste = { photo, analyse: { etat: "inactive" }, enregistrement: "aucun" };
      avisStylisteRef.current = suivant;
      setAvisStyliste(suivant);
    },
    revenirAApercuAvis: () => {
      if (analyseAvisEnCoursRef.current) return;
      const suivant: SessionAvisStyliste = { photo: avisStylisteRef.current.photo, analyse: { etat: "inactive" }, enregistrement: "aucun" };
      avisStylisteRef.current = suivant;
      setAvisStyliste(suivant);
    },
    lancerAvisStyliste: () => {
      const photo = avisStylisteRef.current.photo;
      if (!photo || analyseAvisEnCoursRef.current) return;
      analyseAvisEnCoursRef.current = true;
      const jeton = ++jetonAvisRef.current;
      avisStylisteRef.current = { photo, analyse: { etat: "en_cours" }, enregistrement: "aucun" };
      setAvisStyliste(avisStylisteRef.current);
      void demanderAvis(photo.fichier, contexteDepuisProfil(profile)).then((r) => {
        if (jeton !== jetonAvisRef.current) return;
        analyseAvisEnCoursRef.current = false;
        const suivant: SessionAvisStyliste = {
          photo,
          enregistrement: "aucun",
          analyse: r.ok
            ? { etat: "reussie", analyseId: r.analyseId, avis: r.avis, dressing: r.dressing, reconnaissance: r.reconnaissance, restants: r.restants }
            : { etat: "echouee", code: r.code, raison: r.raison },
        };
        avisStylisteRef.current = suivant;
        setAvisStyliste(suivant);
        // ENREGISTREMENT AUTOMATIQUE (26/09/2026, brief « Mes avis de
        // styliste ») : un avis reçu rejoint le Journal sans geste de plus —
        // il apparaît en tête de la section. La décision d'origine (§14,
        // action volontaire) est levée ; l'avis reste supprimable depuis son
        // détail, photo comprise. Un échec est dit à l'écran, avec Réessayer.
        if (r.ok) actions.enregistrerAvisStyliste();
      });
    },
    enregistrerAvisStyliste: () => {
      const session = avisStylisteRef.current;
      if (session.analyse.etat !== "reussie" || session.enregistrement === "en_cours" || session.enregistrement === "fait") return;
      if (!userId) {
        avisStylisteRef.current = { ...session, enregistrement: "echec" };
        setAvisStyliste(avisStylisteRef.current);
        return;
      }
      const analyse = session.analyse;
      const jeton = jetonAvisRef.current;
      avisStylisteRef.current = { ...session, enregistrement: "en_cours" };
      setAvisStyliste(avisStylisteRef.current);
      void enregistrerAvis(userId, {
        analyseId: analyse.analyseId,
        avis: analyse.avis,
        pieces: analyse.dressing,
        photo: session.photo?.fichier ?? null,
      }).then((enregistre) => {
        if (enregistre) setAvisEnregistres(null); // relu au prochain affichage du Journal
        if (jeton !== jetonAvisRef.current) return;
        avisStylisteRef.current = { ...avisStylisteRef.current, enregistrement: enregistre ? "fait" : "echec", avisEnregistreId: enregistre?.id };
        setAvisStyliste(avisStylisteRef.current);
        // La reconnaissance suit l'avis, dans une écriture à part.
        if (enregistre && analyse.reconnaissance.length) synchroniserReconnaissance();
      });
    },
    corrigerReconnaissanceAvis: (index, pieceId) => {
      const session = avisStylisteRef.current;
      if (session.analyse.etat !== "reussie") return;
      avisStylisteRef.current = { ...session, analyse: { ...session.analyse, reconnaissance: appliquerChoix(session.analyse.reconnaissance, index, pieceId) } };
      setAvisStyliste(avisStylisteRef.current);
      synchroniserReconnaissance();
    },
    reessayerReconnaissanceJournal: () => synchroniserReconnaissance(),
    corrigerReconnaissanceEnregistree: async (avisId, index, pieceId) => {
      const avis = avisEnregistres?.find((a) => a.id === avisId);
      if (!avis) return false;
      const corrigee = appliquerChoix(avis.reconnaissance, index, pieceId);
      const remplacer = (r: VetementReconnu[]) => setAvisEnregistres((l) => (l ? l.map((a) => (a.id === avisId ? { ...a, reconnaissance: r } : a)) : l));
      remplacer(corrigee);
      const ok = await enregistrerReconnaissanceAvis(avisId, corrigee);
      // Refusée : la correction est retirée — l'écran ne montre jamais ce qui n'est pas gardé.
      if (!ok) remplacer(avis.reconnaissance);
      return ok;
    },
    chargerAvisEnregistres: () => {
      if (!userId) {
        setAvisEnregistres([]);
        return;
      }
      avisChargesLeRef.current = Date.now();
      void listerAvis(userId).then(setAvisEnregistres);
    },
    avisEnregistresPerimes: () => avisChargesLeRef.current > 0 && Date.now() - avisChargesLeRef.current > AVIS_A_RELIRE_APRES_MS,
    photoNonChargee: () => {
      if (Date.now() - dernierForcageRef.current < 60_000) return;
      dernierForcageRef.current = Date.now();
      rafraichirPhotos(true);
    },
    ouvrirAvisEnregistre: (id) => {
      setAvisEnregistreActifId(id);
      setAvisEnregistreRetour(stateRef.current.screen === "avisTous" ? "avisTous" : "history");
      go("avisEnregistre");
    },
    fermerAvisEnregistre: () => go(avisEnregistreRetour),
    goAvisTous: () => go("avisTous"),
    supprimerAvisEnregistre: async (id) => {
      const avis = avisEnregistres?.find((a) => a.id === id);
      if (!avis) return false;
      const ok = await supprimerAvis(avis);
      if (ok) setAvisEnregistres((l) => (l ? l.filter((a) => a.id !== id) : l));
      return ok;
    },
    verifierEtatPremium: async () => {
      const simule = process.env.NODE_ENV !== "production" ? lireProfilSimule() : null;
      if (simule) return etatSimule(simule);
      if (!isSupabaseConfigured || !userId) return "inconnu";
      // À ARBITRER: délai maximal de la vérification (valeur réversible : 5 s).
      const delai = new Promise<EtatPremium>((resolve) => setTimeout(() => resolve("inconnu"), 5000));
      const etat = await Promise.race([fetchEtatPremium(userId), delai]);
      if (etat !== "inconnu") setEtatPremium(etat);
      return etat;
    },
    premiumConfirmeParLeStore: () => setEtatPremium("premium"),
    backFromLegal: () => setState((s) => ({ ...s, screen: s.legalReturn || "profile" })),
    openLegalDoc: (slug) => setState((s) => ({ ...s, legalDoc: slug })),
    closeLegalDoc: () => setState((s) => ({ ...s, legalDoc: null })),
    goLogin: () =>
      setState((s) => ({ ...s, loginRetour: s.screen === "onboarding" || s.screen === "welcome" ? s.screen : "auth", screen: "login" })),
    quitterConnexion: () => setState((s) => ({ ...s, screen: s.loginRetour })),
    goProfileSetup: (stepKey = "genre", fromEdit = false, options) =>
      setState((s) => ({
        ...s,
        screen: "profileSetup",
        profileSetupStep: stepKey,
        profileSetupFromEdit: fromEdit,
        profileSetupEnchainer: Boolean(options?.enchainer),
        profileSetupReturn: options?.retour ?? s.screen,
      })),
    // LIMITE DU DRESSING GRATUIT À L'OUVERTURE DU FORMULAIRE (25/09/2026,
    // refonte Dressing : « aucune possibilité silencieuse d'ajouter une 21e
    // pièce »). saveItem refusait déjà la 21e pièce, mais EN SILENCE, après
    // la photo et la saisie : depuis l'Accueil, la Tenue, la Capsule, « Mes
    // pièces » ou la création de look, le formulaire s'ouvrait puis
    // n'enregistrait rien. Les trois portes d'entrée du formulaire mènent
    // désormais à Premium d'emblée. Même règle, même source (peutAjouter) :
    // un droit inconnu n'applique aucune limite ; la garde de saveItem reste.
    openAdd: () => ouvrirAjout((s) => ({ ...s, screen: "add" })),
    openImporterTenue: () => ouvrirAjout((s) => ({ ...s, screen: "importerTenue" })),
    ajouterPieceImportee: async (piece) => {
      // La limite se relit à chaque pièce : le dressing grandit pendant l'import.
      if (!peutAjouter(etatPremiumRef.current, stateRef.current.items.length + piecesImporteesEnVol.current)) return null;
      const saisons = piece.saisons ?? [];
      piecesImporteesEnVol.current += 1;
      try {
        if (isSupabaseConfigured && userId) {
          const item = await insertDressingItem(userId, piece);
          const creee: Item = { ...item, saisons, manches: piece.manches, motif: piece.motif };
          setState((st) => ({ ...st, items: [creee, ...st.items] }));
          enregistrerSaisons(item.id, saisons);
          if (piece.manches) enregistrerManches(item.id, piece.manches, undefined);
          if (piece.motif) enregistrerMotif(item.id, piece.motif, undefined);
          return creee;
        }
        let creee: Item | null = null;
        setState((st) => {
          creee = { id: Math.max(0, ...st.items.map((i) => i.id)) + 1, ...piece };
          return { ...st, items: [creee, ...st.items] };
        });
        return creee;
      } catch (err) {
        reportDressingError("insertDressingItem", err);
        return null;
      } finally {
        piecesImporteesEnVol.current -= 1;
      }
    },
    openAddBag: () => ouvrirAjout((s) => ({ ...s, screen: "add", addCat: "sac", addName: "Sac " })),
    // `laPhotoDecide` (12/10/2026, « Mes pièces ») : la catégorie n'est qu'une valeur de départ — la catégorie lue sur la photo la remplace
    // (une robe ajoutée depuis « Sacs » devient une robe) ; un choix de la personne dans le formulaire, lui, n'est jamais écrasé.
    // Par défaut (Créer un look : « Ajouter un sac »), la catégorie est un choix, la photo ne la change pas.
    openAddForCategory: (cat, options) =>
      ouvrirAjout((s) => ({ ...s, addCat: cat, addCatTouched: !options?.laPhotoDecide, addReturn: s.screen, screen: "add" })),
    openAddEtRevenir: () => ouvrirAjout((s) => ({ ...s, addReturn: s.screen, screen: "add" })),
    ajouterPieceNonReconnue: (cat, nom) =>
      ouvrirAjout((s) => ({
        ...s,
        addCat: cat,
        addCatTouched: true,
        // Touché : la suggestion automatique de nom ne l'écrase pas.
        addName: nom,
        addNameTouched: nom.length > 0,
        addReturn: s.screen,
        screen: "add",
      })),
    addBack: () =>
      setState((s) => ({
        ...s,
        replacingId: null,
        editingId: null,
        addReturn: null,
        // Un nom prérempli depuis un avis ne survit pas à l'abandon : il
        // réapparaîtrait au prochain ajout, sans rapport avec lui.
        ...(s.addReturn === "avisStyliste" || s.addReturn === "avisEnregistre" ? { addName: "", addNameTouched: false } : {}),
        screen: s.addReturn || (s.editingId != null ? "piece" : "wardrobe"),
      })),
    setAuthName: (v) => setState((s) => ({ ...s, authName: v })),

    onbBack: () =>
      setState((s) => (s.onbStep === 0 ? { ...s, screen: "welcome" } : { ...s, onbStep: s.onbStep - 1 })),
    // Cinq écrans (05/10/2026) : le dernier (index 4) est celui du compte ; son bouton mène au formulaire d'inscription.
    onbNext: () =>
      setState((s) => (s.onbStep >= ONBOARDING_SLIDES.length - 1 ? { ...s, screen: "auth" } : { ...s, onbStep: s.onbStep + 1 })),
    // « Passer » va à l'écran du compte (le dernier), sans repasser par les explications.
    // Le dernier écran (le compte), quel que soit le nombre d'écrans (6 depuis le 20/11/2026, Planifier ajouté).
    onbPasser: () => setState((s) => ({ ...s, onbStep: ONBOARDING_SLIDES.length - 1 })),
    onbAller: (etape) => setState((s) => ({ ...s, onbStep: Math.max(0, Math.min(ONBOARDING_SLIDES.length - 1, Math.round(etape))) })),

    // Historique : la fiche en feuille depuis toutes les pages (04/11/2026, demandé : « elle s'ouvre dans une bottom sheet sans logo »),
    // remplacée le 13/11/2026 par une page (arbitré dans la mission « Harmonisation du système de fiches » : une feuille courte, puis
    // une vraie page, jamais deux feuilles l'une sur l'autre). La position de l'écran d'origine est gardée (memoireEcrans).
    // Une SUGGESTION ouvre sa fiche de suggestion, la même partout (13/11/2026, FicheSuggestionGlobale) ; une pièce du dressing, la fiche
    // complète, en PAGE depuis le 13/11/2026 (mission « Harmonisation du système de fiches », arbitré : « une vraie page ») — avant, une
    // feuille presque plein écran (FicheEnFeuille, 15/10/2026). Son retour ramène à l'écran d'origine, à sa position (memoireEcrans).
    // Depuis la fiche d'une pièce (enchaînement), l'écran de retour reste celui d'origine.
    // DEPUIS UNE FEUILLE, UNE PAGE (03/12/2026, signalé : « On s'était dit qu'un clic depuis une feuille ouvrait une page entière ») : « Voir
    // la pièce » dans la feuille d'une pièce (VuePiece) ouvrait, pour une suggestion, la fiche de suggestion — une seconde feuille, contre
    // l'arbitrage du 13/11/2026 (une feuille courte, puis une vraie page). Elle ouvre désormais la page de la pièce, en mode suggestion.
    openItem: (id, suggested = false, depuisFeuille = false) =>
      setState((s) =>
        suggested && !depuisFeuille && s.screen !== "piece"
          ? { ...s, ficheSuggestion: { id, ecran: s.screen } }
          : { ...s, activeId: id, activeSuggested: suggested, pieceReturn: s.screen === "piece" ? s.pieceReturn : s.screen, screen: "piece" }
      ),
    openItemOutfits: (id, suggested = true, variations) =>
      setState((s) => ({
        ...s,
        activeId: id,
        activeSuggested: suggested,
        itemOutfitsReturn: s.screen,
        ideesTenuesPretes: variations ? { pivotId: id, variations } : null,
        screen: "itemOutfits",
      })),
    // Détail d'une idée de look (27/09/2026) : les idées de la page
    // précédente et sa pastille sont gardées, le retour les retrouve telles
    // quelles — jamais un nouveau tirage.
    // La fiche d'une pièce du look, ouverte d'ici, déplace activeId et
    // pieceReturn : le retour vers « Comment porter … ? » les rétablit, sans
    // quoi la page afficherait les idées de la dernière pièce ouverte et la
    // fiche d'origine reviendrait au détail du look.
    openIdeeLook: (pivotId, variations, famille, look) =>
      setState((s) => ({
        ...s,
        ideesTenuesPretes: { pivotId, variations, famille },
        ideeLookActive: {
          pivotId,
          ...look,
          avant: s.screen === "ideeLook" && s.ideeLookActive ? s.ideeLookActive.avant : { activeSuggested: s.activeSuggested, pieceReturn: s.pieceReturn },
        },
        screen: "ideeLook",
      })),
    closeIdeeLook: () =>
      setState((s) =>
        s.ideeLookActive
          ? { ...s, activeId: s.ideeLookActive.pivotId, ...s.ideeLookActive.avant, screen: "itemOutfits" }
          : { ...s, screen: "itemOutfits" }
      ),
    // « Enregistrer dans mes looks » : la même écriture que « J'adore cette
    // tenue », sans doublon ni suppression (enregistrerTenueSiAbsente).
    enregistrerIdeeLook: (ids, occasion) => enregistrerTenueSiAbsente(ids, occasion),
    voterSuggestion: (pieceId, etat) => enregistrerVote(pieceId, etat),
    pasPourMoi: (pieceId, retirer = false) => {
      const t = retirer ? retirerPasPourMoi(pasPourMoiRef.current, pieceId) : ajouterPasPourMoi(pasPourMoiRef.current, pieceId, new Date());
      pasPourMoiRef.current = t;
      setPasPourMoiTable(t);
      ecrirePasPourMoi(userId, t);
      setState((st) =>
        retirer
          ? { ...st, suggestedExcluded: votesRef.current[String(pieceId)] ? st.suggestedExcluded : st.suggestedExcluded.filter((id) => id !== pieceId) }
          : st.suggestedExcluded.includes(pieceId) ? st : { ...st, suggestedExcluded: [...st.suggestedExcluded, pieceId] }
      );
    },
    basculerIdeeLook: (ids, occasion) => {
      const cle = clePieces(ids).join(",");
      const existant = stateRef.current.savedLooks.find((l) => clePieces(l.pieceIds).join(",") === cle);
      if (!existant) return enregistrerTenueSiAbsente(ids, occasion);
      setState((st) => ({ ...st, savedLooks: st.savedLooks.filter((l) => l.id !== existant.id) }));
      if (isSupabaseConfigured && userId) deleteSavedLook(existant.id).catch((err) => reportDressingError("deleteSavedLook", err));
    },
    consulterTenue: (ids, occasion, planId, evenement) =>
      setState((s) => ({
        ...s,
        consultation: s.consultation ? { ...s.consultation, evenement: evenement ?? null } : {
          evenement: evenement ?? null,
          avant: {
            outfit: s.outfit,
            outfitMissingCats: s.outfitMissingCats,
            outfitFormalityDowngraded: s.outfitFormalityDowngraded,
            outfitOccasionRelachee: s.outfitOccasionRelachee,
            outfitNoCompleteOutfit: s.outfitNoCompleteOutfit,
            outfitFailureReason: s.outfitFailureReason,
            outfitValidated: s.outfitValidated,
            occasion: s.occasion,
            occasionManual: s.occasionManual,
            dismissedSuggestions: s.dismissedSuggestions,
            planAppliqueId: s.planAppliqueId,
          },
        },
        outfit: ids,
        outfitMissingCats: [],
        outfitFormalityDowngraded: false,
        outfitOccasionRelachee: false,
        outfitNoCompleteOutfit: false,
        outfitFailureReason: null,
        outfitValidated: false,
        occasion,
        occasionManual: true,
        dismissedSuggestions: [],
        // Le rappel d'un plan ne vaut que pour la tenue du plan : une autre tenue consultée ne l'affiche pas.
        planAppliqueId: planId ?? null,
        screen: "tenues",
      })),
    // La slide suivante de l'ordre du jour, tirée quand on arrive sur l'avant-dernière (17/10/2026, completerCarrousel).
    etendreCarrousel: () =>
      setState((s) => {
        if (s.jourDecalage !== 0 || !s.carrousel || s.carrousel.cle !== cleCarrousel) return s;
        const slideDuJour = s.outfit.length ? slideDeLOccasion(s.occasion) : null;
        const visibles = Object.keys(s.carrousel.propositions).filter((id) => id !== slideDuJour).length + (slideDuJour ? 1 : 0);
        const suite = completerCarrousel(s, cleCarrousel, visibles + 1);
        return (suite.carrousel?.tentees?.length ?? 0) === (s.carrousel.tentees?.length ?? 0) ? s : suite;
      }),
    remplacerDansProposition: (slide, ancienId, nouvelId) =>
      setState((s) => {
        const courante = s.carrousel?.propositions?.[slide];
        if (!s.carrousel || !courante) return s;
        return { ...s, carrousel: { ...s.carrousel, propositions: { ...s.carrousel.propositions, [slide]: remplacerDansIds(courante, ancienId, nouvelId) } } };
      }),
    autreIdeeSlide: (slide) => autreIdeePour(stateRef.current, slide),
    poserIdeeSlide: (slide, ids) =>
      setState((s) => {
        if (!ids.length || !s.carrousel) return s;
        // La tenue quittée est retenue comme vue (23/12/2026) : le tirage suivant ne la ramène pas tant qu'il en reste d'autres.
        const quittee = clePrincipale(s.carrousel.propositions?.[slide] ?? [], [...s.items, ...vestiaireRef.current]);
        return {
          ...s,
          tenuesVues: quittee ? [...s.tenuesVues, quittee].slice(-30) : s.tenuesVues,
          carrousel: { ...s.carrousel, propositions: { ...s.carrousel.propositions, [slide]: ids } },
        };
      }),
    // Affiche la combinaison choisie sur l'écran Tenue (recette 19/08/2026) :
    // conserve l'occasion correspondante, jamais d'enregistrement comme
    // portée ni de remplacement automatique en dehors de ce clic explicite.
    viewItemOutfit: (ids, occasion) =>
      setState((s) => ({
        ...s,
        outfit: ids,
        outfitMissingCats: [],
        outfitFormalityDowngraded: false,
        outfitOccasionRelachee: false,
        outfitNoCompleteOutfit: false,
        outfitFailureReason: null,
        outfitValidated: false,
        occasion,
        occasionManual: true,
        dismissedSuggestions: [],
        screen: "tenues",
      })),
    removeActive: () => {
      // Correctif 22/08/2026 (même bug que saveItem) : lit stateRef.current
      // directement plutôt qu'une variable remplie par l'updater setState,
      // dont l'exécution n'est pas garantie synchrone.
      const s = stateRef.current;
      if (s.activeSuggested) {
        setState((st) => ({ ...st, suggestedExcluded: [...st.suggestedExcluded, st.activeId], screen: st.pieceReturn }));
        // Retirer une suggestion de la capsule, c'est la rejeter (votesSuggestions.ts, 02/11/2026).
        void enregistrerVote(s.activeId, "rejetee");
        return;
      }
      const deletedId = s.activeId;
      const retiree = s.items.filter((it) => it.id === deletedId);
      const photos = photosDevenuesOrphelines(retiree, s.items.filter((it) => it.id !== deletedId));
      setState((st) => ({ ...st, items: st.items.filter((it) => it.id !== deletedId), screen: st.pieceReturn }));
      if (isSupabaseConfigured && userId) {
        // Suppression best-effort : la pièce reste retirée localement même en cas d'échec réseau.
        deleteDressingItem(deletedId).catch((err) => reportDressingError("deleteDressingItem", err));
        deleteDressingPhotos(photos).catch((err) => reportDressingError("deleteDressingPhotos", err));
      }
    },

    removeItems: (ids) => {
      // Même contrat que removeActive, appliqué à une sélection : retrait
      // local immédiat, puis suppression best-effort en base pièce par pièce.
      // Un échec réseau sur l'une n'empêche pas les autres — et la pièce
      // reste retirée localement, comme pour une suppression unitaire.
      const aRetirer = new Set(ids);
      if (!aRetirer.size) return;
      const avant = stateRef.current.items;
      const photos = photosDevenuesOrphelines(
        avant.filter((it) => aRetirer.has(it.id)),
        avant.filter((it) => !aRetirer.has(it.id))
      );
      setState((st) => ({ ...st, items: st.items.filter((it) => !aRetirer.has(it.id)) }));
      if (isSupabaseConfigured && userId) {
        for (const id of aRetirer) {
          deleteDressingItem(id).catch((err) => reportDressingError("deleteDressingItem", err));
        }
        deleteDressingPhotos(photos).catch((err) => reportDressingError("deleteDressingPhotos", err));
      }
    },

    dismissSuggested: (id) =>
      setState((s) => ({ ...s, suggestedExcluded: [...s.suggestedExcluded, id] })),
    startReplace: (item, retour) =>
      setState((s) => {
        const visuel = resolveItemImage(item);
        // L'illustration d'une pièce sans photo n'est pas SA photo : le formulaire s'ouvre sans photo (22/12/2026).
        const img = visuel.kind === "illustration" ? { url: undefined } : visuel;
        return {
          ...s,
          ...(retour ? { addReturn: retour } : {}),
          replacingId: item.id,
          addName: item.name,
          addNameTouched: true,
          addBrand: item.brand ?? "",
          addCat: item.cat,
          addCatTouched: true,
          addColor: { name: item.color, hex: item.hex },
          addColorTouched: true,
          addSize: null,
          addPhotoUrl: img.url ?? null,
          addPhotoAnalysee: false,
          addPhotoCadrage: null,
          addPhotoDetourage: "repos",
          addSaisons: saisonsDe(item),
          addManches: item.manches ?? null,
          addOccasion: item.occasion ?? [],
          addOccasionTouched: true,
          addShoeType: item.cat === "chaussures" ? item.shoeType ?? null : null,
          addShoeTypeTouched: Boolean(item.shoeType),
          addMatiere: item.matiere ?? null,
          addMatiereTouched: Boolean(item.matiere),
          addManchesTouched: Boolean(item.manches),
          addManchesIA: null,
          addMotif: item.motif ?? null,
          addMotifTouched: Boolean(item.motif),
          addMotifIA: null,
          addLongueur: item.longueur ?? null,
          addLongueurTouched: Boolean(item.longueur),
          addLongueurIA: null,
          addCouche: item.couche ?? null,
          addCoucheTouched: Boolean(item.couche),
          addCoucheIA: null,
          addCoupe: item.coupe ?? null,
          addCoupeTouched: Boolean(item.coupe),
          addSacType: item.cat === "sac" ? item.sacType ?? null : null,
          addSacTypeTouched: Boolean(item.sacType),
          addBijouType: item.cat === "bijou" ? item.bijouType ?? null : null,
          addBijouTypeTouched: Boolean(item.bijouType),
          addAccessoireType: item.cat === "accessoire" ? item.accessoireType ?? null : null,
          addAccessoireTypeTouched: Boolean(item.accessoireType),
          addSubtype: item.subtype ?? null,
          addSubtypeTouched: Boolean(item.subtype),
          screen: "add",
        };
      }),
    proposerMiseAPlat: async (id) => {
      const it = stateRef.current.items.find((x) => x.id === id);
      if (!it?.photoUrl || !isSupabaseConfigured) return { code: "indisponible" as const };
      return detourerPhotoAvecCause(it.photoUrl, "mise_a_plat");
    },
    adopterPhotoMiseAPlat: (id, urlMiseAPlat) => {
      const avant = stateRef.current.items;
      const it = avant.find((x) => x.id === id);
      if (!it) return;
      setState((st) => ({ ...st, items: st.items.map((x) => (x.id === id ? { ...x, photoUrl: urlMiseAPlat } : x)) }));
      if (isSupabaseConfigured && userId) {
        const { id: _id, ...sansId } = it;
        void _id;
        updateDressingItem(id, { ...sansId, photoUrl: urlMiseAPlat })
          .then(() => {
            const orphelines = photosDevenuesOrphelines([it], avant.filter((x) => x.id !== id));
            return deleteDressingPhotos(orphelines);
          })
          .catch((err) => {
            // L'enregistrement a échoué : la pièce retrouve sa photo, et on le dit.
            setState((st) => ({ ...st, items: st.items.map((x) => (x.id === id ? { ...x, photoUrl: it.photoUrl } : x)) }));
            reportDressingError("updateDressingItem (mise à plat)", err);
          });
      }
    },
    ecarterPhotoMiseAPlat: (urlMiseAPlat) => {
      const chemin = dressingPhotoPath(urlMiseAPlat);
      if (chemin && isSupabaseConfigured) deleteDressingPhotos([chemin]).catch((err) => console.error("[dressing] version mise à plat non supprimée", err));
    },
    startEditItem: (item) =>
      setState((s) => {
        const visuel = resolveItemImage(item);
        // L'illustration d'une pièce sans photo n'est pas SA photo : le formulaire s'ouvre sans photo (22/12/2026).
        const img = visuel.kind === "illustration" ? { url: undefined } : visuel;
        return {
          ...s,
          editingId: item.id,
          addName: item.name,
          addNameTouched: true,
          addBrand: item.brand ?? "",
          addCat: item.cat,
          addCatTouched: true,
          addColor: { name: item.color, hex: item.hex },
          addColorTouched: true,
          addSize: item.size ?? null,
          addPhotoUrl: item.photoUrl ?? img.url ?? null,
          addPhotoAnalysee: false,
          addPhotoCadrage: null,
          addPhotoDetourage: "repos",
          addSaisons: saisonsDe(item),
          addManches: item.manches ?? null,
          addOccasion: item.occasion ?? [],
          addOccasionTouched: true,
          addShoeType: item.cat === "chaussures" ? item.shoeType ?? null : null,
          addShoeTypeTouched: Boolean(item.shoeType),
          addMatiere: item.matiere ?? null,
          addMatiereTouched: Boolean(item.matiere),
          addManchesTouched: Boolean(item.manches),
          addManchesIA: null,
          addMotif: item.motif ?? null,
          addMotifTouched: Boolean(item.motif),
          addMotifIA: null,
          addLongueur: item.longueur ?? null,
          addLongueurTouched: Boolean(item.longueur),
          addLongueurIA: null,
          addCouche: item.couche ?? null,
          addCoucheTouched: Boolean(item.couche),
          addCoucheIA: null,
          addCoupe: item.coupe ?? null,
          addCoupeTouched: Boolean(item.coupe),
          addSacType: item.cat === "sac" ? item.sacType ?? null : null,
          addSacTypeTouched: Boolean(item.sacType),
          addBijouType: item.cat === "bijou" ? item.bijouType ?? null : null,
          addBijouTypeTouched: Boolean(item.bijouType),
          addAccessoireType: item.cat === "accessoire" ? item.accessoireType ?? null : null,
          addAccessoireTypeTouched: Boolean(item.accessoireType),
          addSubtype: item.subtype ?? null,
          addSubtypeTouched: Boolean(item.subtype),
          screen: "add",
        };
      }),

    setCatFilter: (k) => setState((s) => ({ ...s, catFilter: k })),

    setAddName: (v) =>
      setState((s) => ({
        ...s,
        addName: v,
        addNameTouched: true,
        addMatiere: s.addMatiereTouched ? s.addMatiere : detectMatiere(v),
        addCoupe: s.addCoupeTouched ? s.addCoupe : detectCoupe(v),
        addSacType: s.addSacTypeTouched ? s.addSacType : detectSacType(v),
        addBijouType: s.addBijouTypeTouched ? s.addBijouType : detectBijouType(v),
        // « Cravate » n'est pas au menu (ACCESSOIRE_TYPES) : la pré-suggérer laisserait le menu sur une valeur absente ; elle se déduit du nom.
        addAccessoireType: s.addAccessoireTypeTouched ? s.addAccessoireType : ((t) => (t === "Cravate" ? null : t))(detectAccessoireType(v)),
        addSubtype: s.addSubtypeTouched ? s.addSubtype : detectSubtype(s.addCat, v),
      })),
    setAddBrand: (v) => setState((s) => ({ ...s, addBrand: v })),
    setAddCat: (k) =>
      setState((s) => {
        const wasBijou = s.addCat === "bijou";
        const isBijou = k === "bijou";
        const addColor = wasBijou !== isBijou
          ? isBijou
            ? { name: PALETTE_BIJOU[0][0], hex: PALETTE_BIJOU[0][1] }
            : { name: PALETTE[0][0], hex: PALETTE[0][1] }
          : s.addColor;
        return {
          ...s,
          addCat: k,
          addCatTouched: true,
          addSize: null,
          addShoeType: null,
          addCoupe: k === "chaussures" ? null : s.addCoupe,
          addColor,
          addSubtype: detectSubtype(k, s.addName),
          addSubtypeTouched: false,
          // Les manches ne suivent que vers une catégorie qui en a : sinon elles repartent à « à préciser ».
          ...(aDesManches(k) ? {} : { addManches: null, addManchesIA: null, addManchesTouched: false }),
          // Un bijou n'a pas de motif.
          ...(aUnMotif(k) ? {} : { addMotif: null, addMotifIA: null, addMotifTouched: false }),
          // La longueur (robe, jupe, manteau) et la couche (veste) ne valent que pour leurs catégories (forme.ts).
          ...(aUneLongueur(k) ? {} : { addLongueur: null, addLongueurIA: null, addLongueurTouched: false }),
          ...(aUneCouche(k) ? {} : { addCouche: null, addCoucheIA: null, addCoucheTouched: false }),
        };
      }),
    setAddColor: (c) => setState((s) => ({ ...s, addColor: c, addColorTouched: true })),
    setAddSize: (v) => setState((s) => ({ ...s, addSize: v })),
    setAddPhoto: (v) => setState((s) => ({ ...s, addPhotoUrl: v })),
    retirerPhotoAjout: () =>
      setState((s) => ({
        ...s,
        ...sansLecturePrecedente(s, true),
        addPhotoUrl: null,
        addPhotoUploading: false,
        addPhotoAnalyzing: false,
        addPhotoAnalysee: false,
        addPhotoCadrage: null,
        addPhotoDetourage: "repos",
      })),
    uploadAddPhoto: (file) => {
      // Aperçu local instantané (URL.createObjectURL) pendant l'upload —
      // jamais ce qui sera persisté au final (cf. photoUrl côté
      // insertDressingItem, uniquement rempli une fois l'URL définitive
      // obtenue ci-dessous).
      setState((s) => ({ ...s, ...(s.addPhotoUrl ? sansLecturePrecedente(s, false) : {}), addPhotoUrl: URL.createObjectURL(file), addPhotoUploading: true, addPhotoAnalysee: false, addPhotoCadrage: null, addPhotoDetourage: "repos" }));
      if (!isSupabaseConfigured || !userId) {
        // Mode démo : pas de Storage à interroger, l'aperçu local reste tel quel.
        setState((s) => ({ ...s, addPhotoUploading: false }));
        return;
      }
      uploadDressingPhoto(userId, file)
        .then((url) => {
          setState((s) => ({ ...s, addPhotoUrl: url, addPhotoUploading: false, addPhotoAnalyzing: true }));
          // Pré-remplissage par photo (recette 22/08/2026, "comment faire pour
          // que l'article ajouté soit pré rempli selon les informations de la
          // photo") — jamais bloquant, jamais imposé : chaque champ n'est
          // appliqué que si l'utilisatrice ne l'a pas déjà modifié elle-même
          // (mêmes drapeaux *Touched que la détection par nom, cf.
          // setAddName ci-dessus). Sous-type/type de chaussure/sac/bijou/
          // accessoire ne sont appliqués que si la catégorie finalement
          // retenue est bien celle que l'IA a analysée (catMatches) — sinon
          // une catégorie choisie manuellement entre-temps hériterait d'un
          // sous-type d'une autre catégorie (ex. "Bermuda" sur une "veste").
          // Le cadrage lu par l'analyse, gardé ICI (12/10/2026) : le relire plus tard dans l'état est faux quand l'écran a déjà confié la photo à
          // l'import et remis l'état à zéro — le détourage partait alors sur la photo d'origine que l'import allait lire (signalé : « la photo a
          // été détourée mais j'ai eu cet écran »).
          let cadrageLu: string | null = null;
          analyzeDressingPhoto(url)
            .then((a) => {
              cadrageLu = a.photoType ?? null;
              setState((s) => {
                // La photo a déjà changé pendant l'analyse (nouvelle prise/
                // import) : suggestion périmée, jamais appliquée à la nouvelle.
                if (s.addPhotoUrl !== url) return { ...s, addPhotoAnalyzing: false };
                // analyzeDressingPhoto rend {} sur un échec : rien n'a alors
                // été analysé, et l'écran ne doit pas dire le contraire.
                const analysee = Boolean(a.cat || a.colorName || a.matiere || a.subtype || a.shoeType || a.manches || a.motif || a.saisons?.length);
                const finalCat = s.addCatTouched ? s.addCat : a.cat ?? s.addCat;
                const catMatches = Boolean(a.cat) && a.cat === finalCat;
                const finalColor = s.addColorTouched || !a.colorName || !a.colorHex ? s.addColor : { name: a.colorName, hex: a.colorHex };
                const finalMatiere = s.addMatiereTouched ? s.addMatiere : a.matiere ?? s.addMatiere;
                // Manches lues sur la photo : seulement pour une catégorie qui en a,
                // et jamais par-dessus un choix de l'utilisatrice.
                const finalManches =
                  s.addManchesTouched || !aDesManches(finalCat) || !catMatches ? s.addManches : a.manches ?? s.addManches;
                // Saisons lues sur la photo : une suggestion, jamais par-dessus un choix déjà fait.
                const saisonsLues = s.addSaisons == null && a.saisons?.length ? a.saisons : null;
                const finalSubtype = s.addSubtypeTouched || !catMatches ? s.addSubtype : a.subtype ?? s.addSubtype;
                const finalShoeType = s.addShoeTypeTouched || !catMatches ? s.addShoeType : a.shoeType ?? s.addShoeType;
                return {
                  ...s,
                  addPhotoAnalyzing: false,
                  addPhotoAnalysee: analysee,
                  addPhotoCadrage: a.photoType ?? null,
                  addCat: finalCat,
                  addColor: finalColor,
                  addMatiere: finalMatiere,
                  addManches: finalManches,
                  addManchesIA: !catMatches || !aDesManches(finalCat) ? s.addManchesIA : a.manches ?? s.addManchesIA,
                  // Motif lu sur la photo : jamais pour un bijou, jamais par-dessus un choix de l'utilisatrice.
                  addMotif: s.addMotifTouched || !aUnMotif(finalCat) || !catMatches ? s.addMotif : a.motif ?? s.addMotif,
                  addMotifIA: !catMatches || !aUnMotif(finalCat) ? s.addMotifIA : a.motif ?? s.addMotifIA,
                  // Longueur et couche lues sur la photo (12/11/2026) : seulement pour leurs catégories, jamais par-dessus un choix.
                  addLongueur: s.addLongueurTouched || !aUneLongueur(finalCat) || !catMatches ? s.addLongueur : a.longueur ?? s.addLongueur,
                  addLongueurIA: !catMatches || !aUneLongueur(finalCat) ? s.addLongueurIA : a.longueur ?? s.addLongueurIA,
                  addCouche: s.addCoucheTouched || !aUneCouche(finalCat) || !catMatches ? s.addCouche : a.couche ?? s.addCouche,
                  addCoucheIA: !catMatches || !aUneCouche(finalCat) ? s.addCoucheIA : a.couche ?? s.addCoucheIA,
                  ...(saisonsLues ? { addSaisons: saisonsLues, addSaisonsLues: true } : {}),
                  addSubtype: finalSubtype,
                  addShoeType: finalShoeType,
                  addSacType: s.addSacTypeTouched || !catMatches ? s.addSacType : a.sacType ?? s.addSacType,
                  addBijouType: s.addBijouTypeTouched || !catMatches ? s.addBijouType : a.bijouType ?? s.addBijouType,
                  addAccessoireType:
                    s.addAccessoireTypeTouched || !catMatches ? s.addAccessoireType : a.accessoireType ?? s.addAccessoireType,
                  // Nom composé et occasions recommandées (recette 24/08/2026,
                  // écran "Ajouter une pièce" repensé) — jamais imposés, cf.
                  // addNameTouched/addOccasionTouched.
                  addName: !s.addNameTouched && !s.addName ? suggestName(finalCat, finalSubtype, finalMatiere, finalColor.name) : s.addName,
                };
              });
            })
            .catch(() => setState((s) => ({ ...s, addPhotoAnalyzing: false })))
            // Le détourage vient APRÈS l'analyse : elle lit la photo d'origine, que le détourage ne supprime
            // qu'une fois remplacée. Jamais bloquant — rien n'est affiché de faux si le service n'est pas branché.
            .then(() => {
              // La photo a changé, a été retirée ou confiée à l'import entre-temps : aucun détourage (aucun appel payant, aucun fichier supprimé).
              if (stateRef.current.addPhotoUrl !== url) return;
              setState((s) => (s.addPhotoUrl === url ? { ...s, addPhotoDetourage: "en_cours" } : s));
              // Une nouvelle photo est seulement DÉTOURÉE (11/10/2026) : la mise à plat Photoroom (Flat Lay, deux appels payants) ne se lance plus
              // à chaque ajout mais sur demande, depuis la fiche de la pièce (« Mettre la photo à plat »). Une pièce PORTÉE (lue par l'analyse)
              // n'est pas détourée : le détourage garderait la personne, la photo d'origine reste alors.
              const portee = cadrageLu === "portee" || cadrageLu === "plusieurs";
              (portee ? Promise.resolve(null) : detourerPhoto(url))
                .then((detouree) => {
                // La photo a changé, ou la pièce est déjà enregistrée avec l'original : on n'y touche pas.
                if (stateRef.current.addPhotoUrl !== url) return;
                if (!detouree) {
                  setState((s) => (s.addPhotoUrl === url ? { ...s, addPhotoDetourage: "repos" } : s));
                  return;
                }
                setState((s) => (s.addPhotoUrl === url ? { ...s, addPhotoUrl: detouree, addPhotoDetourage: "fait" } : s));
                // Un seul exemplaire de la photo dans le stockage : l'original part, la détourée reste.
                const chemin = dressingPhotoPath(url);
                if (chemin) deleteDressingPhotos([chemin]).catch((err) => console.error("[dressing] original non supprimé", err));
              });
            });
        })
        .catch((err) => {
          // Échec : jamais persister l'aperçu blob (invalide au rechargement,
          // cf. bug signalé) — repasse à "pas de photo" plutôt qu'une photo cassée.
          setState((s) => ({ ...s, addPhotoUrl: null, addPhotoUploading: false }));
          // Photo qu'on ne sait pas ré-encoder (EXIF et GPS ne partent jamais) :
          // le message dit quoi faire, sans préfixe technique.
          if (err instanceof PhotoNonPreparee) setState((s) => ({ ...s, dressingError: err.message }));
          else reportDressingError("uploadDressingPhoto", err);
        });
    },
    basculerAddSaison: (saison) =>
      setState((s) => ({
        ...s,
        // Aucune saison n'est présélectionnée (09/10/2026) : on part d'une liste
        // vide, et décocher la dernière saison revient à « aucun choix ».
        addSaisonsLues: false,
        addSaisons:
          s.addSaisons?.length === 1 && s.addSaisons[0] === saison ? null : basculerSaison(s.addSaisons ?? [], saison),
      })),
    setAddManches: (m) =>
      setState((s) => ({ ...s, addManches: s.addManches === m ? null : m, addManchesTouched: true })),
    retablirAddManches: () => setState((s) => ({ ...s, addManches: s.addManchesIA, addManchesTouched: false })),
    setAddMotif: (m) => setState((s) => ({ ...s, addMotif: s.addMotif === m ? null : m, addMotifTouched: true })),
    retablirAddMotif: () => setState((s) => ({ ...s, addMotif: s.addMotifIA, addMotifTouched: false })),
    setAddLongueur: (l) => setState((s) => ({ ...s, addLongueur: s.addLongueur === l ? null : l, addLongueurTouched: true })),
    retablirAddLongueur: () => setState((s) => ({ ...s, addLongueur: s.addLongueurIA, addLongueurTouched: false })),
    setAddCouche: (c) => setState((s) => ({ ...s, addCouche: s.addCouche === c ? null : c, addCoucheTouched: true })),
    retablirAddCouche: () => setState((s) => ({ ...s, addCouche: s.addCoucheIA, addCoucheTouched: false })),
    setAddOccasion: (o) =>
      setState((s) => {
        // Une occasion suggérée (en pointillés) qu'on touche devient confirmée ;
        // une confirmée qu'on touche redevient non choisie. Seules les confirmées
        // sont enregistrées (09/10/2026).
        return {
          ...s,
          addOccasion: s.addOccasion.includes(o) ? s.addOccasion.filter((x) => x !== o) : [...s.addOccasion, o],
          addOccasionTouched: true,
        };
      }),
    setAddShoeType: (t) => setState((s) => ({ ...s, addShoeType: t, addShoeTypeTouched: true })),
    setAddMatiere: (m) => setState((s) => ({ ...s, addMatiere: m, addMatiereTouched: true })),
    setAddCoupe: (c) => setState((s) => ({ ...s, addCoupe: c, addCoupeTouched: true })),
    setAddSacType: (t) => setState((s) => ({ ...s, addSacType: t, addSacTypeTouched: true })),
    setAddBijouType: (t) => setState((s) => ({ ...s, addBijouType: t, addBijouTypeTouched: true })),
    setAddAccessoireType: (t) => setState((s) => ({ ...s, addAccessoireType: t, addAccessoireTypeTouched: true })),
    setAddSubtype: (t) => setState((s) => ({ ...s, addSubtype: t, addSubtypeTouched: true })),
    saveItem: () => {
      // Correctif 22/08/2026 (signalé : pièces ajoutées jamais conservées,
      // même sans recharger) — l'ancienne version lisait une variable
      // "pending" censée être remplie PAR l'updater passé à setState, juste
      // après l'appel à setState : React ne garantit pas que l'updater ait
      // déjà tourné à ce moment précis (traitement différé/batché), donc
      // "pending" restait null et insertDressingItem n'était jamais appelée
      // — aucune requête réseau, aucune erreur, la pièce disparaissait
      // silencieusement alors que le formulaire se réinitialisait quand
      // même (d'où le retour à l'écran Dressing qui donnait l'illusion que
      // l'ajout avait fonctionné). Lit maintenant stateRef.current
      // directement (même pattern que poolRef/weatherRef) : aucune
      // dépendance au timing de setState.
      const s = stateRef.current;
      // LIMITE DU DRESSING GRATUIT (24/09/2026). Dernière ligne de défense :
      // l'écran Dressing renvoie déjà vers Premium avant d'ouvrir le
      // formulaire, mais on peut arriver ici par d'autres chemins.
      //
      // Ne s'applique QU'À LA CRÉATION : `editingId` non nul veut dire
      // qu'on modifie une pièce existante, et corriger une pièce déjà saisie
      // n'ajoute rien au dressing. Fermer la modification d'un dressing
      // au-dessus du plafond serait punir quelqu'un pour des pièces qu'il
      // possédait avant la limite.
      if (!s.editingId && !peutAjouter(etatPremiumRef.current, s.items.length)) return;
      // Pas de sauvegarde tant que le type de chaussure n'est pas choisi pour
      // cette catégorie (R-B6), ni tant que le sous-type n'est pas choisi
      // pour une catégorie de SUBTYPE_REQUIRED (vide aujourd'hui).
      // La saison ne bloque plus (27/09/2026, refonte « Ajouter une pièce ») :
      // sans choix, la pièce est enregistrée « toute l'année » (09/10/2026).
      // Un enregistrement est déjà en cours : pas de doublon sur un second appui.
      if (s.addSaving || s.addDone) return;
      // V3 (09/10/2026) : pas d'ajout pendant que Capsela lit la photo, ni sans photo ni nom,
      // ni sans les manches d'une pièce qui en a. À la création seulement : modifier une
      // pièce déjà enregistrée sans manches ne doit pas être bloqué.
      if (s.addPhotoAnalyzing || s.addPhotoDetourage === "en_cours") return;
      if (!s.editingId) {
        if (!s.addPhotoUrl && !s.addName.trim()) return;
        if (aDesManches(s.addCat) && !s.addManches) return;
      }
      if (s.addCat === "chaussures" && !s.addShoeType) return;
      if (SUBTYPE_REQUIRED.includes(s.addCat) && !s.addSubtype) return;
      // Jamais persister l'aperçu local (blob:) : attendre la fin de l'upload
      // Storage plutôt que de sauvegarder une URL qui redeviendrait invalide.
      if (s.addPhotoUploading) return;
      // Modification d'une pièce existante (recette 24/08/2026, PieceScreen
      // "Modifier les informations"/"Changer la photo") : worn/wornPrev/
      // createdAt viennent toujours de la pièce d'origine, jamais du
      // formulaire (qui n'en a pas connaissance) — sinon "Modifier"
      // effacerait silencieusement le statut de port.
      const editingId = s.editingId;
      const addReturn = s.addReturn;
      // La suggestion de la capsule que cette pièce remplace (« Je possède déjà », startReplace), lue avant l'enregistrement.
      const remplacee = editingId == null ? s.replacingId : null;
      // La saison est obligatoire (09/10/2026) : jamais présélectionnée, jamais
      // déduite en silence. L'écran grise le bouton tant qu'aucune n'est choisie.
      const saisons = s.addSaisons ?? [];
      if (saisons.length === 0) return;
      const original = editingId != null ? s.items.find((i) => i.id === editingId) : undefined;
      const base: Omit<Item, "id"> = {
        name: (s.addName || "").trim() || "Nouvelle pièce",
        brand: (s.addBrand || "").trim() || undefined,
        cat: s.addCat,
        color: s.addColor.name,
        hex: s.addColor.hex,
        size: s.addSize,
        // Les quatre saisons choisies, et la valeur à trois choix qui en est
        // déduite : c'est elle seule que lit le moteur (cf. saisons.ts).
        season: seasonDepuisSaisons(saisons),
        saisons,
        manches: aDesManches(s.addCat) ? s.addManches ?? undefined : undefined,
        motif: aUnMotif(s.addCat) ? s.addMotif ?? undefined : undefined,
        longueur: aUneLongueur(s.addCat) ? s.addLongueur ?? undefined : undefined,
        couche: aUneCouche(s.addCat) ? s.addCouche ?? undefined : undefined,
        occasion: (() => {
          return s.addOccasion.length ? s.addOccasion : undefined;
        })(),
        shoeType: s.addCat === "chaussures" ? s.addShoeType || undefined : undefined,
        matiere: s.addMatiere || undefined,
        coupe: s.addCoupe || undefined,
        sacType: s.addCat === "sac" ? s.addSacType || undefined : undefined,
        bijouType: s.addCat === "bijou" ? s.addBijouType || undefined : undefined,
        // Même déduction qu'à la relecture depuis Supabase (accessoireTypeFor) :
        // sans elle, la même casquette n'aurait pas le même type avant et après
        // un rechargement.
        accessoireType: accessoireTypeFor(s.addCat, s.addAccessoireType, (s.addName || "").trim() || "Nouvelle pièce"),
        subtype: s.addSubtype || undefined,
        // Le plafond d'un manteau d'après son sous-type, comme à la relecture (rowToItem, plafondManteau.ts).
        meteoMaxTemp: plafondDuSousType(s.addCat, s.addSubtype, s.addName),
        photoUrl: s.addPhotoUrl || undefined,
        worn: original ? original.worn : null,
        wornPrev: original?.wornPrev,
      };
      // « Ajoutée au dressing » reste affiché un court instant, puis le formulaire se vide et on
      // revient d'où l'on vient — sauf si l'utilisatrice est déjà partie ailleurs entre-temps.
      const quitterApresAjout = () =>
        setTimeout(
          () =>
            setState((st) => {
              const r = resetFields(st);
              return st.screen === "add" ? r : { ...r, screen: st.screen };
            }),
          900
        );
      const resetFields = (st: AppState): AppState => ({
        ...st,
        suggestedExcluded: st.replacingId ? [...st.suggestedExcluded, st.replacingId] : st.suggestedExcluded,
        replacingId: null,
        editingId: null,
        addReturn: null,
        addName: "",
        addNameTouched: false,
        addBrand: "",
        addPhotoUrl: null,
        addPhotoUploading: false,
        addSaving: false,
        addErreur: null,
        addPhotoAnalyzing: false,
        addPhotoAnalysee: false,
        addPhotoCadrage: null,
        addPhotoDetourage: "repos",
        addCatTouched: false,
        addColorTouched: false,
        addMatiere: null,
        addCoupe: null,
        addMatiereTouched: false,
        addManchesTouched: false,
        addCoupeTouched: false,
        addSacType: null,
        addBijouType: null,
        addAccessoireType: null,
        addSacTypeTouched: false,
        addBijouTypeTouched: false,
        addAccessoireTypeTouched: false,
        addSubtype: null,
        addSubtypeTouched: false,
        addSaisons: null,
        addSaisonsLues: false,
        addManches: null,
        addManchesIA: null,
        addMotif: null,
        addMotifIA: null,
        addMotifTouched: false,
        addLongueur: null,
        addLongueurIA: null,
        addLongueurTouched: false,
        addCouche: null,
        addCoucheIA: null,
        addCoucheTouched: false,
        addDone: false,
        addShoeType: null,
        addShoeTypeTouched: false,
        addOccasion: [],
        addOccasionTouched: false,
        screen: addReturn || (editingId != null ? "piece" : "wardrobe"),
      });
      if (editingId != null) {
        // "Changer la photo" laissait l'ancienne dans le bucket, elle aussi
        // sans plus rien pour la désigner. Même règle que pour un retrait :
        // seule une photo personnelle que plus aucune pièce ne référence
        // s'en va.
        const avant = stateRef.current.items;
        const ancienne = avant.find((it) => it.id === editingId);
        const photos =
          ancienne && dressingPhotoPath(ancienne.photoUrl) !== dressingPhotoPath(base.photoUrl)
            ? photosDevenuesOrphelines([ancienne], avant.filter((it) => it.id !== editingId))
            : [];
        setState((st) => ({
          ...resetFields(st),
          items: st.items.map((it) => (it.id === editingId ? { ...it, ...base, id: editingId, createdAt: it.createdAt } : it)),
        }));
        if (isSupabaseConfigured && userId) {
          updateDressingItem(editingId, base).catch((err) => reportDressingError("updateDressingItem", err));
          enregistrerSaisons(editingId, saisons);
          if (base.manches !== original?.manches) enregistrerManches(editingId, base.manches ?? null, original?.manches);
          if (base.motif !== original?.motif) enregistrerMotif(editingId, base.motif ?? null, original?.motif);
          if (base.longueur !== original?.longueur) enregistrerForme(editingId, { longueur: base.longueur ?? null }, { longueur: original?.longueur });
          if (base.couche !== original?.couche) enregistrerForme(editingId, { couche: base.couche ?? null }, { couche: original?.couche });
          deleteDressingPhotos(photos).catch((err) => reportDressingError("deleteDressingPhotos", err));
        }
        return;
      }
      if (isSupabaseConfigured && userId) {
        // Le formulaire reste en place tant que la base n'a pas répondu
        // (09/10/2026) : sur un échec, rien de ce qui a été saisi n'est perdu et
        // l'utilisatrice peut réessayer, au lieu de tout resaisir.
        setState((st) => ({ ...st, addSaving: true, addErreur: null }));
        insertDressingItem(userId, base)
          .then((item) => {
            // La ligne insérée n'a pas encore ses saisons (écriture isolée,
            // cf. updateDressingItemSaisons) : elles sont posées juste après.
            setState((st) => ({ ...st, addSaving: false, addDone: true, items: [{ ...item, saisons, manches: base.manches, motif: base.motif }, ...st.items] }));
            quitterApresAjout();
            annoncerPieceAjoutee(item.name);
            noterNotifications(notifPieceAjoutee(item.id, item.name));
            // « Je possède déjà cette pièce » : la possession n'est enregistrée qu'une fois la pièce du dressing sauvée (02/11/2026).
            if (remplacee != null) void enregistrerVote(remplacee, "possedee");
            enregistrerSaisons(item.id, saisons);
            if (base.manches) enregistrerManches(item.id, base.manches, undefined);
            if (base.motif) enregistrerMotif(item.id, base.motif, undefined);
            if (base.longueur) enregistrerForme(item.id, { longueur: base.longueur }, { longueur: undefined });
            if (base.couche) enregistrerForme(item.id, { couche: base.couche }, { couche: undefined });
          })
          .catch((err) => {
            // Échec réseau/RLS/contrainte : la pièce n'apparaît pas dans le dressing
            // plutôt que d'y exister avec un id local qui ne correspondrait à aucune
            // ligne en base — mais loguée et affichée (reportDressingError).
            reportDressingError("insertDressingItem", err);
            setState((st) => ({
              ...st,
              addSaving: false,
              addErreur: "La pièce n'a pas pu être enregistrée. Tes informations sont conservées : réessaie dans un instant.",
            }));
          });
        return;
      }
      const idLocal = Math.max(0, ...stateRef.current.items.map((i) => i.id)) + 1;
      setState((st) => {
        const item: Item = { id: Math.max(0, ...st.items.map((i) => i.id)) + 1, ...base };
        return { ...st, addDone: true, items: [item, ...st.items] };
      });
      quitterApresAjout();
      annoncerPieceAjoutee(base.name);
      noterNotifications(notifPieceAjoutee(idLocal, base.name));
      if (remplacee != null) void enregistrerVote(remplacee, "possedee");
    },
    dismissDressingError: () => setState((s) => ({ ...s, dressingError: null })),
    fermerPieceAjoutee: () => setState((s) => ({ ...s, pieceAjoutee: null })),

    // Revenir à une occasion déjà vue aujourd'hui rend sa tenue (tenuesGardees.ts) ; une nouvelle occasion est composée.
    // Changer d'occasion sur une tenue d'évènement (édition fêtes, 10/12/2026) : la nouvelle tenue n'est plus celle de l'évènement.
    setOccasion: (o) =>
      setState((s) => restaurerOuRegen({ ...s, occasion: o, occasionManual: true, consultation: s.consultation?.evenement ? { ...s.consultation, evenement: null } : s.consultation })),
    setWorkMode: (m) => setState((s) => restaurerOuRegen({ ...s, workMode: m })),
    setTravelMode: (m) => setState((s) => regen({ ...s, travelMode: m, travelTipDismissed: false })),
    dismissTravelTip: () => setState((s) => ({ ...s, travelTipDismissed: true })),
    setDateContext: (c) => setState((s) => restaurerOuRegen({ ...s, dateContext: c })),
    setCapsuleSeason: (s) => setState((st) => ({ ...st, capsuleSeason: s })),
    setExploredStyle: (id) => setState((st) => ({ ...st, exploredStyleId: id })),
    clearExploredStyle: () => setState((st) => ({ ...st, exploredStyleId: null })),
    // "Voir ma tenue" (Capsule → Tenue) et "Autre tenue" pendant l'exploration
    // (recette 24/08/2026) : même pipeline pur que regen() (computeDefaultCapsule
    // → generateOutfitWithFallback), mais sur la capsule du style exploré —
    // jamais wardrobePool/profile.styles, jamais regen() lui-même. Un seul
    // tirage aléatoire par appel (comme generateOutfit) : rappelé tel quel,
    // "Autre tenue" produit donc naturellement un nouveau tirage.
    viewExploredOutfit: () =>
      setState((s) => {
        const tirage = tirerTenueExploree(s);
        if (!tirage) return s;
        const { choix: result } = tirage;
        // Première ouverture : la candidate convient. Ensuite, une autre base ou rien, comme la tenue du jour (23/12/2026).
        if (s.screen === "tenues" && s.outfit.length && !tirage.autre) return { ...s, autreTenueIndisponible: clePrincipale(s.outfit, [...s.items, ...vestiaireRef.current]) || null };
        return {
          ...s,
          tenuesVues: s.screen === "tenues" && s.outfit.length ? [...s.tenuesVues, clePrincipale(s.outfit, [...s.items, ...vestiaireRef.current])].slice(-30) : s.tenuesVues,
          outfit: result.ids,
          outfitMissingCats: result.missingCats,
          outfitFormalityDowngraded: result.formalityDowngraded,
          outfitOccasionRelachee: result.occasionRelachee,
          outfitNoCompleteOutfit: result.noCompleteOutfit,
          outfitFailureReason: result.reason ?? null,
          outfitValidated: false,
          dismissedSuggestions: [],
          screen: "tenues",
        };
      }),
    swapPiece: (id, cat) =>
      setState((s) => {
        const outfitItems = s.outfit
          .map((oid) => findPiece(poolRef.current, oid, vestiaireRef.current))
          .filter((it): it is Item => Boolean(it));
        return {
          ...s,
          outfit: swapOutfitPiece(outfitItems, poolRef.current, id, cat, s.occasion || "all", s.workMode, s.dateContext, weatherRef.current),
          dismissedSuggestions: [],
        };
      }),
    addPieceToOutfit: (id) =>
      setState((s) => (s.outfit.includes(id) ? s : { ...s, outfit: [...s.outfit, id] })),
    remplacerDansTenue: (ancienId, nouvelId) =>
      setState((s) =>
        s.outfit.includes(nouvelId) || !s.outfit.includes(ancienId) ? s : { ...s, outfit: s.outfit.map((id) => (id === ancienId ? nouvelId : id)) }
      ),
    removePieceFromOutfit: (id) =>
      setState((s) => ({ ...s, outfit: s.outfit.filter((oid) => oid !== id) })),
    requestCatalogImage,
    // "Régénérer" = proposer une autre combinaison, jamais générer de
    // nouveaux visuels (recette 19/08/2026) : conserve météo/occasion/
    // présentiel-télétravail/capsule/profil (déjà les seules entrées de
    // regen()), et essaie plusieurs tirages pour éviter de retomber tout de
    // suite sur exactement la même combinaison (comparaison par ensemble
    // d'ids, ordre indifférent) — sans garantie absolue si peu d'options
    // existent, jamais bloquant.
    // VARIATION RÉELLE (recette du 26/09/2026). La garde d'avant — identité
    // stricte des ids, 5 essais — laissait passer la même tenue avec un autre
    // bijou. `choisirVariation` juge sur les pièces principales et évite les
    // tenues déjà vues dans la session ou refusées aujourd'hui (« Pas pour
    // moi »). Chaque candidate reste produite par le moteur, toutes règles
    // comprises.
    //
    // SECOURS PAR LA CAPSULE (arbitrage de la propriétaire, même jour) : si le
    // dressing seul ne permet aucune autre base — la priorité au réel verrouille
    // le socle dès qu'une catégorie a une pièce réelle —, un second tour tire
    // dans le dressing PRIVÉ des pièces principales réelles de la tenue quittée,
    // complété par la capsule entière. Là où il reste d'autres pièces réelles,
    // elles priment toujours (priorité au réel intacte, moteur inchangé) ; là
    // où il n'en reste pas, la capsule prend le relais. Les filtres durs
    // (météo, occasion, formalité, R-B*) ne bougent pas.
    regenOutfit: () => setState(calculerAutreTenue),
    autreTenueExiste: () => {
      const s = stateRef.current;
      const exploree = tirerTenueExploree(s);
      return exploree ? exploree.autre : calculerAutreTenue(s).outfit !== s.outfit;
    },
    dismissOutfitSuggestion: (key) =>
      setState((s) => ({ ...s, dismissedSuggestions: [...s.dismissedSuggestions, key] })),
    wearOutfitToday: (sauf) => {
      // Correctif 22/08/2026 (même bug que saveItem, cf. son commentaire) :
      // tout est lu depuis stateRef.current avant l'appel à setState, jamais
      // depuis une variable remplie par l'updater lui-même.
      // `sauf` n'est une liste que lorsqu'un écran la passe : appelée directement en `onClick`, l'action reçoit l'événement.
      const exclus = new Set(Array.isArray(sauf) ? sauf : []);
      const s0 = stateRef.current;
      const s = exclus.size ? { ...s0, outfit: s0.outfit.filter((id) => !exclus.has(id)) } : s0;
      // Garde anti double-clic (recette 19/08/2026) : une fois déjà
      // validée, un second appel n'enregistre jamais une deuxième entrée.
      // Le Journal fait foi (09/12/2026, tenuePorteeLe) : une tenue déjà portée aujourd'hui — app rouverte, état en mémoire perdu — n'est
      // jamais enregistrée deux fois ; la validation d'hier, elle, ne bloque plus aujourd'hui (l'app restée ouverte passé minuit).
      if (tenuePorteeLe(s.history, s0.outfit, Date.now(), [...exclus])) {
        if (!s.outfitValidated) setState((st) => ({ ...st, outfitValidated: true }));
        return;
      }
      if (s.outfitValidated && porteeLe(s.history, Date.now())) return;
      // Un jour à venir ne se porte pas (navigation par date) : l'écran n'en
      // propose pas l'action, et le Journal n'enregistre que le jour même.
      if (s.jourDecalage > 0) return;
      // R-B9 — défense en profondeur : une veste/un manteau seul sans base ne peut pas être validé comme porté.
      const outfitPieces = s.outfit.map((id) => findPiece(poolRef.current, id, vestiaireRef.current)).filter((it): it is Item => Boolean(it));
      if (violatesOuterwearRule(outfitPieces)) return;
      const wornUpdates = s.items
        .filter((it) => s.outfit.includes(it.id))
        .map((it) => ({ id: it.id, worn: 0, wornPrev: it.worn }));
      const entry: HistoryEntry = {
        id: "h" + Date.now(),
        ts: Date.now(),
        pieceIds: [...s.outfit],
        occasion: s.occasion || "all",
        temp: weatherRef.current.temp,
        weatherLabel: weatherRef.current.label,
      };
      setState((st) => ({
        ...st,
        items: st.items.map((it) => (s.outfit.includes(it.id) ? { ...it, wornPrev: it.worn, worn: 0 } : it)),
        outfitValidated: true,
        lookCount: st.lookCount + 1,
        history: [entry, ...st.history],
      }));
      if (isSupabaseConfigured && userId) {
        // Persistance best-effort, en parallèle du state déjà mis à jour ci-dessus :
        // un échec réseau ne doit jamais bloquer la validation de la tenue à l'écran.
        if (wornUpdates.length) updateDressingItemWorn(wornUpdates).catch((err) => reportDressingError("updateDressingItemWorn", err));
        insertOutfitHistoryEntry(userId, entry).catch((err) => reportDressingError("insertOutfitHistoryEntry", err));
      }
    },
    porterCesPieces: (ids, occasion, sauf) => {
      // LA TENUE DU JOUR elle-même : le chemin habituel (outfitValidated, garde anti double-clic).
      const s = stateRef.current;
      if (cleSlideIds(ids) === cleSlideIds(s.outfit)) return actions.wearOutfitToday(sauf);
      // UNE PROPOSITION DU CARROUSEL (17/11/2026, « Porter cette tenue » sur chaque slide de l'accueil) : la tenue entre au Journal telle
      // qu'elle est, sans devenir la tenue du jour (le carrousel et la tenue du jour ne bougent pas). Une seule tenue portée par jour.
      if (s.jourDecalage > 0 || s.outfitValidated || porteeLe(s.history, instantPresent())) return;
      const exclus = new Set(sauf ?? []);
      const portees = ids.filter((id) => !exclus.has(id));
      const pieces = portees.map((id) => findPiece(poolRef.current, id, vestiaireRef.current)).filter((it): it is Item => Boolean(it));
      if (!pieces.length || violatesOuterwearRule(pieces)) return;
      const wornUpdates = s.items.filter((it) => portees.includes(it.id)).map((it) => ({ id: it.id, worn: 0, wornPrev: it.worn }));
      const entry: HistoryEntry = {
        id: "h" + instantPresent(),
        ts: instantPresent(),
        pieceIds: portees,
        occasion,
        temp: weatherRef.current.temp,
        weatherLabel: weatherRef.current.label,
      };
      setState((st) => ({
        ...st,
        items: st.items.map((it) => (portees.includes(it.id) ? { ...it, wornPrev: it.worn, worn: 0 } : it)),
        lookCount: st.lookCount + 1,
        history: [entry, ...st.history],
      }));
      if (isSupabaseConfigured && userId) {
        if (wornUpdates.length) updateDressingItemWorn(wornUpdates).catch((err) => reportDressingError("updateDressingItemWorn", err));
        insertOutfitHistoryEntry(userId, entry).catch((err) => reportDressingError("insertOutfitHistoryEntry", err));
      }
    },
    annulerPorteeDuJour: () => {
      // « ANNULER » APRÈS « PORTER CETTE TENUE » (17/11/2026) : la dernière tenue portée aujourd'hui quitte le Journal, ses pièces
      // reprennent leur date de port d'avant (wornPrev), la tenue du jour redevient à porter.
      const s = stateRef.current;
      const entree = porteeLe(s.history, instantPresent());
      if (!entree) return;
      const ids = new Set(entree.pieceIds);
      const restaures = s.items.filter((it) => ids.has(it.id)).map((it) => ({ id: it.id, worn: it.wornPrev === undefined ? null : it.wornPrev }));
      setState((st) => ({
        ...st,
        items: st.items.map((it) => (ids.has(it.id) ? { ...it, worn: it.wornPrev === undefined ? null : it.wornPrev } : it)),
        outfitValidated: false,
        lookCount: Math.max(0, st.lookCount - 1),
        history: st.history.filter((h) => h !== entree && h.id !== entree.id),
      }));
      if (isSupabaseConfigured && userId) {
        if (restaures.length) updateDressingItemWorn(restaures).catch((err) => reportDressingError("updateDressingItemWorn", err));
        deleteOutfitHistoryAt(userId, entree.ts).catch((err) => reportDressingError("deleteOutfitHistoryAt", err));
      }
    },
    wearPieceToday: (id) => {
      const s = stateRef.current;
      const target = s.items.find((it) => it.id === id);
      const wornUpdate = target ? { id: target.id, worn: 0, wornPrev: target.worn } : null;
      const entry: HistoryEntry = { id: "h" + Date.now(), ts: Date.now(), pieceIds: [id], occasion: s.occasion || "all" };
      setState((st) => ({
        ...st,
        items: st.items.map((it) => (it.id === id ? { ...it, wornPrev: it.worn, worn: 0 } : it)),
        lookCount: st.lookCount + 1,
        history: [entry, ...st.history],
      }));
      if (isSupabaseConfigured && userId) {
        if (wornUpdate) updateDressingItemWorn([wornUpdate]).catch((err) => reportDressingError("updateDressingItemWorn", err));
        insertOutfitHistoryEntry(userId, entry).catch((err) => reportDressingError("insertOutfitHistoryEntry", err));
      }
    },
    choisirRevente: async (id, choix) => {
      const avant = stateRef.current.items.find((it) => it.id === id);
      if (!avant) return false;
      const precedent = avant.revente;
      const poser = (valeur: ChoixRevente | undefined) =>
        setState((st) => ({ ...st, items: st.items.map((it) => (it.id === id ? { ...it, revente: valeur } : it)) }));
      poser(choix ?? undefined);
      if (!isSupabaseConfigured || !userId) return true;
      try {
        await updateDressingItemRevente(id, choix);
        return true;
      } catch (err) {
        // Cas attendu tant que la migration 0035 n'est pas exécutée : la
        // colonne n'existe pas. Pas de bandeau global — l'écran le dit.
        console.error("[dressing] échec updateDressingItemRevente", err);
        poser(precedent);
        return false;
      }
    },
    wearActiveToday: () => {
      const s = stateRef.current;
      const target = s.items.find((it) => it.id === s.activeId);
      const wornUpdate = target ? { id: target.id, worn: 0, wornPrev: target.worn } : null;
      const entry: HistoryEntry = { id: "h" + Date.now(), ts: Date.now(), pieceIds: [s.activeId], occasion: s.occasion || "all" };
      setState((st) => ({
        ...st,
        items: st.items.map((it) => (it.id === st.activeId ? { ...it, wornPrev: it.worn, worn: 0 } : it)),
        lookCount: st.lookCount + 1,
        history: [entry, ...st.history],
      }));
      if (isSupabaseConfigured && userId) {
        if (wornUpdate) updateDressingItemWorn([wornUpdate]).catch((err) => reportDressingError("updateDressingItemWorn", err));
        insertOutfitHistoryEntry(userId, entry).catch((err) => reportDressingError("insertOutfitHistoryEntry", err));
      }
    },
    correctPiece: (id) => {
      const s = stateRef.current;
      const target = s.items.find((it) => it.id === id);
      const worn = target ? (target.wornPrev === undefined ? null : target.wornPrev) : null;
      const wornUpdate = target ? { id, worn } : null;
      setState((st) => ({
        ...st,
        items: st.items.map((it) => (it.id === id ? { ...it, worn } : it)),
        lookCount: Math.max(0, st.lookCount - 1),
      }));
      if (wornUpdate && isSupabaseConfigured && userId) updateDressingItemWorn([wornUpdate]).catch((err) => reportDressingError("updateDressingItemWorn", err));
    },
    correctActive: () => {
      const s = stateRef.current;
      const target = s.items.find((it) => it.id === s.activeId);
      const worn = target ? (target.wornPrev === undefined ? null : target.wornPrev) : null;
      const wornUpdate = target ? { id: s.activeId, worn } : null;
      setState((st) => ({
        ...st,
        items: st.items.map((it) => (it.id === st.activeId ? { ...it, worn } : it)),
        lookCount: Math.max(0, st.lookCount - 1),
      }));
      if (wornUpdate && isSupabaseConfigured && userId) updateDressingItemWorn([wornUpdate]).catch((err) => reportDressingError("updateDressingItemWorn", err));
    },
    reWear: (ids, options) =>
      setState((s) => ({
        ...s,
        outfit: ids.filter((id) => findPiece(poolRef.current, id, vestiaireRef.current)),
        outfitValidated: false,
        screen: options?.rester ? s.screen : "tenues",
      })),

    openOpinionShare: (source) => setState((s) => ({ ...s, avisSource: source ?? null, screen: "opinionShare" })),
    // Retour à l'écran d'où l'on vient : la tenue du jour, ou le plan partagé.
    closeOpinionShare: () =>
      setState((s) =>
        s.avisSource?.plan
          ? { ...s, planARouvrir: s.avisSource.plan, avisSource: null, screen: "planifier" }
          : s.avisSource?.retour === "planifier"
            ? { ...s, avisSource: null, screen: "planifier" }
            : s.avisSource?.retour === "home"
              ? { ...s, avisSource: null, screen: "home" }
              : { ...s, avisSource: null, screen: "tenues" }
      ),
    oublierPlanARouvrir: () => setState((s) => (s.planARouvrir ? { ...s, planARouvrir: null } : s)),
    adapterPlan: (plan, ids, notes, depuis) => setState((s) => ({ ...s, planAAdapter: { plan, ids, notes }, planRetour: depuis, planJour: null, screen: "planifier" })),
    oublierPlanAAdapter: () => setState((s) => (s.planAAdapter ? { ...s, planAAdapter: null } : s)),
    planifierComposition: (ids, demain, options) =>
      setState((s) => ({ ...s, planComposition: { pieceIds: ids, demain, jour: options?.jour ?? null, occasion: options?.occasion ?? null }, planRetour: null, planJour: null, screen: "planifier" })),
    oublierPlanComposition: () => setState((s) => (s.planComposition ? { ...s, planComposition: null } : s)),
    setTenuesPlanifiees: (maj) => setState((s) => ({ ...s, tenuesPlanifiees: maj(s.tenuesPlanifiees) })),
    // Un look de valise (plan virtuel, valiseDuJour.ts) s'ouvre dans sa valise, pas dans Planifier.
    ouvrirPlan: (t, depuis) =>
      estPlanValise(t.id)
        ? void actions.ouvrirValise(t.id.slice(PREFIXE_PLAN_VALISE.length).split(":")[0])
        : setState((s) => ({ ...s, planARouvrir: t, planRetour: depuis, planJour: null, screen: "planifier" })),
    // Pas une « autre tenue » au sens du quota : on revient à la proposition
    // du jour, avec l'occasion de « Mon rythme ». regen écarte le plan.
    // Pendant un séjour, le look de valise quitté compte comme vu (22/10/2026) : « Autre tenue » ne le reproposera qu'après les autres.
    voirAutreProposition: () =>
      setState((s) => {
        if (!s.planAppliqueId) return s;
        const quittee = clePrincipale(s.outfit, [...s.items, ...vestiaireRef.current]);
        const suivant = versLookDeValise(s, new Set([...s.tenuesVues, quittee])) ?? regen(withDefaultOccasion({ ...s, occasionManual: false }));
        return { ...suivant, tenuesVues: quittee ? [...s.tenuesVues, quittee].slice(-30) : s.tenuesVues };
      }),
    planifierLeJour: (decalage) =>
      setState((s) => ({ ...s, planJour: decalage, planRetour: "tenues", planComposition: null, screen: "planifier" })),
    oublierPlanJour: () => setState((s) => (s.planJour != null ? { ...s, planJour: null } : s)),
    quitterPlanifier: () => setState((s) => ({ ...s, screen: s.planRetour ?? "home", planRetour: null })),
    oublierPlanRetour: () => setState((s) => (s.planRetour ? { ...s, planRetour: null } : s)),

    goCreateLook: (seedId) =>
      setState((s) => ({
        ...s,
        lookDraftIds: seedId != null ? [seedId] : [],
        lookDraftName: "",
        lookDraftOccasion: "all",
        // Par défaut, la saison calendaire du jour : la même règle que la capsule (currentSeasonKey), aucune nouvelle.
        lookDraftSaison: currentSeasonKey(),
        lookDraftHumeur: null,
        lookDraftDismissed: [],
        screen: "createLook",
      })),
    cancelCreateLook: () => go("wardrobe"),
    toggleLookDraftPiece: (id) =>
      setState((s) => {
        const piece = s.items.find((i) => i.id === id);
        if (!piece) return s;
        if (s.lookDraftIds.includes(id)) {
          return { ...s, lookDraftIds: s.lookDraftIds.filter((x) => x !== id), lookDraftDismissed: [] };
        }
        // Picker "Créer un look" (recette 13/08/2026) : Bijoux se sélectionne
        // à volonté (plusieurs pièces simultanées, sans plafond) ; hauts/pulls
        // gardent l'exception layering existante (2 pièces max, éviction FIFO
        // au-delà) ; toute autre catégorie reste à sélection unique — choisir
        // une nouvelle pièce y remplace celle déjà retenue dans la même catégorie.
        let next: number[];
        if (piece.cat === "bijou") {
          next = [...s.lookDraftIds, id];
        } else if (piece.cat === "haut" || piece.cat === "pull") {
          const layerIds = s.lookDraftIds.filter((x) => {
            const it = s.items.find((i) => i.id === x);
            return it && (it.cat === "haut" || it.cat === "pull");
          });
          const trimmed = layerIds.length >= 2 ? s.lookDraftIds.filter((x) => x !== layerIds[0]) : s.lookDraftIds;
          next = [...trimmed, id];
        } else {
          next = [...s.lookDraftIds.filter((x) => s.items.find((i) => i.id === x)?.cat !== piece.cat), id];
        }
        return { ...s, lookDraftIds: next, lookDraftDismissed: [] };
      }),
    setLookDraftName: (v) => setState((s) => ({ ...s, lookDraftName: v })),
    setLookDraftOccasion: (o) =>
      setState((s) => ({ ...s, lookDraftOccasion: s.lookDraftOccasion === o ? "all" : o, lookDraftDismissed: [] })),
    setLookDraftSaison: (saison) => setState((s) => ({ ...s, lookDraftSaison: saison, lookDraftDismissed: [] })),
    setLookDraftHumeur: (h) => setState((s) => ({ ...s, lookDraftHumeur: s.lookDraftHumeur === h ? null : h })),
    dismissLookDraftSuggestion: (key) =>
      setState((s) => ({ ...s, lookDraftDismissed: [...s.lookDraftDismissed, key] })),
    // Persistance saved_looks (recette 23/08/2026, signalé : les looks
    // enregistrés disparaissaient au rechargement — jamais persistés jusque
    // là, contrairement à dressing_items/outfit_history). Même prudence que
    // saveItem : on attend l'id réel renvoyé par Supabase avant d'ajouter le
    // look au state, pour qu'une suppression dans la même session (id encore
    // local) ne cible jamais une ligne qui n'existe pas encore en base.
    /**
     * Avis rapide sur la tenue du jour.
     *
     * OPTIMISTE, ET C'EST DÉLIBÉRÉ : le state passe avant l'appel réseau,
     * parce qu'un avis est un geste d'une seconde et qu'attendre la base
     * ferait clignoter le bouton. En cas d'échec, l'état local est REVENU en
     * arrière plutôt que laissé à mentir — c'est exactement le défaut que
     * cette fonctionnalité corrige.
     *
     * Repasser le même verdict le RETIRE : un avis se révise, et sans ce
     * geste il n'existerait aucun moyen de revenir sur un tap involontaire.
     *
     * Hors Supabase (mode démo), l'avis vit en mémoire : la tenue s'affiche,
     * le bouton répond, rien n'est écrit. Pas de faux message d'erreur pour
     * une session qui n'a pas de compte.
     */
    setOutfitFeedback: (verdict, sauf) => {
      const s = stateRef.current;
      // L'avis du jour porte sur la tenue d'aujourd'hui (outfit_feedback, clé jour).
      if (!s.outfit.length || s.jourDecalage > 0) return;
      const pieceIds = clePieces(s.outfit);
      const jour = jourLocal();
      const avant = s.outfitFeedbackDuJour;
      const { liste: apres, retire } = appliquerAvis(avant, { jour, pieceIds, verdict });
      setState((st) => ({ ...st, outfitFeedbackDuJour: apres }));
      // « J'adore » ENREGISTRE LE LOOK (recette du 26/09/2026) : un avis sans
      // conséquence n'en était pas un. Idempotent — jamais deux copies —, et
      // retirer l'avis ne supprime pas le look : il vit désormais dans « Mes
      // looks », où elle peut le retirer elle-même.
      if (verdict === "adore" && !retire) {
        const exclus = new Set(Array.isArray(sauf) ? sauf : []);
        enregistrerTenueSiAbsente(s.outfit.filter((id) => !exclus.has(id)), s.occasion);
      }
      if (!isSupabaseConfigured || !userId) return;
      const occasion = s.occasion && s.occasion !== "all" ? s.occasion : null;
      const ecriture = retire
        ? deleteOutfitFeedback(userId, jour, pieceIds)
        : upsertOutfitFeedback(userId, { pieceIds, occasion, verdict });
      ecriture.catch((err) => {
        reportDressingError(retire ? "deleteOutfitFeedback" : "upsertOutfitFeedback", err);
        // Retour en arrière : mieux vaut un bouton qui n'a pas pris que la
        // trace d'un avis jamais enregistré.
        setState((st) => ({ ...st, outfitFeedbackDuJour: avant }));
      });
    },
    saveLook: async () => {
      const s = stateRef.current;
      // Un look doit rassembler au moins 2 pièces pour avoir du sens.
      if (s.lookDraftIds.length < 2) return "refuse";
      // R-B9 — seule règle bloquante : une veste/un manteau seul sans pièce de base ne peut pas être enregistré.
      const draftPieces = s.lookDraftIds.map((id) => s.items.find((i) => i.id === id)).filter((it): it is Item => Boolean(it));
      if (violatesOuterwearRule(draftPieces)) return "refuse";
      const now = new Date();
      const defaultName =
        "Look du " + now.getDate().toString().padStart(2, "0") + "/" + (now.getMonth() + 1).toString().padStart(2, "0");
      const base: Omit<SavedLook, "id"> = {
        name: s.lookDraftName.trim() || defaultName,
        pieceIds: [...s.lookDraftIds],
        createdAt: Date.now(),
        occasion: s.lookDraftOccasion !== "all" ? s.lookDraftOccasion : undefined,
        source: "created",
      };
      // Le brouillon n'est vidé qu'APRÈS l'écriture (15/10/2026) ; l'écran reste celui de la création, qui confirme lui-même.
      const resetDraft = (st: AppState): AppState => ({
        ...st,
        lookDraftIds: [],
        lookDraftName: "",
        lookDraftOccasion: "all",
        lookDraftHumeur: null,
        lookDraftDismissed: [],
      });
      if (isSupabaseConfigured && userId) {
        try {
          const look = await insertSavedLook(userId, base);
          setState((st) => ({ ...resetDraft(st), savedLooks: [look, ...st.savedLooks] }));
          noterNotifications(notifLookSauvegarde(look.id, look.name));
          return "ok";
        } catch (err) {
          console.error("[looks] échec insertSavedLook", err);
          return "erreur";
        }
      }
      const look: SavedLook = { id: "look" + Date.now(), ...base };
      setState((st) => ({ ...resetDraft(st), savedLooks: [look, ...st.savedLooks] }));
      noterNotifications(notifLookSauvegarde(look.id, look.name));
      return "ok";
    },
    // "Enregistrer cette tenue" (Tenue du jour, recette 23/08/2026) — atterrit
    // dans Dressing → Mes looks, mais à la différence de "Créer un look"
    // (dressing réel uniquement), peut mélanger pièces possédées et
    // suggestions capsule non encore achetées : c'est la tenue du jour
    // telle quelle qu'on enregistre, pas une sélection filtrée (décision
    // 23/08/2026). Toggle : un second clic sur une tenue déjà enregistrée
    // retire le look correspondant plutôt que d'en créer un doublon.
    renommerLook: async (id, nom) => {
      const propre = nom.trim().slice(0, 60);
      const avant = stateRef.current.savedLooks.find((l) => l.id === id);
      if (!avant || !propre || propre === avant.name) return Boolean(avant && propre);
      const poser = (name: string) => setState((st) => ({ ...st, savedLooks: st.savedLooks.map((l) => (l.id === id ? { ...l, name } : l)) }));
      poser(propre);
      if (!isSupabaseConfigured || !userId) return true;
      try {
        await renommerSavedLook(id, propre);
        return true;
      } catch (err) {
        console.error("[looks] échec renommerSavedLook", err);
        poser(avant.name);
        return false;
      }
    },
    toggleSaveOutfitLook: (sauf) => {
      const s = stateRef.current;
      const exclus = new Set(Array.isArray(sauf) ? sauf : []);
      const ids = s.outfit.filter((id) => !exclus.has(id));
      if (ids.length < 2) return;
      const key = [...ids].sort((a, b) => a - b).join(",");
      const existing = s.savedLooks.find(
        (l) => l.source === "saved" && [...l.pieceIds].sort((a, b) => a - b).join(",") === key
      );
      if (existing) {
        setState((st) => ({ ...st, savedLooks: st.savedLooks.filter((l) => l.id !== existing.id) }));
        if (isSupabaseConfigured && userId) {
          deleteSavedLook(existing.id).catch((err) => reportDressingError("deleteSavedLook", err));
        }
        return;
      }
      const draftPieces = ids.map((id) => findPiece(poolRef.current, id, vestiaireRef.current)).filter((it): it is Item => Boolean(it));
      if (violatesOuterwearRule(draftPieces)) return;
      const now = new Date();
      const defaultName =
        "Tenue du " + now.getDate().toString().padStart(2, "0") + "/" + (now.getMonth() + 1).toString().padStart(2, "0");
      const base: Omit<SavedLook, "id"> = {
        name: defaultName,
        pieceIds: ids,
        createdAt: Date.now(),
        occasion: s.occasion && s.occasion !== "all" ? s.occasion : undefined,
        source: "saved",
      };
      if (isSupabaseConfigured && userId) {
        insertSavedLook(userId, base)
          .then((look) => {
            setState((st) => ({ ...st, savedLooks: [look, ...st.savedLooks] }));
            noterNotifications(notifLookSauvegarde(look.id, look.name));
          })
          .catch((err) => reportDressingError("insertSavedLook", err));
        return;
      }
      const look: SavedLook = { id: "look" + Date.now(), ...base };
      setState((st) => ({ ...st, savedLooks: [look, ...st.savedLooks] }));
      noterNotifications(notifLookSauvegarde(look.id, look.name));
    },
    openLook: (id) =>
      setState((s) => ({ ...s, activeLookId: id, lookReturn: s.screen === "looks" ? "looks" : s.screen === "piece" ? "piece" : "wardrobe", screen: "lookDetail" })),
    closeLookDetail: () => setState((s) => ({ ...s, activeLookId: null, screen: s.lookReturn })),
    deleteActiveLook: () => {
      const s = stateRef.current;
      const deletedId = s.activeLookId;
      setState((st) => ({
        ...st,
        savedLooks: st.savedLooks.filter((l) => l.id !== deletedId),
        activeLookId: null,
        screen: st.lookReturn,
      }));
      if (deletedId && isSupabaseConfigured && userId) {
        deleteSavedLook(deletedId).catch((err) => reportDressingError("deleteSavedLook", err));
      }
    },
    wearLookToday: (id) => {
      // Hors périmètre dressing_items/outfit_history (système "Mes Looks") —
      // seule la cohérence de worn est maintenue côté base.
      const s = stateRef.current;
      const look = s.savedLooks.find((l) => l.id === id);
      if (!look) return;
      const wornUpdates = s.items
        .filter((it) => look.pieceIds.includes(it.id))
        .map((it) => ({ id: it.id, worn: 0, wornPrev: it.worn }));
      setState((st) => ({
        ...st,
        items: st.items.map((it) => (look.pieceIds.includes(it.id) ? { ...it, wornPrev: it.worn, worn: 0 } : it)),
        lookCount: st.lookCount + 1,
        history: [
          { id: "h" + Date.now(), ts: Date.now(), pieceIds: [...look.pieceIds], occasion: "all" },
          ...st.history,
        ],
      }));
      if (wornUpdates.length && isSupabaseConfigured && userId) updateDressingItemWorn(wornUpdates).catch((err) => reportDressingError("updateDressingItemWorn", err));
    },
    addPieceToLook: (lookId, pieceId) => {
      const s = stateRef.current;
      const look = s.savedLooks.find((l) => l.id === lookId);
      if (!look || look.pieceIds.includes(pieceId)) return;
      const nextPieceIds = [...look.pieceIds, pieceId];
      setState((st) => ({
        ...st,
        savedLooks: st.savedLooks.map((l) => (l.id === lookId ? { ...l, pieceIds: nextPieceIds } : l)),
      }));
      if (isSupabaseConfigured && userId) {
        updateSavedLook(lookId, nextPieceIds).catch((err) => reportDressingError("updateSavedLook", err));
      }
    },
  };

  const value: CapselaContextValue = {
    state,
    weather,
    geoCity,
    geoLoading,
    geoIsLive,
    sourceMeteo,
    paysCalendrier,
    meteoEnRetard: sourceMeteo === "defaut" && villeEnCours,
    previsionVille: previsionJour?.ville === villeMeteo ? previsionJour.prevision : null,
    meteoDuJour,
    meteoPourMoment: (moment) =>
      previsionJour?.ville === villeMeteo && previsionJour.prevision ? previsionPour(previsionJour.prevision, jourLocal(dateConsultee), moment) : null,
    jourConsulte: {
      decalage: state.jourDecalage,
      date: dateConsultee,
      meteoPrevue: meteoPrevue ? { temp: meteoPrevue.temp, label: meteoPrevue.label } : null,
      amplitude,
      previsionEnChargement,
      minDuJour,
    },
    defaultCapsule,
    wardrobePool,
    vestiairePool,
    catalogueDisponible,
    valiseConsultee,
    dressingLoaded,
    etatPremium,
    avisStyliste,
    avisEnregistres,
    avisEnregistreActif,
    votesSuggestions,
    actions,
  };

  return <CapselaContext.Provider value={value}>{children}</CapselaContext.Provider>;
}

export function useCapsela(): CapselaContextValue {
  const ctx = useContext(CapselaContext);
  if (!ctx) throw new Error("useCapsela must be used within a CapselaProvider");
  return ctx;
}
