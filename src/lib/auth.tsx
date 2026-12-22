"use client";

import { t } from "./langue";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { lirePreferencesSilhouette, memesPreferencesSilhouette, preferencesSilhouetteVersLigne } from "./preferencesSilhouette";
import { COLORIMETRIE_VIDE, rafraichirColorimetrie, type Colorimetrie } from "./colorimetrie";
import { getSupabase, isSupabaseConfigured } from "./supabase";
import { DEFAULT_PREFS, EMPTY_PROFILE, stylesDuGenre, type Profile } from "./profile";
import { estTrancheAge, trancheDepuisNaissance, type TrancheAge } from "./ageMinimum";
import { effacerDonneesLocales } from "./donneesLocales";
import { synchroniserActualites } from "./actualites";
import { compteToutJusteCree, consumeSignupIntent, forgetSignupIntent } from "./signupIntent";
import { lireRetourLien, messageErreurNouveauMotDePasse, PARAM_RECUPERATION } from "./motDePasse";
import { lireErreurConnexion, urlSansErreur } from "./retourConnexion";
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import type { PluginListenerHandle } from "@capacitor/core";
import { estNatif, lireRetourNatif, REDIRECTION_NATIVE } from "./authNatif";

const DEMO_KEY = "capsela.demo.auth";

export { markSignupIntent } from "./signupIntent";

interface DemoAuth {
  email: string;
  profile: Profile;
  /** Création du compte démo sur l'appareil (ISO, 15/10/2026) — absente des comptes démo plus anciens. */
  creeLe?: string;
}

