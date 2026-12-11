-- 0074 — LES DEMANDES DES MARQUES (11/12/2026, brief « site vitrine », 4)
-- Le formulaire « Proposer votre marque » du site vitrine (www.capsela.app/marques/) part vers la fonction demande-marque, qui écrit ici
-- avec la clé privilégiée. Aucun accès depuis l'app ni le site : RLS active, aucune politique (seule la clé privilégiée lit et écrit).
-- empreinte_adresse : SHA-256 salé de l'adresse IP, pour limiter à 5 demandes par heure ; jamais l'adresse elle-même.
-- Non destructive : une table nouvelle, rien d'autre n'est touché.

create table if not exists public.demandes_marques (
  id bigint generated always as identity primary key,
  cree_le timestamptz not null default now(),
  marque text not null check (char_length(marque) between 1 and 120),
  site text not null check (char_length(site) between 1 and 320),
  email text not null check (char_length(email) between 3 and 200),
  langue text not null default 'fr' check (langue in ('fr', 'en')),
  empreinte_adresse text not null,
  traitee boolean not null default false
);

create index if not exists demandes_marques_empreinte_idx on public.demandes_marques (empreinte_adresse, cree_le);

alter table public.demandes_marques enable row level security;
revoke all on public.demandes_marques from anon, authenticated;
