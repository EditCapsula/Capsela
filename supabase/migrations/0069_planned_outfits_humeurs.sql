-- PLUSIEURS ENVIES pour une tenue planifiée (01/12/2026, demandé : « est-il possible de choisir plusieurs préférences ? »).
-- À exécuter à la main dans l'éditeur SQL. Non destructive : aucune donnée n'est effacée ni modifiée.
--
-- 1. Nouvelle colonne `mood_styles` (liste). `mood_style` reste : l'app y écrit toujours la première envie, que les versions
--    précédentes de l'app lisent.
-- 2. La contrainte de `mood_style` (migration 0048) ne connaissait pas « leger » (« Léger et ventilé », ajouté le 04/11/2026) : une
--    tenue planifiée avec cette envie ne pouvait pas l'enregistrer. Elle est remplacée par la liste complète.
--
-- L'app fonctionne avant cette migration : seule la première envie est gardée, et l'écran le dit.
-- Réversible :
--   alter table public.planned_outfits drop column if exists mood_styles;
--   (la contrainte élargie peut rester : elle n'interdit rien de ce que l'ancienne permettait)

alter table public.planned_outfits
  add column if not exists mood_styles text[]
  check (mood_styles is null or mood_styles <@ array['elegant', 'feminin', 'decontracte', 'audacieux', 'confortable', 'leger']::text[]);

alter table public.planned_outfits drop constraint if exists planned_outfits_mood_style_check;
alter table public.planned_outfits
  add constraint planned_outfits_mood_style_check
  check (mood_style is null or mood_style in ('elegant', 'feminin', 'decontracte', 'audacieux', 'confortable', 'leger'));