export interface AuthContextValue {
  /** null pendant le chargement initial de la session. */
  ready: boolean;
  /** Un utilisateur est connecté (réel ou démo). */
  signedIn: boolean;
  /**
   * true uniquement pour la connexion Google qui vient de créer le compte
   * (intention posée par markSignupIntent avant l'appel) — seul signal fiable
   * de "nouvel utilisateur" pour ce point d'entrée, distinct d'une simple
   * connexion ou d'une session restaurée au chargement. La création de compte
   * par e-mail navigue directement vers le questionnaire sans passer par ce
   * flag (cf. AuthScreen.submitEmail).
   */
  justSignedUp: boolean;
  /**
   * Le profil du compte connecté est chargé (01/10/2026). Tant qu'il ne l'est
   * pas, `profile` vaut EMPTY_PROFILE : on n'en tire aucune conclusion (« pas de
   * date de naissance », « profil incomplet »). Toujours vrai en mode démo.
   */
  profileLoaded: boolean;
  /**
   * La lecture du profil a échoué (réseau, 12/11/2026). On n'en conclut pas « profil incomplet » : l'onboarding n'est jamais imposé
   * sur une lecture ratée (onboarding.ts).
   */
  profilIllisible: boolean;
  /** Mode démo : pas de credentials Supabase configurés. */
  demoMode: boolean;
  email: string | null;
  /** Date d'inscription (ISO) : `created_at` du compte, ou création du compte démo. null si elle n'est pas connue. */
  inscritLe: string | null;
  /** Id Supabase Auth réel — null en mode démo (pas d'utilisateur Supabase) ou tant qu'aucune session n'est chargée. */
  userId: string | null;
  profile: Profile;
  error: string | null;
  signUpEmail: (
    name: string,
    email: string,
    password: string,
    trancheAge?: TrancheAge
  ) => Promise<"ok" | "confirm_email" | "error">;
  signInEmail: (email: string, password: string) => Promise<boolean>;
  signInGoogle: () => Promise<boolean>;
  /** Connexion avec Apple (05/11/2026) : même chemin que Google, par Supabase. N'est proposée que si `connexionAppleActive`. */
  signInApple: () => Promise<boolean>;
  signOut: () => Promise<void>;
  /** Supprime définitivement le compte (Edge Function delete-account, cf. son en-tête) et déconnecte. Renvoie false + error rempli en cas d'échec — jamais de déconnexion locale silencieuse si la suppression serveur a échoué. */
  deleteAccount: () => Promise<boolean>;
  saveProfile: (p: Profile) => Promise<void>;
  /**
   * Enregistre SEULEMENT la colorimétrie du profil, dès que son résultat est affiché
   * (01/10/2026, demandé) — sans attendre la fin du parcours, et sans écrire le reste
   * d'un profil encore incomplet. L'échec est signalé par `error`, jamais silencieux.
   */
  saveColorimetrie: (c: Colorimetrie) => Promise<void>;
  clearError: () => void;
  /**
   * RETOUR DE CONNEXION REFUSÉ (04/12/2026, retourConnexion.ts) : vrai quand l'app s'ouvre sur un retour de Google ou d'Apple que
   * Supabase a refusé ; le message est dans `error`. App ouvre alors l'écran de connexion, puis appelle `oublierConnexionEchouee`.
   */
  connexionEchouee: boolean;
  oublierConnexionEchouee: () => void;
  /**
   * RÉINITIALISATION DU MOT DE PASSE (recette du 26/09/2026, cf. motDePasse.ts).
   * `recuperation` : "active" quand l'app s'ouvre depuis le lien de l'e-mail
   * (session de récupération ouverte par Supabase), "lien_invalide" quand le
   * lien a expiré ou a déjà servi.
   */
  recuperation: "aucune" | "active" | "lien_invalide";
  /** Envoie le lien de réinitialisation. Ne dit JAMAIS si l'adresse a un compte : "envoye" dans les deux cas. */
  demanderLienReinitialisation: (email: string) => Promise<"envoye" | "demo" | "trop_de_tentatives" | "erreur_reseau">;
  /** Enregistre le nouveau mot de passe dans la session de récupération ; null si réussi, sinon le message à afficher. */
  enregistrerNouveauMotDePasse: (motDePasse: string) => Promise<string | null>;
  /** Referme le parcours de récupération (URL nettoyée, session de récupération fermée si `deconnecter`). */
  terminerRecuperation: (deconnecter: boolean) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function rowToProfile(row: Record<string, unknown>): Profile {
  return {
    displayName: (row.display_name as string) ?? "",
    birthdate: (row.birthdate as string) ?? null,
    // Colonne de 0067 : absente avant la migration (undefined), donc null.
    trancheAge: estTrancheAge(row.tranche_age) ? row.tranche_age : null,
    gender: (row.gender as Profile["gender"]) ?? null,
    paletteCouleurs: (row.palette_couleurs as string[]) ?? [],
    paletteAffinite: (row.palette_affinite as Profile["paletteAffinite"]) ?? null,
    paletteIntensite: (row.palette_intensite as Profile["paletteIntensite"]) ?? null,
    // jsonb : la colonne a un défaut `{"statut":"aucune"}`, mais une ligne
    // antérieure à la migration 0034 peut rendre null. Le repli n'est pas une
    // précaution de style, c'est le cas de toutes les lignes existantes.
    colorimetrie: rafraichirColorimetrie((row.colorimetrie as Colorimetrie) ?? COLORIMETRIE_VIDE),
    tailleHaut: (row.taille_haut as string) ?? null,
    tailleBas: (row.taille_bas as string) ?? null,
    pointure: (row.pointure as string) ?? null,
    // Les styles que le genre propose seulement (14/10/2026) : un profil passé de Femme à Homme gardait « Glamour » en base. Relu écarté ; la base est corrigée à la prochaine sauvegarde.
    styles: stylesDuGenre((row.styles as string[]) ?? [], (row.gender as Profile["gender"]) ?? null),
    morphology: (row.morphology as string) ?? null,
    city: (row.city as string) || "Paris",
    completed: Boolean(row.completed),
    prefs: { ...DEFAULT_PREFS, ...((row.prefs as object) ?? {}) },
    // Colonne de 0054 : absente avant la migration (undefined), null pour une ligne jamais renseignée.
    preferencesSilhouette: lirePreferencesSilhouette(row.preferences_silhouette),
  };
}

/** Un profil démo enregistré avant un nouveau champ ne le porte pas : complété par ses valeurs vides. */
function completerDemo(demo: DemoAuth): DemoAuth {
  return demo.profile ? { ...demo, profile: { ...EMPTY_PROFILE, ...demo.profile, preferencesSilhouette: lirePreferencesSilhouette(demo.profile.preferencesSilhouette) } } : demo;
}

function profileToRow(p: Profile) {
  return {
    display_name: p.displayName,
    birthdate: p.birthdate,
    gender: p.gender,
    palette_couleurs: p.paletteCouleurs,
    // `palette_affinite` n'est PLUS ÉCRITE (25/09/2026) : l'étape qui la
    // renseignait est retirée de l'onboarding. La colonne reste, et reste
    // lue, pour ne pas effacer ce que des profils ont déjà déclaré — mais la
    // réécrire à chaque sauvegarde la remettrait à null pour tout le monde.
    palette_intensite: p.paletteIntensite,
    colorimetrie: p.colorimetrie,
    taille_haut: p.tailleHaut,
    taille_bas: p.tailleBas,
    pointure: p.pointure,
    styles: p.styles,
    morphology: p.morphology,
    city: p.city,
    completed: p.completed,
    prefs: p.prefs,
  };
}

function frenchAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return t("E-mail ou mot de passe incorrect.");
  if (m.includes("already registered")) return t("Un compte existe déjà avec cet e-mail.");
  if (m.includes("password should be at least")) return t("Le mot de passe doit contenir au moins 6 caractères.");
  if (m.includes("valid email")) return t("Adresse e-mail invalide.");
  if (m.includes("rate limit")) return t("Trop de tentatives — réessaie dans quelques minutes.");
  return t("Une erreur est survenue : {message}", { message });
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [demoUser, setDemoUser] = useState<DemoAuth | null>(null);
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const [error, setError] = useState<string | null>(null);
  const [justSignedUp, setJustSignedUp] = useState(false);
  const [profilChargeReel, setProfilChargeReel] = useState(false);
  const [profilIllisible, setProfilIllisible] = useState(false);
  const [recuperation, setRecuperation] = useState<AuthContextValue["recuperation"]>("aucune");
  const [connexionEchouee, setConnexionEchouee] = useState(false);

