-- L'ADMINISTRATION, LECTURE DU PILOTAGE (10/12/2026, brief « Refonte et évolution de l'administration Capsela », docs/administration-refonte.md).
--
-- LECTURE SEULE. Aucune table créée, aucune ligne écrite, aucune règle existante modifiée. Des fonctions `security definer` qui
-- commencent toutes par vérifier `est_administrateur()` (migration 0070) et ne renvoient que des NOMBRES ou des lignes réduites :
-- jamais d'adresse e-mail, de nom, de ville ni de photo. Le site est statique : ce contrôle dans la base EST la vérification côté serveur.
-- Le profil de style (genre, silhouette déclarée, styles, colorimétrie) : en RÉPARTITION dans la vue d'ensemble, et sur la fiche d'un
-- compte (arbitré le 10/12/2026, « faisons les deux » ; la politique de confidentialité le dit, section 4).
--
-- Ce que disent les chiffres, exactement :
--   · « actif » : un compte qui s'est connecté, a demandé une autre tenue ou a noté une tenue portée dans la période ;
--   · « autres tenues demandées » : le compteur du quota (0032), qui ne compte QUE le geste « Autre tenue » — la tenue du jour,
--     générée à l'ouverture, n'est jamais comptée ;
--   · « tenues portées » : `outfit_history`.

create or replace function public.admin_statistiques()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  r jsonb;
begin
  if not public.est_administrateur() then
    raise exception 'Accès réservé à l''administration.' using errcode = '42501';
  end if;
  with actifs as (
    select id as user_id, last_sign_in_at as quand from auth.users
    union all select user_id, jour::timestamptz from public.generation_quota
    union all select user_id, occurred_at from public.outfit_history
  )
  select jsonb_build_object(
    'comptes', (select count(*) from auth.users),
    'profils_completes', (select count(*) from public.profiles where completed),
    'actifs_7j', (select count(distinct user_id) from actifs where quand > now() - interval '7 days'),
    'actifs_30j', (select count(distinct user_id) from actifs where quand > now() - interval '30 days'),
    'pieces_catalogue', (select count(*) from public.vestiaire_universel where frozen is not true),
    'pieces_gelees', (select count(*) from public.vestiaire_universel where frozen is true),
    'pieces_dressing', (select count(*) from public.dressing_items),
    'autres_tenues_30j', (select coalesce(sum(utilisees), 0) from public.generation_quota where jour > current_date - 30),
    'tenues_portees', (select count(*) from public.outfit_history),
    'tenues_portees_30j', (select count(*) from public.outfit_history where occurred_at > now() - interval '30 days'),
    'looks', (select count(*) from public.saved_looks),
    'planifications', (select count(*) from public.planned_outfits),
    'valises', (select count(*) from public.valises),
    'premium_actifs', (select count(*) from public.premium_access where actif and (expire_le is null or expire_le > now())),
    'premium_par_source', (
      select coalesce(jsonb_object_agg(source, n), '{}'::jsonb)
      from (
        select source, count(*) as n from public.premium_access
        where actif and (expire_le is null or expire_le > now())
        group by source
      ) s
    )
  ) into r;
  return r;
end;
$$;

-- Les inscriptions par semaine (lundi), les `p_semaines` dernières, semaines vides comprises.
create or replace function public.admin_inscriptions(p_semaines integer default 12)
returns table (semaine date, inscriptions bigint)
language plpgsql
stable
security definer
set search_path = public, auth
as $$
begin
  if not public.est_administrateur() then
    raise exception 'Accès réservé à l''administration.' using errcode = '42501';
  end if;
  return query
    select s::date, count(u.id)
    from generate_series(
      date_trunc('week', now()) - make_interval(weeks => greatest(1, least(p_semaines, 104)) - 1),
      date_trunc('week', now()),
      interval '1 week'
    ) s
    left join auth.users u on date_trunc('week', u.created_at) = s
    group by s
    order by s;
end;
$$;

-- Les comptes, 25 par page, les plus récents d'abord. `p_recherche` : le début d'un identifiant. `total` : le nombre de comptes trouvés.
create or replace function public.admin_utilisateurs(p_page integer default 0, p_recherche text default null)
returns table (
  id uuid,
  inscrit_le timestamptz,
  derniere_connexion timestamptz,
  derniere_activite timestamptz,
  profil_complete boolean,
  premium boolean,
  premium_source text,
  pieces_dressing bigint,
  tenues_portees bigint,
  total bigint
)
language plpgsql
stable
security definer
set search_path = public, auth
as $$
begin
  if not public.est_administrateur() then
    raise exception 'Accès réservé à l''administration.' using errcode = '42501';
  end if;
  return query
    select
      u.id,
      u.created_at,
      u.last_sign_in_at,
      greatest(
        u.last_sign_in_at,
        (select max(g.jour)::timestamptz from public.generation_quota g where g.user_id = u.id),
        (select max(h.occurred_at) from public.outfit_history h where h.user_id = u.id)
      ),
      coalesce(p.completed, false),
      coalesce(pa.actif and (pa.expire_le is null or pa.expire_le > now()), false),
      pa.source,
      (select count(*) from public.dressing_items d where d.user_id = u.id),
      (select count(*) from public.outfit_history h where h.user_id = u.id),
      count(*) over ()
    from auth.users u
    left join public.profiles p on p.id = u.id
    left join public.premium_access pa on pa.user_id = u.id
    where p_recherche is null or trim(p_recherche) = '' or u.id::text like lower(trim(p_recherche)) || '%'
    order by u.created_at desc
    limit 25 offset greatest(p_page, 0) * 25;
