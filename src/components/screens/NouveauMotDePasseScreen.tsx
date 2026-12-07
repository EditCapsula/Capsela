"use client";

import { t } from "@/lib/langue";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { validerNouveauMotDePasse } from "@/lib/motDePasse";
import ExigencesMotDePasse from "@/components/ExigencesMotDePasse";
import { useCapsela } from "@/lib/store";
import Button from "@/components/Button";
import { ChampMotDePasse } from "@/components/Input";
import LogoCapsela from "@/components/LogoCapsela";

/**
 * « NOUVEAU MOT DE PASSE » — ouvert par le lien de réinitialisation reçu par
 * e-mail (recette du 26/09/2026, cf. motDePasse.ts). App.tsx l'affiche à la
 * place de tout autre écran tant que `auth.recuperation` n'est pas "aucune" :
 * la session de récupération ne doit mener nulle part ailleurs avant que le
 * mot de passe soit choisi.
 *
 * Trois états : le formulaire, la confirmation (« Se connecter » ferme la
 * session de récupération et ouvre l'écran de connexion), et le lien expiré
 * ou invalide.
 */
export default function NouveauMotDePasseScreen() {
  const auth = useAuth();
  const { actions } = useCapsela();
  const [motDePasse, setMotDePasse] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [fait, setFait] = useState(false);

  const allerALaConnexion = async () => {
    await auth.terminerRecuperation(true);
    actions.goLogin();
  };

  const enregistrer = async () => {
    if (envoi) return;
    const invalide = validerNouveauMotDePasse(motDePasse, confirmation);
    if (invalide === "trop_faible") return setErreur(t("Ton mot de passe doit respecter les quatre critères ci-dessus."));
    if (invalide === "differents") return setErreur(t("Les deux mots de passe ne sont pas identiques."));
    setErreur(null);
    setEnvoi(true);
    const refus = await auth.enregistrerNouveauMotDePasse(motDePasse);
    setEnvoi(false);
    if (refus) setErreur(refus);
    else setFait(true);
  };

  if (auth.recuperation === "lien_invalide") {
    return (
      <div className="scrollarea absolute inset-0 overflow-y-auto flex flex-col px-7 pt-[22px] pb-[30px]">
        {/* Le logo en tête, comme sur l'écran de connexion (02/11/2026, signalé : il manquait). */}
        <div className="flex justify-center mb-[30px]">
          <LogoCapsela />
        </div>
        <div className="t-titre-ecran text-ink">
          {t("Ce lien n'est plus")} <span className="italic text-terracotta">{t("valide")}</span>
        </div>
        <div className="t-chapeau text-muted mt-[10px]">
          {t("Il a expiré ou a déjà servi. Demande un nouveau lien depuis l'écran de connexion, avec « Mot de passe oublié ? ».")}
        </div>
        <Button variante="principal" pleine={false} className="mt-7"
          onClick={allerALaConnexion}
        >
          {t("Retour à la connexion")}
        </Button>
      </div>
    );
  }

  if (fait) {
    return (
      <div className="scrollarea absolute inset-0 overflow-y-auto flex flex-col px-7 pt-[22px] pb-[30px]">
        {/* Le logo en tête, comme sur l'écran de connexion (02/11/2026, signalé : il manquait). */}
        <div className="flex justify-center mb-[30px]">
          <LogoCapsela />
        </div>
        <div className="t-titre-ecran text-ink">
          {t("Ton mot de passe a été")} <span className="italic text-terracotta">{t("mis à jour")}</span>
        </div>
        <div className="t-chapeau text-muted mt-[10px]">{t("Tu peux maintenant te connecter avec ton nouveau mot de passe.")}</div>
        <Button variante="principal" pleine={false} className="mt-7"
          onClick={allerALaConnexion}
        >
          {t("Se connecter")}
        </Button>
      </div>
    );
  }

  return (
    <div className="scrollarea absolute inset-0 overflow-y-auto flex flex-col px-7 pt-[22px] pb-[30px]">
      {/* Le logo en tête, comme sur l'écran de connexion (02/11/2026, signalé : il manquait). */}
      <div className="flex justify-center mb-[30px]">
        <LogoCapsela />
      </div>
      <div className="t-titre-ecran text-ink">
        {t("Nouveau")} <span className="italic text-terracotta">{t("mot de passe")}</span>
      </div>
      <div className="t-chapeau text-muted mt-[10px]">
        {t("Choisis ton nouveau mot de passe, puis confirme-le.")}
      </div>
      <form
        className="flex flex-col gap-3 mt-[26px]"
        onSubmit={(e) => {
          e.preventDefault();
          enregistrer();
        }}
      >
        <label className="flex flex-col gap-[6px]">
          <span className="t-label text-muted">{t("Nouveau mot de passe")}</span>
          <ChampMotDePasse
            autoComplete="new-password"
            aria-describedby="exigences-nouveau-mot-de-passe"
            value={motDePasse}
            onChange={(e) => setMotDePasse(e.target.value)}
          />
        </label>
        {/* Les mêmes critères qu'à la création du compte (07/12/2026), cochés pendant la saisie. */}
        <ExigencesMotDePasse id="exigences-nouveau-mot-de-passe" motDePasse={motDePasse} />
        <label className="flex flex-col gap-[6px]">
          <span className="t-label text-muted">{t("Confirmer le nouveau mot de passe")}</span>
          <ChampMotDePasse
            autoComplete="new-password"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
          />
        </label>
        {erreur && (
          <div role="alert" className="text-[12px] text-rust leading-[1.5]">
            {erreur}
          </div>
        )}
        <Button variante="principal" pleine={false} className="mt-2"
          type="submit"
          disabled={envoi}
        >
          {envoi ? t("Un instant…") : t("Enregistrer mon nouveau mot de passe")}
        </Button>
      </form>
    </div>
  );
}