  const loadProfile = useCallback(async (authUser: User) => {
    const { data, error: errLecture } = await getSupabase().from("profiles").select("*").eq("id", authUser.id).maybeSingle();
    // Lecture ratée (12/11/2026) : le profil n'est pas « chargé » — on ne le confond pas avec un profil vide, qui ouvrirait le questionnaire.
    setProfilIllisible(Boolean(errLecture));
    // UN COMPTE NEUF (12/11/2026, arbitré par la propriétaire : « les comptes existants ne doivent pas passer par l'onboarding ; le cas
    // remonté est un utilisateur qui n'avait jamais créé de compte, sur Apple »). Neuf : une intention d'inscription, un compte créé à
    // l'instant (compteToutJusteCree), ou AUCUNE ligne de profil — un compte qui n'a jamais rien enregistré n'a jamais commencé,
    // c'est le cas d'une inscription par e-mail confirmée plus tard. Posé ICI, dans le même tour que le profil : dans l'app, il arrivait
    // après lui, et la navigation tranchait entre les deux, sur un signal encore faux (onboarding.ts).
    setJustSignedUp(consumeSignupIntent() || compteToutJusteCree(authUser) || (!errLecture && !data));
    if (errLecture) return;
    const loaded = data ? rowToProfile(data) : EMPTY_PROFILE;
    // Repli sur les métadonnées Supabase Auth (correctif 20/08/2026) — nom et
    // date de naissance saisis à l'inscription (signUpEmail) ne sont écrits
    // que dans user_metadata, jamais dans la table profiles (aucune ligne n'y
    // est créée avant le premier saveProfile, typiquement à la fin du
    // questionnaire) : sans ce repli, ces deux infos étaient silencieusement
    // perdues — jamais reportées sur le profil que l'app affiche/enregistre.
    // Connexion Google (correctif 24/08/2026, signalé : prénom jamais
    // demandé) — Supabase n'écrit rien dans display_name pour ce provider,
    // le prénom arrive dans given_name/full_name/name (selon ce que le
    // compte Google partage) ; à défaut, l'étape "prenom" de l'onboarding
    // (ProfileSetupScreen) prend le relais plutôt que de laisser le champ vide.
    const meta = authUser.user_metadata as
      | { display_name?: string; birthdate?: string; tranche_age?: string; given_name?: string; full_name?: string; name?: string }
      | undefined;
    const metaFirstName = meta?.given_name || meta?.full_name?.split(" ")[0] || meta?.name?.split(" ")[0];
    // LA TRANCHE D'ÂGE (24/11/2026, ageMinimum.ts) : la colonne (0067), sinon les métadonnées (inscription, ou avant la migration),
    // sinon celle de la date des comptes d'avant. La date des métadonnées n'est plus recopiée dans le profil : elle ne sert qu'à
    // déduire la tranche, et ne repart jamais vers la table.
    setProfile({
      ...loaded,
      displayName: loaded.displayName || meta?.display_name || metaFirstName || "",
      trancheAge: loaded.trancheAge ?? (estTrancheAge(meta?.tranche_age) ? meta.tranche_age : null) ?? trancheDepuisNaissance(loaded.birthdate || meta?.birthdate || null),
    });
    setProfilChargeReel(true);
  }, []);

