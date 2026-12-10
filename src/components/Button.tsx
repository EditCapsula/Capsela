import type { ButtonHTMLAttributes } from "react";

/**
 * LE BOUTON (02/10/2026, audit design system : « chaque écran écrit son propre <button> »). Un seul composant
 * pour les boutons ARRONDIS en capitales (`t-bouton`) : même hauteur, même forme, mêmes états. Les variantes ne
 * changent que la couleur :
 *
 *   principal    crème sur terracotta-deep — l'action de l'écran. `terracotta-deep` et non `terracotta` : le crème
 *                sur l'ancien #A66950 donnait 3,82:1 (sous les 4,5:1 du texte courant), sur #9E5B43 de 4,51:1.
 *   sombre       crème sur encre — plus utilisée depuis le 10/12/2026 (demandé : « pourquoi tous les CTA ne sont pas en
 *                prune ») : toute action pleine est en prune, `principal`.
 *   destructif   supprimer, retirer — en prune comme `principal` depuis le 10/12/2026 (demandé : « le bouton supprimer mon
 *                compte est toujours en terracotta ») ; c'est le libellé et la confirmation qui disent la suppression.
 *   secondaire   texte terracotta, filet — l'alternative à l'action principale
 *   contour      texte et filet terracotta — la seconde action d'une paire
 *   claire       encre sur crème — l'action pleine posée SUR un fond terracotta (hero de l'accueil et de la tenue)
 *
 * Pleine largeur par défaut (`pleine={false}` pour un bouton à sa taille). 52 px de haut au moins : la cible
 * tactile reste confortable. Non migrés volontairement : les actions sans fond (`t-cta`, `t-lien`), les boutons
 * dont la couleur est calculée (désactivation par style en ligne), et les boutons ronds ou à puce.
 */
const VARIANTES = {
  principal: "bg-terracotta-deep active:bg-terracotta-hover text-cream",
  sombre: "bg-ink text-cream",
  destructif: "bg-terracotta-deep active:bg-terracotta-hover text-cream",
  secondaire: "border border-border text-terracotta",
  contour: "border border-terracotta text-terracotta",
  claire: "bg-cream text-ink",
} as const;

export type VarianteBouton = keyof typeof VARIANTES;

export default function Button({
  variante = "principal",
  pleine = true,
  className = "",
  type = "button",
  children,
  ...props
}: {
  variante?: VarianteBouton;
  pleine?: boolean;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      {...props}
      className={
        "rounded-full t-bouton text-center cursor-pointer min-h-[52px] motion-safe:transition-transform motion-safe:active:scale-[.985] items-center justify-center gap-[8px] disabled:opacity-50 disabled:cursor-not-allowed " +
        // Un remplissage horizontal imposé par l'appelant (bouton à sa taille) remplace celui par défaut.
        (/(^|\s)px-/.test(className) ? "" : "px-5 ") +
        (pleine ? "flex w-full " : "inline-flex ") +
        VARIANTES[variante] +
        (className ? " " + className : "")
      }
    >
      {children}
    </button>
  );
}

/**
 * L'ACTION DISCRÈTE posée sur la carte du look (fond des hero, --color-hero-background, depuis le 14/10/2026 ; hero de l'accueil et de la tenue, 02/10/2026 : les deux écrans
 * écrivaient chacun la leur, l'une à fond translucide, l'autre à filet). Un filet, sans aplat : elle ne peut pas
 * être confondue avec l'action pleine. `actif` : un état coché (ex. « Enregistrée ») prend un léger aplat.
 */
export function BoutonDiscret({
  actif = false,
  className = "",
  type = "button",
  children,
  style,
  ...props
}: { actif?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      {...props}
      className={"flex items-center justify-center gap-[6px] rounded-full text-[12px] cursor-pointer disabled:cursor-default disabled:opacity-45 " + className}
      style={{
        minHeight: 44,
        background: actif ? "rgba(29,26,22,.07)" : "transparent",
        border: "1px solid rgba(29,26,22,.22)",
        color: "var(--color-ink)",
        ...style,
      }}
    >
      {children}
    </button>
  );
}
