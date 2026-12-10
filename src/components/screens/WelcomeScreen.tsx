"use client";

import { t } from "@/lib/langue";
import { useCapsela } from "@/lib/store";
import Button from "@/components/Button";
import LogoCapsela from "@/components/LogoCapsela";

export default function WelcomeScreen() {
  const { actions } = useCapsela();

  return (
    // FOND IVOIRE (10/12/2026, signalé sur iPhone : « le background avec le prune ne convient plus », et une bande claire sous la barre
    // d'état au-dessus du fond sombre). L'accueil prend l'ivoire de la palette prune, comme le reste de l'app : plus de bande, plus de
    // barre d'état à éclaircir. Avant : fond encre, logo clair, bouton secondaire en filet clair.
    <div className="absolute inset-0 flex flex-col bg-cream">
      <div className="flex-1 flex flex-col justify-center items-center text-center px-[34px]">
        <LogoCapsela taille="lg" />
        {/* Sur une ligne, en Manrope (10/12/2026, demandé). Avant : deux lignes en Bodoni italique. */}
        <div className="text-[clamp(14px,4.4vw,17px)] font-semibold text-terracotta mt-5 leading-[1.35] whitespace-nowrap">
          {t("La bonne tenue,")} {t("au bon moment")}
        </div>
        <div className="text-[13px] text-muted mt-4 leading-[1.55] max-w-[280px]">
          {t("Des idées de tenues adaptées à ton style, à la météo et à tes occasions — pensées à partir de ta capsule et de ton dressing.")}
        </div>
      </div>
      <div className="px-7 pb-10 flex flex-col gap-3">
        <Button variante="principal" pleine={false}
          onClick={actions.startOnb}
        >
          {t("Commencer")}
        </Button>
        {/* UN VRAI BOUTON SECONDAIRE (03/12/2026, demandé : « le même principe que Jow, avec un CTA secondaire J'ai déjà un compte
            Capsela ») : le lien discret sous « Commencer » devient un bouton de même taille, en filet — un seul bouton plein dans le groupe. */}
        <Button variante="secondaire" pleine={false} onClick={actions.goLogin}>
          {t("J'ai déjà un compte Capsela")}
        </Button>
      </div>
    </div>
  );
}