  useEffect(() => {
    // Retour du lien de l'e-mail : lu dans l'URL AVANT tout, pour ne pas
    // dépendre du seul événement PASSWORD_RECOVERY, qui peut partir avant
    // que l'abonnement ci-dessous soit posé.
    const retour = lireRetourLien(window.location.href);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (retour === "recuperation") setRecuperation("active");
    else if (retour === "lien_invalide") setRecuperation("lien_invalide");
    // Retour de Google ou d'Apple refusé par Supabase (04/12/2026, retourConnexion.ts) : le message, et l'URL nettoyée.
    const erreurConnexion = lireErreurConnexion(window.location.href);
    if (erreurConnexion) {
      setError(erreurConnexion);
      setConnexionEchouee(true);
      window.history.replaceState(null, "", urlSansErreur(window.location.href));
    }

    if (!isSupabaseConfigured) {
      // Lecture localStorage après montage uniquement : le rendu serveur n'y a pas accès,
      // et un état initial différent côté client provoquerait un mismatch d'hydratation.
      try {
        const raw = localStorage.getItem(DEMO_KEY);
        if (raw) {
          const demo = completerDemo(JSON.parse(raw) as DemoAuth);
          setDemoUser(demo);
          setProfile(demo.profile ?? EMPTY_PROFILE);
        }
      } catch {
        // stockage local illisible : repart déconnecté
      }
      setReady(true);
      return;
    }

    const supabase = getSupabase();
    supabase.auth.getUser().then(async ({ data }) => {
      setUser(data.user ?? null);
      if (data.user) {
        // Le signal « compte neuf » est posé par loadProfile, avec le profil (12/11/2026).
        await loadProfile(data.user);
      }
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "PASSWORD_RECOVERY") setRecuperation("active");
      const u = session?.user ?? null;
      setUser(u);
      if (u) {
        await loadProfile(u);
      } else {
        setProfile(EMPTY_PROFILE);
        setProfilChargeReel(false);
        setProfilIllisible(false);
      }
    });
    // LE RETOUR DANS L'APP (17/10/2026) : le lien profond `app.capsela://auth/callback`, à l'ouverture de l'app (getLaunchUrl) ou
    // pendant qu'elle tourne (appUrlOpen). Le code est échangé contre une session ; onAuthStateChange, ci-dessus, fait le reste.
    let ecoute: PluginListenerHandle | null = null;
    if (estNatif()) {
      const traiter = async (url: string) => {
        const retour = lireRetourNatif(url);
        if (!retour) return;
        void Browser.close().catch(() => {});
        if (retour.erreur) {
          if (retour.recuperation) setRecuperation("lien_invalide");
          else {
            // Même message que sur le web (04/12/2026, retourConnexion.ts).
            setError(lireErreurConnexion(url) ?? "La connexion n'a pas abouti. Réessaie dans un instant.");
            setConnexionEchouee(true);
          }
          return;
        }
        if (retour.code) await supabase.auth.exchangeCodeForSession(retour.code);
        else if (retour.accessToken && retour.refreshToken)
          await supabase.auth.setSession({ access_token: retour.accessToken, refresh_token: retour.refreshToken });
        if (retour.recuperation) setRecuperation("active");
      };
      void App.getLaunchUrl().then((r) => {
        if (r?.url) void traiter(r.url);
      });
      void App.addListener("appUrlOpen", ({ url }) => void traiter(url)).then((h) => (ecoute = h));
    }
    return () => {
      sub.subscription.unsubscribe();
      void ecoute?.remove();
    };
  }, [loadProfile]);

  const persistDemo = (demo: DemoAuth | null) => {
    setDemoUser(demo);
    if (demo) localStorage.setItem(DEMO_KEY, JSON.stringify(demo));
    else localStorage.removeItem(DEMO_KEY);
  };

  /** Relit le compte démo stocké (survit à une déconnexion) pour le restaurer à la reconnexion. */
  const readStoredDemo = (): DemoAuth | null => {
    try {
      const raw = localStorage.getItem(DEMO_KEY);
      return raw ? completerDemo(JSON.parse(raw) as DemoAuth) : null;
    } catch {
      return null;
    }
  };

  const signUpEmail = async (
    name: string,
    email: string,
    password: string,
    trancheAge?: TrancheAge
  ): Promise<"ok" | "confirm_email" | "error"> => {
    setError(null);
    const fresh = { ...EMPTY_PROFILE, displayName: name, trancheAge: trancheAge ?? null };
    if (!isSupabaseConfigured) {
      persistDemo({ email, profile: fresh, creeLe: new Date().toISOString() });
      setProfile(fresh);
      return "ok";
    }
    const { data, error: err } = await getSupabase().auth.signUp({
      email,
      password,
      // La tranche part dans les métadonnées : le déclencheur de 0067 la recopie dans la colonne ; avant la migration, l'app l'y relit.
      options: { data: { display_name: name, tranche_age: trancheAge ?? null } },
    });
    if (err) {
      setError(frenchAuthError(err.message));
      return "error";
    }
    // Session absente = le projet Supabase exige la confirmation par e-mail.
    return data.session ? "ok" : "confirm_email";
  };

  const signInEmail = async (email: string, password: string) => {
    setError(null);
    if (!isSupabaseConfigured) {
      const stored = readStoredDemo();
      const restored: DemoAuth = stored && stored.email === email ? stored : { email, profile: EMPTY_PROFILE, creeLe: new Date().toISOString() };
      persistDemo(restored);
      setProfile(restored.profile);
      return true;
    }
    const { error: err } = await getSupabase().auth.signInWithPassword({ email, password });
    if (err) {
      setError(frenchAuthError(err.message));
      return false;
    }
    return true;
  };

  const signInGoogle = () => signInOAuth("google");
  const signInApple = () => signInOAuth("apple");

  // Google et Apple (05/11/2026) passent par le même chemin : Supabase ouvre la page du fournisseur, la session revient par
  // onAuthStateChange (web) ou par le lien profond (app, authNatif.ts). Seul le fournisseur change.
  const signInOAuth = async (provider: "google" | "apple") => {
    setError(null);
    if (!isSupabaseConfigured) {
      const email = "demo@capsela.app";
      const stored = readStoredDemo();
      const restored: DemoAuth = stored && stored.email === email ? stored : { email, profile: EMPTY_PROFILE, creeLe: new Date().toISOString() };
      persistDemo(restored);
      setProfile(restored.profile);
      setJustSignedUp(consumeSignupIntent());
      return true;
    }
    // Dans l'app : la page Google s'ouvre dans le navigateur du système et revient par le lien profond (authNatif.ts).
    if (estNatif()) {
      const { data, error: err } = await getSupabase().auth.signInWithOAuth({
        provider,
        options: { redirectTo: REDIRECTION_NATIVE, skipBrowserRedirect: true },
      });
      if (err || !data?.url) {
        setError(frenchAuthError(err?.message ?? ""));
        return false;
      }
      await Browser.open({ url: data.url });
      return false;
    }
    const { error: err } = await getSupabase().auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin },
    });
    if (err) {
      setError(frenchAuthError(err.message));
      return false;
    }
    // Redirection OAuth : la session reviendra via onAuthStateChange.
    return false;
  };

  const signOut = async () => {
    forgetSignupIntent();
    setJustSignedUp(false);
    if (!isSupabaseConfigured) {
      // Termine la session locale sans effacer le compte/profil stocké : une
      // reconnexion avec le même e-mail doit retrouver son dressing.
      setDemoUser(null);
      setProfile(EMPTY_PROFILE);
      return;
    }
    await getSupabase().auth.signOut();
  };

  const deleteAccount = async (): Promise<boolean> => {
    setError(null);
    if (!isSupabaseConfigured) {
      // Mode démo : pas de compte serveur réel — efface le profil démo
      // stocké localement (persistDemo(null), contrairement à signOut qui le
      // conserve pour permettre une reconnexion avec le même e-mail).
      persistDemo(null);
      effacerDonneesLocales(null);
      setJustSignedUp(false);
      setProfile(EMPTY_PROFILE);
      return true;
    }
    if (!user) return false;
    try {
      const { error: err } = await getSupabase().functions.invoke("delete-account");
      if (err) {
        console.error("[auth] suppression du compte", err);
        setError("Ton compte n'a pas pu être supprimé. Vérifie ta connexion, puis réessaie.");
        return false;
      }
      // Nettoyage local best-effort — le compte est déjà supprimé côté
      // serveur à ce stade, cet appel échouerait silencieusement sans
      // conséquence si le token est déjà invalidé.
      effacerDonneesLocales(user.id);
      // L'identifiant de notification du téléphone chez Google part avec le compte (22/12/2026, actualites.ts).
      void synchroniserActualites(false, false);
      await getSupabase().auth.signOut();
      return true;
    } catch (e) {
      console.error("[auth] suppression du compte", e);
      setError("Ton compte n'a pas pu être supprimé. Vérifie ta connexion, puis réessaie.");
      return false;
    }
  };

  const saveProfile = async (p: Profile) => {
    setProfile(p);
    if (!isSupabaseConfigured) {
      if (demoUser) persistDemo({ ...demoUser, profile: p });
      return;
    }
    if (!user) return;
    const { error: err } = await getSupabase()
      .from("profiles")
      .upsert({ id: user.id, ...profileToRow(p) });
    // L'erreur technique reste dans la console ; l'écran dit quoi faire (11/12/2026, « il faut aussi revoir les erreurs »).
    if (err) {
      console.error("[auth] profil", err);
      setError("Ton profil n'a pas pu être enregistré. Vérifie ta connexion, puis réessaie.");
    }
    // `preferences_silhouette` (0054) est écrite À PART, et seulement quand elle change : jamais dans
    // profileToRow, sinon chaque sauvegarde de profil échouerait tant que la migration n'est pas
    // appliquée (règle de CLAUDE.md). Son échec est signalé, le reste du profil est enregistré.
    else if (!memesPreferencesSilhouette(p.preferencesSilhouette, profile.preferencesSilhouette)) {
      const { error: errPref } = await getSupabase()
        .from("profiles")
        .update({ preferences_silhouette: preferencesSilhouetteVersLigne(p.preferencesSilhouette) })
        .eq("id", user.id);
      if (errPref) setError("Ton profil est enregistré, mais pas tes préférences de mise en valeur et de coupes : " + errPref.message);
    }
    // LA TRANCHE D'ÂGE (24/11/2026) : écrite À PART, et seulement quand elle change — jamais dans profileToRow (colonne de 0067, règle
    // de CLAUDE.md). Dans les métadonnées du compte d'abord, qui existent avant la migration ; puis dans la colonne. Gardée si l'une
    // des deux réussit ; l'échec des deux est signalé.
    if (!err && p.trancheAge && p.trancheAge !== profile.trancheAge) {
      const { error: errMeta } = await getSupabase().auth.updateUser({ data: { tranche_age: p.trancheAge, birthdate: null } });
      const { error: errCol } = await getSupabase().from("profiles").update({ tranche_age: p.trancheAge }).eq("id", user.id);
      if (errMeta && errCol) setError("Ton profil est enregistré, mais pas ta tranche d'âge : " + errCol.message);
    }
  };

  const saveColorimetrie = async (c: Colorimetrie) => {
    setProfile((p) => ({ ...p, colorimetrie: c }));
    if (!isSupabaseConfigured) {
      if (demoUser) persistDemo({ ...demoUser, profile: { ...profile, colorimetrie: c } });
      return;
    }
    if (!user) return;
    // Seules `id` et `colorimetrie` sont écrites : l'upsert ne touche pas aux autres colonnes
    // d'une ligne existante, et en crée une aux valeurs par défaut sinon (aucune colonne
    // obligatoire sans défaut, cf. 0001_profiles.sql).
    const { error: err } = await getSupabase().from("profiles").upsert({ id: user.id, colorimetrie: c });
    if (err) {
      console.error("[auth] colorimétrie", err);
      setError("Ta colorimétrie n'a pas pu être enregistrée. Vérifie ta connexion, puis réessaie.");
    }
  };

  const demanderLienReinitialisation: AuthContextValue["demanderLienReinitialisation"] = async (adresse) => {
    // Mode démo : aucun service d'e-mail. Le dire plutôt que prétendre avoir envoyé.
    if (!isSupabaseConfigured) return "demo";
    try {
      const { error: err } = await getSupabase().auth.resetPasswordForEmail(adresse.trim(), {
        redirectTo: estNatif() ? `${REDIRECTION_NATIVE}?${PARAM_RECUPERATION}=1` : `${window.location.origin}/?${PARAM_RECUPERATION}=1`,
      });
      if (!err) return "envoye";
      const m = err.message.toLowerCase();
      if (m.includes("rate limit") || err.status === 429) return "trop_de_tentatives";
      if (m.includes("fetch") || m.includes("network")) return "erreur_reseau";
      // Toute autre réponse (adresse inconnue comprise) : même issue qu'un
      // envoi réussi — ne jamais révéler si un compte existe.
      return "envoye";
    } catch {
      return "erreur_reseau";
    }
  };

  const enregistrerNouveauMotDePasse: AuthContextValue["enregistrerNouveauMotDePasse"] = async (motDePasse) => {
    if (!isSupabaseConfigured) return "Mode démo : aucun mot de passe n'est enregistré.";
    try {
      const { error: err } = await getSupabase().auth.updateUser({ password: motDePasse });
      return err ? messageErreurNouveauMotDePasse(err.message) : null;
    } catch (e) {
      return messageErreurNouveauMotDePasse(e instanceof Error ? e.message : "network");
    }
  };

  const terminerRecuperation: AuthContextValue["terminerRecuperation"] = async (deconnecter) => {
    setRecuperation("aucune");
    // L'URL garde le marqueur et le code : les retirer évite qu'un
    // rechargement rouvre le parcours.
    window.history.replaceState(null, "", window.location.pathname);
    if (deconnecter && isSupabaseConfigured) await getSupabase().auth.signOut();
  };

  const value: AuthContextValue = {
    ready,
    signedIn: Boolean(user || demoUser),
    justSignedUp,
    profileLoaded: !isSupabaseConfigured || profilChargeReel,
    profilIllisible: isSupabaseConfigured && profilIllisible,
    demoMode: !isSupabaseConfigured,
    email: user?.email ?? demoUser?.email ?? null,
    inscritLe: user?.created_at ?? demoUser?.creeLe ?? null,
    userId: user?.id ?? null,
    profile,
    error,
    signUpEmail,
    signInEmail,
    signInGoogle,
    signInApple,
    signOut,
    deleteAccount,
    saveProfile,
    saveColorimetrie,
    clearError: () => setError(null),
    connexionEchouee,
    oublierConnexionEchouee: () => setConnexionEchouee(false),
    recuperation,
    demanderLienReinitialisation,
    enregistrerNouveauMotDePasse,
    terminerRecuperation,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
