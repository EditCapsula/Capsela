"use client";

import LegalDocOverlay from "@/components/legal/LegalDocOverlay";
import { chargerGoogleAnalytics, idMesure } from "@/lib/mesureAudience";
import { noterMiseAJourDisponible } from "@/lib/verifierMiseAJour";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { App as CapApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { decisionRetour, lirePage } from "@/lib/retourSysteme";
import { marquerRetour } from "@/lib/memoireEcrans";

/*
 * iOS : LA PAGE PREND TOUT L'ÉCRAN, ET LA COQUE LAISSE LA PLACE DE L'ENCOCHE (06/11/2026, signalé sur l'enregistrement TestFlight :
 * « le haut des écrans est caché »). Sans viewport-fit=cover, WebKit donne 0 à env(safe-area-inset-*) alors que la vue web passe sous
 * la barre d'état : l'en-tête se retrouvait sous l'heure et l'encoche. Posé dès le chargement de ce module (client seulement,
 * AppLoader), sur iOS natif seulement : Android garde sa page entre les barres système, le web ne change pas. La coque applique
 * ensuite `pt-safe-top` (globals.css) ; le bas utilisait déjà env(safe-area-inset-bottom).
 */
if (typeof document !== "undefined" && Capacitor.getPlatform() === "ios") {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
  if (meta && !/viewport-fit/.test(meta.content)) meta.setAttribute("content", `${meta.content}, viewport-fit=cover`);
}
import { arreterPublicite, demarrerPublicite } from "@/lib/publicite";
import { ecouterToucherNotification, synchroniserNotifications } from "@/lib/notifications";
import { ecouterToucherActualite, synchroniserActualites } from "@/lib/actualites";
import type { Screen } from "@/lib/types";
import DemandeActualites from "./DemandeActualites";
import { anneeEditionFetes, notifEditionFetes, notificationsDesValises, notifPolitiqueConfidentialite, notifProfilACompleter, prevenirDeLaPolitique } from "@/lib/centreNotifications";
import { actualiserNotificationsDuProfil, demarrerNotifications, noterNotifications } from "@/lib/notificationsStore";
import { prochaineActionProfil } from "@/lib/profile";
import { jourLocal } from "@/lib/outfitFeedback";
import { AuthProvider, useAuth } from "@/lib/auth";
import { CapselaProvider, useCapsela } from "@/lib/store";
import WelcomeScreen from "./screens/WelcomeScreen";
import OnboardingScreen from "./screens/OnboardingScreen";
import AuthScreen from "./screens/AuthScreen";
import HomeScreen from "./screens/HomeScreen";
import AccueilMaquettes, { maquettesAccueilActives } from "./maquettes/AccueilMaquettes";
import TenueMaquettes from "./maquettes/TenueMaquettes";
import WardrobeScreen from "./screens/WardrobeScreen";
import DernieresPiecesScreen from "@/components/screens/DernieresPiecesScreen";
import PieceScreen from "./screens/PieceScreen";
import AddScreen from "./screens/AddScreen";
import ImporterTenueScreen from "./screens/ImporterTenueScreen";
import CapsuleScreen from "./screens/CapsuleScreen";
import TenuesScreen from "./screens/TenuesScreen";
import CalendrierScreen from "./screens/CalendrierScreen";
import HistoryScreen from "./screens/HistoryScreen";
import PlanifierScreen from "./screens/PlanifierScreen";
import PremiumScreen from "./screens/PremiumScreen";
import ValiseScreen from "./screens/ValiseScreen";
import AvisStylisteScreen from "./screens/AvisStylisteScreen";
import NouveauMotDePasseScreen from "./screens/NouveauMotDePasseScreen";
import AvisTousScreen from "./screens/AvisTousScreen";
import AvisEnregistreScreen from "./screens/AvisEnregistreScreen";
import NeverWornScreen from "./screens/NeverWornScreen";
import ProfileSetupScreen from "./screens/ProfileSetupScreen";
import DateNaissanceScreen from "./screens/DateNaissanceScreen";
import { doitDemanderTranche, estMineur, trancheDuProfil } from "@/lib/ageMinimum";
import { decisionSession, ECRANS_AVANT_CONNEXION, PREMIERE_ETAPE } from "@/lib/onboarding";
import ProfileScreen from "./screens/ProfileScreen";
import PreferencesScreen from "./screens/PreferencesScreen";
import LegalScreen from "./screens/LegalScreen";
import LoginScreen from "./screens/LoginScreen";
import OpinionShareScreen from "./screens/OpinionShareScreen";
import CreateLookScreen from "./screens/CreateLookScreen";
import FicheSuggestionGlobale from "@/components/FicheSuggestionGlobale";
import QuestionAchat from "@/components/QuestionAchat";
import FeuillePieceGlobale from "@/components/FeuillePieceGlobale";
import ToastCapsela from "@/components/ToastCapsela";
import LookDetailScreen from "./screens/LookDetailScreen";
import ItemOutfitsScreen from "./screens/ItemOutfitsScreen";
import IdeeLookScreen from "./screens/IdeeLookScreen";
import NotificationsScreen from "./screens/NotificationsScreen";
import FetesScreen from "./screens/FetesScreen";
import AdminCatalogueScreen from "./screens/AdminCatalogueScreen";
import TabBar from "./TabBar";
import MenuActions from "./MenuActions";
import { barreDuBasVisible } from "@/lib/barreDuBas";
import CookieBanner from "./CookieBanner";
import { readConsent, subscribeConsent, type ConsentState } from "@/lib/consent";
import ChargementApp from "./ChargementApp";
import ConfirmationAjout from "./ConfirmationAjout";
import { ecranARestaurer, memoriserEcran } from "@/lib/ecranRestaure";
import { initialiserLangue, langue } from "@/lib/langue";
import { editionFetesOuverte } from "@/lib/editionFetes";
import { actualiserTextesApp } from "@/lib/textesAppDonnees";
import { FOND_CREME, poserFondSysteme } from "@/lib/fondSysteme";
import VisiteGuidee from "./VisiteGuidee";
import { definirSystemeUnites } from "@/lib/unites";

// La langue est fixée une fois, avant le premier rendu (docs/traduction.md) : App.tsx n'est chargé que dans le navigateur.
initialiserLangue();

// Les écrans sans barre du bas (NO_TABBAR_SCREENS, FLOW_SCREENS) vivent dans lib/barreDuBas.ts depuis le 04/12/2026 : le « + » les lit aussi.

function Screens() {
  const { state, actions, etatPremium, defaultCapsule } = useCapsela();
  const auth = useAuth();
  // Les températures s'affichent dans l'unité du profil (unites.ts) : posée ici, avant le rendu des écrans.
  definirSystemeUnites(auth.profile.prefs.unitSystem);
  const showTabbar = barreDuBasVisible(state.screen);

  // LA VIDÉO RÉCOMPENSÉE (AdMob, 02/11/2026, publicite.ts) : Android seulement, compte connecté au profil complet et
  // non Premium. Le profil complet évite que le formulaire de consentement de Google coupe le questionnaire
  // d'inscription ; « gratuit » seulement, parce que « inconnu » n'applique aucune limite et que Premium n'en a pas :
  // dans les deux cas, la feuille qui propose la vidéo ne s'ouvre jamais.
  const userIdPub = auth.userId;
  const profilCompletPub = auth.profile.completed;
  // Les 15-17 ans (24/11/2026, ageMinimum.ts) : publicités non personnalisées seulement.
  const mineurPub = estMineur(trancheDuProfil(auth.profile));
  useEffect(() => {
    if (!userIdPub) arreterPublicite();
    else if (profilCompletPub && etatPremium === "gratuit") void demarrerPublicite(userIdPub, mineurPub);
  }, [userIdPub, profilCompletPub, etatPremium, mineurPub]);

  // LES TEXTES MODIFIABLES (03/12/2026, migration 0071, textesApp.ts) : astuces et centre d'aide relus une fois par lancement et gardés
  // sur l'appareil pour l'écran de chargement suivant. Lecture ouverte : aucune connexion n'est attendue.
  useEffect(() => {
    void actualiserTextesApp();
  }, []);

  // LE CENTRE DE NOTIFICATIONS (12/11/2026, notificationsStore.ts) : chargé dès que la personne est connue (le mode démo garde les
  // siennes sur l'appareil), puis les événements DÉRIVÉS sont relevés depuis les données déjà chargées — un départ en valise dans les
  // sept jours, la prochaine information du profil. Une même détection rejouée ne note rien deux fois (clé de l'événement).
  const idNotif = auth.signedIn ? auth.userId : null;
  const connecte = auth.signedIn;
  useEffect(() => {
    if (connecte) void demarrerNotifications(idNotif);
  }, [connecte, idNotif]);
  const valisesNotif = state.valises;
  const actionProfil = profilCompletPub ? prochaineActionProfil(auth.profile) : null;
  const cleActionProfil = actionProfil?.cle ?? null;
  const messageActionProfil = actionProfil?.message ?? "";
  // Le nombre réel de pièces de la capsule, dit par la notification du profil quand l'information l'oriente (02/12/2026). Noté une fois :
  // la clé de l'événement ne change pas si la capsule bouge ensuite.
  // Attendue avant de noter : la notification n'est écrite qu'une fois (sa clé ne change pas), elle doit porter le bon nombre.
  const nbPiecesCapsule = defaultCapsule.length;
  const capsuleConnue = nbPiecesCapsule > 0;
  useEffect(() => {
    if (!connecte || !profilCompletPub) return;
    noterNotifications(notificationsDesValises(valisesNotif, jourLocal()));
    // Une seule notification du profil (02/12/2026) : celle de la prochaine information ; les autres sont retirées.
    actualiserNotificationsDuProfil(cleActionProfil);
    if (cleActionProfil && capsuleConnue) noterNotifications(notifProfilACompleter(cleActionProfil, messageActionProfil, nbPiecesCapsule));
    // nbPiecesCapsule hors dépendances : la capsule peut bouger ensuite (météo, saison), la notification déjà notée ne change pas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connecte, profilCompletPub, valisesNotif, cleActionProfil, messageActionProfil, capsuleConnue]);

  // LA POLITIQUE DE CONFIDENTIALITÉ MISE À JOUR (10/12/2026) : notée une fois par version, pour un compte créé avant elle.
  const inscritLe = auth.inscritLe;
  useEffect(() => {
    if (connecte && prevenirDeLaPolitique(inscritLe)) noterNotifications(notifPolitiqueConfidentialite());
  }, [connecte, inscritLe]);

  // L'ÉDITION FÊTES ANNONCÉE (16/12/2026) : une fois par édition, pendant son ouverture, dans la langue de l'app.
  useEffect(() => {
    const maintenant = new Date();
    if (connecte && editionFetesOuverte(maintenant)) noterNotifications(notifEditionFetes(anneeEditionFetes(maintenant), langue()));
  }, [connecte]);

  // LA MISE À JOUR DE L'APP (17/11/2026, miseAJour.ts) : dans l'app seulement, une fois connecté ; une version plus récente dans le
  // store devient une notification (une par version) qui ouvre la fiche du store. Sans donnée (avant la migration 0065) : rien.
  useEffect(() => {
    if (connecte) void noterMiseAJourDisponible();
  }, [connecte]);

  // LA NOTIFICATION DE LA TENUE DU JOUR (04/11/2026, notifications.ts) : remise en accord avec les Préférences à chaque lancement,
  // une fois le profil complet — la demande d'autorisation du téléphone ne coupe donc jamais le questionnaire d'inscription.
  const prefsNotif = auth.profile.prefs;
  useEffect(() => {
    if (!auth.signedIn || !profilCompletPub) return;
    void synchroniserNotifications(prefsNotif, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.signedIn, profilCompletPub]);
  // ET À CHAQUE RETOUR DANS L'APP (05/11/2026) : les notifications sont programmées jour par jour, sur deux semaines
  // (notifications.ts) ; chaque retour reconduit la fenêtre, avec l'heure du compte telle qu'elle est alors. Sans demande d'autorisation.
  const notifRef = useRef({ actif: false, prefs: prefsNotif });
  useEffect(() => {
    notifRef.current = { actif: auth.signedIn && profilCompletPub, prefs: prefsNotif };
  });
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let ecoute: { remove: () => Promise<void> } | null = null;
    let fini = false;
    void CapApp.addListener("resume", () => {
      if (notifRef.current.actif) void synchroniserNotifications(notifRef.current.prefs, false);
    }).then((h) => {
      if (fini) void h.remove();
      else ecoute = h;
    });
    return () => {
      fini = true;
      void ecoute?.remove();
    };
  }, []);

  // Session ouverte (connexion, retour Apple/Google, rechargement) — onboarding.ts. Un compte existant n'est jamais renvoyé vers le
  // questionnaire (règle du 17/08/2026, reconduite le 12/11/2026) : l'écran retenu ou l'accueil. Un compte NEUF, ou dont l'onboarding a
  // commencé sans finir, ouvre le questionnaire à l'étape gardée. La décision attend le profil : dans l'app, la session arrive avant lui.
  const { ready, signedIn, justSignedUp } = auth;
  // Rechargement sur le web : on garde l'écran de premier niveau courant pour le retrouver (cf. ecranRestaure.ts).
  useEffect(() => {
    memoriserEcran(state.screen);
    // Les barres système d'Android prennent le fond de l'écran (fondSysteme.ts) : crème partout depuis l'accueil ivoire (10/12/2026).
    poserFondSysteme(FOND_CREME);
  }, [state.screen]);
  // LE RETOUR ANDROID (22/10/2026, retourSysteme.ts) : il ferme ce qui est ouvert par-dessus, sinon suit le bouton Retour de l'écran,
  // sinon revient à l'accueil depuis un écran de la barre du bas ; l'app ne se ferme plus que depuis l'accueil.
  const ecranRef = useRef(state.screen);
  useEffect(() => {
    ecranRef.current = state.screen;
  });
  // TOUCHER LA NOTIFICATION OUVRE LA TENUE DU JOUR (17/11/2026, signalé : elle ouvrait la Capsule, l'écran retenu). L'écran est aussi
  // retenu comme écran à rouvrir : quand le toucher LANCE l'app, la décision d'ouverture de session (plus bas) arrive après lui et
  // rouvre l'écran retenu — la tenue, désormais. Le jour revient à aujourd'hui.
  // L'écran demandé par le toucher d'une notification qui LANCE l'app (rappel des fêtes, actualité) : ouvert avec la session.
  const ecranDemande = useRef<Screen | null>(null);
  const ouvrirDepuisNotification = useRef((ecran: Screen) => {
    // L'édition fêtes ne s'ouvre que pendant son ouverture ; un message lu après elle mène à l'accueil.
    const cible = ecran === "fetes" && !editionFetesOuverte(new Date()) ? "home" : ecran;
    if (ECRANS_AVANT_CONNEXION.has(ecranRef.current)) ecranDemande.current = cible;
    else actionsRef.current.go(cible);
  });
  const actionsRef = useRef(actions);
  useEffect(() => {
    actionsRef.current = actions;
  });
  useEffect(
    () =>
      ecouterToucherNotification(() => {
        memoriserEcran("tenues");
        // Au lancement, l'app est encore sur ses écrans d'avant la connexion : la session rouvrira l'écran retenu, une fois les données
        // chargées (composer la tenue avant, ce serait la composer sur un dressing vide). App déjà ouverte : on y va tout de suite.
        if (ECRANS_AVANT_CONNEXION.has(ecranRef.current)) return;
        actionsRef.current.choisirJour(0);
        actionsRef.current.goTenues();
      }, () => {
        // Un rappel des fêtes (22/12/2026, rappelsFetes.ts) ouvre l'édition.
        ouvrirDepuisNotification.current("fetes");
      }),
    []
  );
  // LES ACTUALITÉS DE CAPSELA (22/12/2026, actualites.ts) : le toucher ouvre l'écran choisi dans la console ; le téléphone est remis en
  // accord avec le choix du compte à chaque ouverture de session, sans jamais demander d'autorisation.
  useEffect(() => ecouterToucherActualite((ecran) => ouvrirDepuisNotification.current(ecran)), []);
  const choixActualites = prefsNotif.actualites;
  useEffect(() => {
    if (auth.signedIn && profilCompletPub) void synchroniserActualites(choixActualites, false);
  }, [auth.signedIn, profilCompletPub, choixActualites]);

  useEffect(() => {
    const gerer = () => {
      const page = lirePage(document);
      const decision = decisionRetour({ superposition: !!page.superposition, bouton: !!page.bouton, ecran: ecranRef.current });
      if (decision === "fermer") document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      else if (decision === "bouton") page.bouton?.click();
      else if (decision === "accueil") {
        // Le retour Android vers l'accueil est un retour : l'accueil reprend là où il était (memoireEcrans.ts, marquerRetour).
        marquerRetour();
        actions.goHome();
      }
      else if (decision === "etapePrecedente") actions.onbBack();
      else if (Capacitor.isNativePlatform()) void CapApp.exitApp();
      return decision;
    };
    // Vérifiable en rendu dans le navigateur de développement, où l'événement natif n'existe pas.
    if (process.env.NODE_ENV === "development") (window as unknown as { __retourSysteme?: () => string }).__retourSysteme = gerer;
    if (!Capacitor.isNativePlatform()) return;
    let ecoute: { remove: () => Promise<void> } | null = null;
    let fini = false;
    void CapApp.addListener("backButton", gerer).then((h) => {
      if (fini) void h.remove();
      else ecoute = h;
    });
    return () => {
      fini = true;
      void ecoute?.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [refusAge, setRefusAge] = useState<string | null>(null);
  const profileCompleted = auth.profile.completed;
  const etapeEnregistree = auth.profile.prefs.onboardingEtape;
  useEffect(() => {
    if (!ready) return;
    const decision = decisionSession({
      signedIn,
      profileLoaded: auth.profileLoaded,
      profilIllisible: auth.profilIllisible,
      completed: profileCompleted,
      nouveauCompte: justSignedUp,
      onboardingEnCours: Boolean(etapeEnregistree),
      screen: state.screen,
    });
    if (decision === "questionnaire") actions.goProfileSetup(etapeEnregistree ?? PREMIERE_ETAPE);
    else if (decision === "accueil") {
      const demande = ecranDemande.current;
      ecranDemande.current = null;
      actions.go(demande ?? ecranARestaurer() ?? "home");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, signedIn, justSignedUp, auth.profileLoaded, auth.profilIllisible, profileCompleted, etapeEnregistree, state.screen]);

  // RETOUR DE CONNEXION REFUSÉ (04/12/2026, retourConnexion.ts) : l'écran de connexion s'ouvre, avec le message (auth.error) au-dessus
  // de ses boutons, pour que la personne sache qu'il faut réessayer.
  useEffect(() => {
    if (!ready || !auth.connexionEchouee) return;
    auth.oublierConnexionEchouee();
    if (!signedIn) actions.goLogin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, auth.connexionEchouee, signedIn]);

  // Récupération du mot de passe (recette du 26/09/2026) : ouverte depuis le
  // lien de l'e-mail, elle passe devant tout le reste — la session qu'elle
  // ouvre ne doit mener nulle part avant que le mot de passe soit choisi.
  if (ready && auth.recuperation !== "aucune") {
    return (
      <div className="relative w-full max-w-[480px] mx-auto h-dvh flex flex-col bg-cream overflow-hidden pt-safe-top">
        <div className="relative flex-1 min-h-0">
          <NouveauMotDePasseScreen />
        </div>
      </div>
    );
  }

  // Date de naissance (01/10/2026) : demandée avant tout autre écran à un compte
  // connecté qui n'en a pas et dont le profil n'est pas terminé — en pratique
  // le compte qui vient d'être créé avec Google. `refusAge` garde le message
  // de refus affiché après la suppression du compte, qui ferme la session.
  if (ready && (refusAge || doitDemanderTranche({ signedIn, profileLoaded: auth.profileLoaded, trancheAge: auth.profile.trancheAge, birthdate: auth.profile.birthdate, completed: profileCompleted }))) {
    return (
      <div className="relative w-full max-w-[480px] mx-auto h-dvh flex flex-col bg-cream overflow-hidden pt-safe-top">
        <div className="relative flex-1 min-h-0">
          <DateNaissanceScreen
            refus={refusAge}
            onRefus={setRefusAge}
            onQuitter={() => {
              setRefusAge(null);
              actions.goWelcome();
            }}
          />
        </div>
        <LegalDocOverlay />
      </div>
    );
  }

  // L'écran de chargement et son astuce (05/11/2026, ChargementApp).
  if (!ready) return <ChargementApp />;

  return (
    <div className="relative w-full max-w-[480px] mx-auto h-dvh flex flex-col bg-cream overflow-hidden pt-safe-top">
      {/* LE BANDEAU D'ERREUR (diagnostic du 22/08/2026, revu le 11/12/2026 : « il faut aussi revoir les erreurs ») : un message en clair
          (messageErreur.ts), aux couleurs de l'app ; l'erreur technique reste dans la console. */}
      {state.dressingError && (
        <div
          role="alert"
          className="absolute left-0 right-0 z-50 px-4 py-3 text-[13px] leading-[1.45] bg-terracotta-deep text-cream"
          style={{ top: "env(safe-area-inset-top)" }}
        >
          <div className="flex items-start gap-2">
            <span className="flex-1 break-words">{state.dressingError}</span>
            <button onClick={actions.dismissDressingError} aria-label="Fermer le message" className="flex-shrink-0 font-semibold cursor-pointer">
              ✕
            </button>
          </div>
        </div>
      )}
      {/* La zone principale (25/11/2026, audit d'accessibilité) : les lecteurs d'écran y sautent directement, hors en-tête et barre du bas. */}
      <main className="relative flex-1 overflow-hidden">
        {state.screen === "welcome" && <WelcomeScreen />}
        {state.screen === "onboarding" && <OnboardingScreen />}
        {state.screen === "auth" && <AuthScreen />}
        {/* L'écran d'essai des trois architectures de l'accueil (18/11/2026) : `?maquettes`, hors production réelle (AccueilMaquettes). */}
        {state.screen === "home" && (maquettesAccueilActives() ? <AccueilMaquettes /> : <HomeScreen />)}
        {/* Le Dressing et ses deux onglets, Mon dressing et Mes looks (15/11/2026) : UN SEUL composant monté pour les deux écrans, à la
            même place — passer d'un onglet à l'autre ne démonte rien, chaque onglet garde sa recherche, ses filtres et son défilement. */}
        {(state.screen === "wardrobe" || state.screen === "looks") && <WardrobeScreen />}
        {state.screen === "dernieresPieces" && <DernieresPiecesScreen />}
        {state.screen === "piece" && <PieceScreen />}
        {state.screen === "add" && <AddScreen />}
        {state.screen === "importerTenue" && <ImporterTenueScreen />}
        {state.screen === "capsule" && <CapsuleScreen />}
        {state.screen === "tenues" && (maquettesAccueilActives() ? <TenueMaquettes /> : <TenuesScreen />)}
        {state.screen === "calendrier" && <CalendrierScreen />}
        {state.screen === "history" && <HistoryScreen />}
        {state.screen === "planifier" && <PlanifierScreen />}
        {state.screen === "premium" && <PremiumScreen />}
        {state.screen === "valise" && <ValiseScreen />}
        {state.screen === "avisStyliste" && <AvisStylisteScreen />}
        {state.screen === "avisEnregistre" && <AvisEnregistreScreen />}
        {state.screen === "avisTous" && <AvisTousScreen />}
        {state.screen === "neverworn" && <NeverWornScreen />}
        {/* La clé de l'étape (04/12/2026) : une étape enchaînée (profileSetupEnchainer) rouvre le questionnaire sur le même écran ; sans
            nouvelle clé, il gardait son étape et son verrou d'enregistrement. */}
        {state.screen === "profileSetup" && <ProfileSetupScreen key={state.profileSetupFromEdit ? `edition-${state.profileSetupStep}` : "parcours"} />}
        {state.screen === "profile" && <ProfileScreen />}
        {state.screen === "preferences" && <PreferencesScreen />}
        {state.screen === "legal" && <LegalScreen />}
        {state.screen === "login" && <LoginScreen />}
        {state.screen === "opinionShare" && <OpinionShareScreen />}
        {state.screen === "createLook" && <CreateLookScreen />}
        {state.screen === "lookDetail" && <LookDetailScreen />}
        {state.screen === "itemOutfits" && <ItemOutfitsScreen />}
        {state.screen === "ideeLook" && <IdeeLookScreen />}
        {state.screen === "notifications" && <NotificationsScreen />}
        {state.screen === "fetes" && <FetesScreen />}
        {state.screen === "adminCatalogue" && <AdminCatalogueScreen />}
      </main>
      {showTabbar && <TabBar />}
      {/* Le menu d'actions flottant (12/11/2026, menuActions.ts) : un seul, pour toutes les pages principales. */}
      <MenuActions />
      <LegalDocOverlay />
      <ConfirmationAjout auDessusDeLaBarre={showTabbar} />
      {/* La fiche d'une suggestion, la même que dans la Capsule, depuis tous les écrans (13/11/2026). */}
      <FicheSuggestionGlobale />
      {/* La feuille courte d'une pièce vue dans un look qui ne se modifie pas (13/11/2026). */}
      <FeuillePieceGlobale />
      <QuestionAchat />
      <DemandeActualites />
      {/* Le message de confirmation, un seul pour toute l'app (« Pièce remplacée », « Annuler »…), 13/11/2026. */}
      <ToastCapsela />
      {/* Les visites guidées (lib/visites.ts) : un seul composant, le seul qui manipule Driver.js. */}
      <VisiteGuidee />
      <Analytics />
      {/* L'écran d'ouverture du 24/11/2026 (logo 1,4 s à chaque lancement) est retiré le 30/11/2026, demandé : il s'affichait après le
          chargement de l'app et retardait l'arrivée sur l'écran. */}
    </div>
  );
}

/**
 * Mesure d'audience — chargée seulement après un consentement explicite
 * (cf. lib/consent.ts). Google Analytics (chargerGoogleAnalytics, mesureAudience.ts, depuis le 24/11/2026 à la place du
 * composant de @next/third-parties) n'est chargé qu'à ce moment : tant que la réponse n'est pas "granted",
 * aucun script Google n'est injecté dans la page, ce que la CNIL exige.
 *
 * Sans ID de mesure (idMesure, mesureAudience.ts : en développement local) : rien n'est
 * chargé et le bandeau ne s'affiche pas — inutile de demander un
 * consentement pour une mesure qui n'existe pas.
 */
function Analytics() {
  const gaId = idMesure();
  // useSyncExternalStore plutôt qu'un useState + useEffect : le
  // consentement vit dans localStorage, c'est un store externe au sens de
  // React. Le snapshot serveur vaut "unknown" — l'app est de toute façon
  // montée en ssr:false (AppLoader), mais l'écrire évite tout écart
  // d'hydratation si ça changeait un jour.
  const consent = useSyncExternalStore(subscribeConsent, readConsent, () => "unknown" as ConsentState);
  // Chargé à l'accord, avec la plateforme (site, app Android ou app iOS) et la durée des cookies (mesureAudience.ts).
  useEffect(() => {
    if (gaId && consent === "granted") chargerGoogleAnalytics(gaId, Capacitor.getPlatform());
  }, [gaId, consent]);

  if (!gaId) return null;
  return (
    <>
      {consent === "unknown" && <CookieBanner />}
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CapselaProvider>
        <Screens />
      </CapselaProvider>
    </AuthProvider>
  );
}
