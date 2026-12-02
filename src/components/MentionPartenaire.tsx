"use client";

import { t } from "@/lib/langue";

/**
 * LA MENTION « LIEN PARTENAIRE » (01/12/2026, premiers liens d'affiliation MacAlyster via Awin). Tout bouton « Acheter » mène à un lien
 * d'affiliation : il doit être reconnaissable comme commercial (docs/legal/README.md, « Liens Acheter »). Une seule phrase, la même
 * partout, posée sous le bouton. Le lien lui-même porte `rel="sponsored"`. Réduite à « Lien partenaire » le 02/12/2026 (demandé : « pas
 * besoin de préciser Capsela peut percevoir une commission ») : la commission est expliquée dans les CGU (« Liens partenaires »).
 *
 * Le moteur reste neutre : une pièce qui a un lien n'est pas proposée plus souvent qu'une autre.
 */
export const REL_PARTENAIRE = "noopener noreferrer sponsored";

export default function MentionPartenaire({ className = "" }: { className?: string }) {
  return (
    <p className={"text-[11px] text-muted leading-[1.4] " + className}>
      {t("Lien partenaire")}
    </p>
  );
}
