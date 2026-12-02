"use client";

import Badge from "@/components/Badge";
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

/** En pastille (02/12/2026, demandé : « que le libellé lien partenaire soit une espèce de tag ») : le Badge neutre, en petite taille. */
export default function MentionPartenaire({ className = "" }: { className?: string }) {
  return (
    <span className={"block " + className}>
      <Badge tone="neutre" taille="s">
        {t("Lien partenaire")}
      </Badge>
    </span>
  );
}