end;
$$;

-- La fiche d'un compte : ses dates, son mode de connexion, son abonnement et ses volumes. Rien de ce qu'il a écrit ou photographié.
create or replace function public.admin_utilisateur(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  r jsonb;
begin
  if not public.est_administrateur() then
    raise exception 'Accès réservé à l''administration.' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'id', u.id,
    'inscrit_le', u.created_at,
    'derniere_connexion', u.last_sign_in_at,
    'email_confirme', u.email_confirmed_at is not null,
    'connexion', coalesce(u.raw_app_meta_data ->> 'provider', 'email'),
    'profil_complete', coalesce(p.completed, false),
    'premium', coalesce(pa.actif and (pa.expire_le is null or pa.expire_le > now()), false),
    'premium_source', pa.source,
    'premium_expire_le', pa.expire_le,
    'pieces_dressing', (select count(*) from public.dressing_items d where d.user_id = u.id),
    'tenues_portees', (select count(*) from public.outfit_history h where h.user_id = u.id),
    'derniere_tenue_portee', (select max(h.occurred_at) from public.outfit_history h where h.user_id = u.id),
    'autres_tenues_30j', (select coalesce(sum(g.utilisees), 0) from public.generation_quota g where g.user_id = u.id and g.jour > current_date - 30),
    'looks', (select count(*) from public.saved_looks l where l.user_id = u.id),
    'planifications', (select count(*) from public.planned_outfits o where o.user_id = u.id),
    'valises', (select count(*) from public.valises v where v.user_id = u.id),
    'administrateur', exists (select 1 from public.administrateurs a where a.user_id = u.id),
    'genre', p.gender,
    'morphologie', p.morphology,
    'styles', coalesce(to_jsonb(p.styles), '[]'::jsonb),
    'colorimetrie', case when p.colorimetrie ->> 'statut' = 'faite' then p.colorimetrie ->> 'libelle' else null end
  ) into r
  from auth.users u
  left join public.profiles p on p.id = u.id
  left join public.premium_access pa on pa.user_id = u.id
  where u.id = p_id;
  return r;
end;
$$;

-- Le suivi technique : les générations d'images du catalogue (réussites, échecs, coût estimé) et les appels aux fonctions IA, par jour.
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
      select coalesce(jsonb_agg(e order by e.le desc), '[]'::jsonb)
      from (
        select created_at as le, visual_key as cle, left(coalesce(error, ''), 300) as erreur
        from public.image_generation_logs
        where not success and created_at > now() - make_interval(days => j)
        order by created_at desc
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

-- La répartition des profils de style : combien de profils par genre, silhouette déclarée, style et saison de colorimétrie. Des
-- comptes, jamais des personnes.
create or replace function public.admin_repartitions()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  r jsonb;
begin
  if not public.est_administrateur() then
    raise exception 'Accès réservé à l''administration.' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'profils', (select count(*) from public.profiles where completed),
    'genres', (
      select coalesce(jsonb_object_agg(k, n), '{}'::jsonb)
      from (select coalesce(gender, 'non_renseigne') as k, count(*) as n from public.profiles where completed group by 1) g
    ),
    'morphologies', (
      select coalesce(jsonb_object_agg(k, n), '{}'::jsonb)
      from (select coalesce(morphology, 'non_renseignee') as k, count(*) as n from public.profiles where completed group by 1) m
    ),
    'styles', (
      select coalesce(jsonb_object_agg(k, n), '{}'::jsonb)
      from (select s as k, count(*) as n from public.profiles, unnest(styles) s where completed group by 1) st
    ),
    'colorimetries', (
      select coalesce(jsonb_object_agg(k, n), '{}'::jsonb)
      from (
        select case when colorimetrie ->> 'statut' = 'faite' then coalesce(colorimetrie ->> 'libelle', 'Faite') else 'non_faite' end as k, count(*) as n
        from public.profiles where completed group by 1
      ) c
    )
  ) into r;
  return r;
end;
$$;

revoke all on function public.admin_repartitions() from public, anon;
grant execute on function public.admin_repartitions() to authenticated;
revoke all on function public.admin_statistiques() from public, anon;
revoke all on function public.admin_inscriptions(integer) from public, anon;
revoke all on function public.admin_utilisateurs(integer, text) from public, anon;
revoke all on function public.admin_utilisateur(uuid) from public, anon;
revoke all on function public.admin_suivi(integer) from public, anon;
grant execute on function public.admin_statistiques() to authenticated;
grant execute on function public.admin_inscriptions(integer) to authenticated;
grant execute on function public.admin_utilisateurs(integer, text) to authenticated;
grant execute on function public.admin_utilisateur(uuid) to authenticated;
grant execute on function public.admin_suivi(integer) to authenticated;

-- RETOUR ARRIÈRE (rien d'autre à défaire : aucune donnée n'a été écrite) :
-- drop function if exists public.admin_statistiques();
-- drop function if exists public.admin_inscriptions(integer);
-- drop function if exists public.admin_utilisateurs(integer, text);
-- drop function if exists public.admin_utilisateur(uuid);
-- drop function if exists public.admin_suivi(integer);
-- drop function if exists public.admin_repartitions();
