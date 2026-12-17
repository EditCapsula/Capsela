-- LES ERREURS DE GÉNÉRATION, SEULEMENT POUR LES PIÈCES ENCORE SANS IMAGE (17/12/2026, demandé : « garde seulement les erreurs des pièces
-- sans image »). Le Suivi technique montrait les 20 derniers échecs, même ceux d'une pièce dont l'image a été générée depuis (les
-- erreurs « Transparent background is not supported » du 06/12/2026, corrigées le jour même).
--
-- `admin_suivi` (migration 0072) est réécrite à l'identique, sauf `erreurs_images` : une ligne par clé visuelle (son dernier échec),
-- gardée seulement si au moins une pièce proposée (non gelée) reliée à cette clé n'a toujours aucune image ; `pieces` donne leurs numéros.
-- Les compteurs (générations, échecs, coût) ne changent pas.
--
-- Aucune donnée n'est modifiée : une fonction remplacée. Réversible : réexécuter la fonction admin_suivi de la migration 0072.

create or replace function public.admin_suivi(p_jours integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  j integer := greatest(1, least(p_jours, 365));
  r jsonb;
begin
  if not public.est_administrateur() then
    raise exception 'Accès réservé à l''administration.' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'images', (
      select jsonb_build_object(
        'total', count(*),
        'reussies', count(*) filter (where success),
        'echouees', count(*) filter (where not success),
        'cout_estime', coalesce(sum(estimated_cost), 0)
      )
      from public.image_generation_logs where created_at > now() - make_interval(days => j)
    ),
    'erreurs_images', (
      select coalesce(jsonb_agg(jsonb_build_object('le', e.le, 'cle', e.cle, 'erreur', e.erreur, 'pieces', e.pieces) order by e.le desc), '[]'::jsonb)
      from (
        select d.le, d.cle, d.erreur, d.pieces
        from (
          select distinct on (l.visual_key)
            l.created_at as le,
            l.visual_key as cle,
            left(coalesce(l.error, ''), 300) as erreur,
            (
              select array_agg(p.id order by p.id)
              from public.vestiaire_universel p
              join public.visual_assets va on va.id = p.visual_asset_id
              where va.visual_key = l.visual_key
                and p.frozen is not true
                and p.url_image is null
                and p.affiliate_image_url is null
            ) as pieces
          from public.image_generation_logs l
          where not l.success and l.created_at > now() - make_interval(days => j)
          order by l.visual_key, l.created_at desc
        ) d
        where d.pieces is not null
        order by d.le desc
        limit 20
      ) e
    ),
    'appels_ia', (
      select coalesce(jsonb_object_agg(fonction, n), '{}'::jsonb)
      from (
        select fonction, sum(n) as n from public.edge_usage
        where jour > current_date - j
        group by fonction
      ) f
    ),
    'administrateurs', (select count(*) from public.administrateurs)
  ) into r;
  return r;
end;
$$;

revoke all on function public.admin_suivi(integer) from public, anon;
grant execute on function public.admin_suivi(integer) to authenticated;
