"use client";

import { t } from "@/lib/langue";
import { useCapsela } from "@/lib/store";
import Button from "@/components/Button";
import LogoCapsela from "@/components/LogoCapsela";

export default function WelcomeScreen() {
  const { actions } = useCapsela();

  return (
    <div className="absolute inset-0 flex flex-col bg-ink">
      <div className="flex-1 flex flex-col justify-center items-center text-center px-[34px]">
        {/* Le logo Capsela, en clair sur le fond sombre (LogoCapsela). */}
        <LogoCapsela taille="lg" claire />
        <div className="font-serif italic text-[21px] text-cream-dark-soft mt-5 leading-[1.35]">
          {t("La bonne tenue,")}
          <br />
          {t("au bon moment")}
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
            Capsela ») : le lien discret sous « Commencer » devient un bouton de même taille, en filet clair sur le fond sombre — un seul
            bouton plein dans le groupe. */}
        <Button variante="secondaire" pleine={false} className="!border-cream/40 !text-cream" onClick={actions.goLogin}>
          {t("J'ai déjà un compte Capsela")}
        </Button>
      </div>
    </div>
  );
}
