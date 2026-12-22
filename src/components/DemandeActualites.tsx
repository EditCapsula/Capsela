"use client";

import { useEffect, useState } from "react";
import BottomSheet from "@/components/BottomSheet";
import Button from "@/components/Button";
import { afficherToast } from "@/components/ToastCapsela";
import { actualitesDisponiblesIci, demanderLesActualites, synchroniserActualites } from "@/lib/actualites";
import { useAuth } from "@/lib/auth";
import { t } from "@/lib/langue";
import { diagnostiquerNotifications } from "@/lib/notifications";
import { useCapsela } from "@/lib/store";

/*
 * « RECEVOIR LES ACTUALITÉS DE CAPSELA ? » (22/12/2026, actualites.ts) : posée une fois sur l'accueil, après sa visite guidée, à qui a
 * déjà autorisé les notifications. Fermer la feuille vaut non : la question ne revient pas, le choix reste dans Réglages › Notifications.
 */
const DELAI_MS = 2500;

export default function DemandeActualites() {
  const { state } = useCapsela();
  const auth = useAuth();
  const [ouverte, setOuverte] = useState(false);
  const prefs = auth.profile.prefs;
  const pret = auth.signedIn && auth.profileLoaded && auth.profile.completed && state.screen === "home";
  const choix = prefs.actualites;
  const accueilDecouvert = Boolean(prefs.visitesVues?.includes("accueil"));

  useEffect(() => {
    if (!pret || !actualitesDisponiblesIci() || choix !== undefined || !accueilDecouvert) return;
    let annule = false;
    const minuteur = window.setTimeout(async () => {
      const autorisee = Boolean((await diagnostiquerNotifications())?.autorisee);
      // Une autre feuille est déjà ouverte (achat, pièce…) : la question attendra la prochaine visite de l'accueil.
      const occupe = Boolean(document.querySelector('[role="dialog"]'));
      if (!annule && !occupe && demanderLesActualites({ disponible: true, choix, autorisee, accueilDecouvert })) setOuverte(true);
    }, DELAI_MS);
    return () => {
      annule = true;
      window.clearTimeout(minuteur);
    };
  }, [pret, choix, accueilDecouvert]);

  const repondre = (oui: boolean) => {
    setOuverte(false);
    void auth.saveProfile({ ...auth.profile, prefs: { ...prefs, actualites: oui } });
    if (oui) void synchroniserActualites(true, true).then((etat) => etat === "actives" && afficherToast(t("C'est noté : tu recevras les actus Capsela.")));
  };

  return (
    <BottomSheet title={t("Les actus Capsela")} open={ouverte} onClose={() => repondre(false)}>
      <p className="text-[13px] text-ink-soft leading-[1.5]">
        {t("Veux-tu recevoir une notification pour les nouveautés et les éditions spéciales, comme celle des fêtes ? Tu peux changer d'avis dans Réglages, Notifications.")}
      </p>
      <Button variante="principal" className="mt-5" onClick={() => repondre(true)}>
        {t("Oui, me prévenir")}
      </Button>
      <Button variante="contour" className="mt-[10px]" onClick={() => repondre(false)}>
        {t("Non merci")}
      </Button>
    </BottomSheet>
  );
}
