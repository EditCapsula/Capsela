-- LA SOURCE « WEB » DE PREMIUM (17/12/2026, demandé : « prépare l'intégration RevenueCat Web Billing »). Un abonnement pris sur
-- app.capsela.app passe par RevenueCat Web Billing ; le webhook revenuecat-webhook l'écrit dans premium_access avec la source « web »
-- (_shared/revenuecat.ts, sourceDuStore). La contrainte de la migration 0031 n'acceptait que manuel, app_store et play_store.
--
-- À exécuter AVANT de poser la clé NEXT_PUBLIC_REVENUECAT_WEB_KEY : sans elle, l'écriture d'un achat web serait refusée par la base.
-- Aucune donnée n'est modifiée. Réversible : remettre la contrainte d'origine (bloc « Annuler »).

alter table public.premium_access drop constraint if exists premium_access_source_check;
alter table public.premium_access add constraint premium_access_source_check
  check (source in ('manuel', 'app_store', 'play_store', 'web'));

-- Annuler (seulement si aucune ligne « web » n'existe) :
--   alter table public.premium_access drop constraint if exists premium_access_source_check;
--   alter table public.premium_access add constraint premium_access_source_check check (source in ('manuel', 'app_store', 'play_store'));
