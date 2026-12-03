"use client";

import { t } from "@/lib/langue";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { useCapsela } from "@/lib/store";
import BoutonRetour from "@/components/BoutonRetour";
import { emailPlausible } from "@/lib/motDePasse";
import Button from "@/components/Button";
import Input, { ChampMotDePasse } from "@/components/Input";
import LogoCapsela from "@/components/LogoCapsela";
import ConnexionSociale from "@/components/ConnexionSociale";

export default function LoginScreen() {
  const { state, actions } = useCapsela();
  const auth = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotBusy, setForgotBusy] = useState(false);
  const [forgotErreur, setForgotErreur] = useState<string | null>(null);

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    await auth.signInEmail(email.trim(), password);
    setBusy(false);
    // Navigation post-connexion centralisée dans App.tsx (réagit à signedIn/profileCompleted) :
    // lire auth.profile ici serait lire une valeur pas encore mise à jour (state React asynchrone).
  };

  // Écran Se connecter (correctif 24/08/2026, signalé : un compte créé via
  // Google ne pouvait pas se reconnecter par ce biais, seul e-mail/mot de
  // passe était proposé ici). Jamais markSignupIntent ici, à la différence
  // d'AuthScreen (Créer un compte) : cet écran suppose un compte déjà
  // existant, il ne doit jamais être traité comme une nouvelle inscription.
  // Apple (05/11/2026) : même chemin que Google, jamais d'intention d'inscription ici (cf. plus haut).
  const submitApple = async () => {
    if (busy) return;
    setBusy(true);
    await auth.signInApple();
    setBusy(false);
  };

  const submitGoogle = async () => {
    if (busy) return;
    setBusy(true);
    await auth.signInGoogle();
    setBusy(false);
  };

  /**
   * MOT DE PASSE OUBLIÉ (recette du 26/09/2026). Jusqu'ici le bouton ne
   * faisait qu'afficher « Lien envoyé » ; il appelle désormais
   * `resetPasswordForEmail` (Supabase Auth). La confirmation ne dit jamais si
   * l'adresse a un compte : même phrase dans les deux cas.
   */
  const envoyerLien = async () => {
    if (forgotBusy) return;
    if (!emailPlausible(email)) return setForgotErreur(t("Cette adresse e-mail ne semble pas complète."));
    setForgotErreur(null);
    setForgotBusy(true);
    const issue = await auth.demanderLienReinitialisation(email);
    setForgotBusy(false);
    if (issue === "envoye") setForgotSent(true);
    else if (issue === "demo") setForgotErreur(t("Mode démo : aucun e-mail ne peut être envoyé."));
    else if (issue === "trop_de_tentatives") setForgotErreur(t("Trop de demandes — réessaie dans quelques minutes."));
    else setForgotErreur(t("Connexion impossible. Vérifie ton réseau et réessaie."));
  };
  const fermerOubli = () => {
    setForgotOpen(false);
    setForgotSent(false);
    setForgotErreur(null);
  };

  if (forgotOpen) {
    return (
      <div className="scrollarea absolute inset-0 overflow-y-auto flex flex-col px-7 pt-[14px] pb-[30px]">
        {/* Le logo en tête, comme sur l'écran de connexion (03/12/2026, signalé sur « Vérifie ta boîte mail » : « il manque le logo ici »). */}
        <div className="flex items-center justify-between">
          <BoutonRetour onClick={fermerOubli} label={t("Revenir à la connexion")} />
          <LogoCapsela />
          <div className="w-[38px] flex-shrink-0" />
        </div>

        {forgotSent ? (
          <div className="mt-[30px] flex flex-col items-center text-center py-5">
            {/* Une enveloppe dessinée plutôt que le caractère ✉, que certains téléphones affichent en emoji (pas d'emoji dans l'interface). */}
            <span aria-hidden="true" className="w-[52px] h-[52px] rounded-full bg-warm-bg text-terracotta flex items-center justify-center mb-4">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <rect x="3" y="5.5" width="18" height="13" rx="2" />
                <path d="M3.5 7l8.5 6.5L20.5 7" />
              </svg>
            </span>
            <div className="t-titre-carte text-ink">{t("Vérifie ta boîte mail")}</div>
            <div className="text-[13px] text-muted mt-2 leading-[1.5] max-w-[280px]">
              {t("Si un compte correspond à cette adresse, tu recevras un e-mail pour réinitialiser ton mot de passe.")}
            </div>
            <Button variante="principal" className="mt-[22px]"
              onClick={fermerOubli}
            >
              {t("Retour à la connexion")}
            </Button>
          </div>
        ) : (
          <>
            <div className="mt-[30px]">
              <div className="t-titre-ecran text-ink">
                {t("Réinitialiser mon")} <span className="italic text-terracotta">{t("mot de passe")}</span>
              </div>
              <div className="t-chapeau text-muted mt-[10px]">
                {t("Entre ton adresse e-mail et nous t'enverrons un lien pour créer un nouveau mot de passe.")}
              </div>
            </div>
            <label className="mt-[26px] flex flex-col gap-[6px]">
              <span className="t-label text-muted">{t("E-mail")}</span>
              <Input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("Adresse e-mail")}
              />
            </label>
            {forgotErreur && (
              <div role="alert" className="mt-3 text-[12px] text-rust leading-[1.5]">
                {forgotErreur}
              </div>
            )}
            <Button variante="principal" pleine={false} className="mt-5"
              onClick={envoyerLien}
              disabled={forgotBusy}
            >
              {forgotBusy ? t("Un instant…") : t("Recevoir le lien")}
            </Button>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="scrollarea absolute inset-0 overflow-y-auto flex flex-col px-7 pt-[14px] pb-[30px]">
      <div className="flex items-center justify-between">
        {/* Le retour mène d'où l'on venait (01/12/2026, loginRetour) : la présentation, l'écran de bienvenue ou la création de compte. */}
        <BoutonRetour
          onClick={actions.quitterConnexion}
          label={state.loginRetour === "onboarding" ? t("Revenir à la présentation") : state.loginRetour === "welcome" ? t("Revenir à l'accueil") : t("Revenir à la création de compte")}
        />
        <LogoCapsela />
        <div className="w-[38px] flex-shrink-0" />
      </div>

      <div className="mt-[30px]">
        <div className="t-titre-ecran text-ink">
          {t("Content de te")} <span className="italic text-terracotta">{t("revoir")}</span>
        </div>
        <div className="t-chapeau text-muted mt-[10px]">
          {t("Connecte-toi pour retrouver ton dressing et ta tenue du jour.")}
        </div>
      </div>

      <ConnexionSociale onApple={submitApple} onGoogle={submitGoogle} occupe={busy} />

      <div className="flex flex-col gap-3">
        <Input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t("Adresse e-mail")}
        />
        <ChampMotDePasse
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={t("Mot de passe")}
        />
      </div>

      <button
        onClick={() => setForgotOpen(true)}
        className="mt-3 self-end text-[12px] text-terracotta cursor-pointer"
      >
        {t("Mot de passe oublié ?")}
      </button>

      {auth.error && (
        <div className="mt-4 bg-error-bg border border-error-border rounded-champ px-4 py-3 text-[12px] text-rust leading-[1.45]">
          {auth.error}
        </div>
      )}

      <Button pleine={false} className="mt-5" onClick={submit} disabled={busy}>
        {busy ? t("Un instant…") : t("Se connecter")}
      </Button>

      <div className="flex-1" />
      <div className="text-center pt-4 pb-[6px] text-[13px] text-muted">
        {t("Pas encore de compte")} ·{" "}
        <button onClick={actions.goAuth} className="text-terracotta cursor-pointer">
          {t("Créer un compte")}
        </button>
      </div>
    </div>
  );
}
