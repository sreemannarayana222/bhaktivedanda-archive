-- Bhaktivedanta Verbatim Archive — Supabase Schema
-- Run this in your Supabase SQL Editor to create tables, IAST normalization,
-- full-text + synonym search RPC, and Row Level Security policies.

create extension if not exists pgcrypto;
create extension if not exists unaccent;

-- 1. Normalize IAST diacritics and common Sanskrit-English spellings
--    e.g. Kṛṣṇa -> krsna, brahmacarya -> brahmacarya, Śrīla -> srila
create or replace function public.normalize_iast(input text)
returns text
language sql
immutable
strict
as $$
  select lower(
    translate(
      unaccent(input),
      'āīūṛṝḷḹṅñṭḍṇśṣṁḥĀĪŪṚṜḶḸṄÑṬḌṆŚṢṀḤ',
      'aiurrllnntdnssmhAIURRLLNNTDNSSMH'
    )
  );
$$;

-- 2. Main verbatim archive table
create table if not exists public.archive_entries (
  id uuid primary key default gen_random_uuid(),
  entry_type text not null default 'quote'
    check (entry_type in ('quote', 'purport', 'lecture', 'letter', 'conversation')),
  verbatim_text text not null,
  verse_text text,
  source_title text not null,
  source_reference text not null,
  date_spoken date,
  year integer not null check (year >= 1896 and year <= 2100),
  date_display text not null,
  location text,
  sanskrit_terms text[] not null default '{}',
  topics text[] not null default '{}',
  curator_notes text,
  search_text text generated always as (
    public.normalize_iast(
      coalesce(verbatim_text, '') || ' ' ||
      coalesce(verse_text, '') || ' ' ||
      coalesce(source_title, '') || ' ' ||
      coalesce(source_reference, '') || ' ' ||
      coalesce(location, '') || ' ' ||
      coalesce(date_display, '') || ' ' ||
      coalesce(array_to_string(sanskrit_terms, ' '), '') || ' ' ||
      coalesce(array_to_string(topics, ' '), '')
    )
  ) stored,
  search_vector tsvector generated always as (
    to_tsvector(
      'english',
      public.normalize_iast(
        coalesce(verbatim_text, '') || ' ' ||
        coalesce(verse_text, '') || ' ' ||
        coalesce(source_title, '') || ' ' ||
        coalesce(source_reference, '') || ' ' ||
        coalesce(location, '') || ' ' ||
        coalesce(array_to_string(sanskrit_terms, ' '), '') || ' ' ||
        coalesce(array_to_string(topics, ' '), '')
      )
    )
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_archive_entries_year_date
  on public.archive_entries (year asc, date_spoken asc nulls last, created_at asc);

create index if not exists idx_archive_entries_type
  on public.archive_entries (entry_type);

create index if not exists idx_archive_entries_search_vector
  on public.archive_entries using gin (search_vector);

-- 3. Synonym groups table for domain-aware Vedic / Vaishnava concept matching
create table if not exists public.synonym_groups (
  id uuid primary key default gen_random_uuid(),
  canonical_term text not null unique,
  synonyms text[] not null default '{}',
  description text,
  created_at timestamptz not null default now()
);

-- 4. Updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_archive_entries_updated_at on public.archive_entries;
create trigger trg_archive_entries_updated_at
  before update on public.archive_entries
  for each row
  execute function public.set_updated_at();

-- 5. Synonym-aware search RPC
--    Accepts expanded_terms (phrases normalized by the app or caller) and filters.
create or replace function public.search_archive_entries(
  search_query text default '',
  expanded_terms text[] default '{}',
  filter_type text default null,
  filter_year_from integer default null,
  filter_year_to integer default null
)
returns table (
  id uuid,
  entry_type text,
  verbatim_text text,
  verse_text text,
  source_title text,
  source_reference text,
  date_spoken date,
  year integer,
  date_display text,
  location text,
  sanskrit_terms text[],
  topics text[],
  curator_notes text,
  created_at timestamptz,
  updated_at timestamptz,
  relevance real
)
language sql
stable
as $$
  with terms as (
    select distinct public.normalize_iast(trim(t)) as term
    from unnest(
      case
        when array_length(expanded_terms, 1) > 0 then expanded_terms
        when coalesce(trim(search_query), '') <> '' then array[trim(search_query)]
        else array[]::text[]
      end
    ) as t
    where trim(t) <> ''
  ),
  query_norm as (
    select public.normalize_iast(coalesce(trim(search_query), '')) as q
  )
  select
    e.id,
    e.entry_type,
    e.verbatim_text,
    e.verse_text,
    e.source_title,
    e.source_reference,
    e.date_spoken,
    e.year,
    e.date_display,
    e.location,
    e.sanskrit_terms,
    e.topics,
    e.curator_notes,
    e.created_at,
    e.updated_at,
    (
      case
        when (select q from query_norm) = '' then 1.0
        else (
          case when e.search_text like '%' || (select q from query_norm) || '%' then 4.0 else 0.0 end +
          coalesce((
            select sum(
              case
                when e.search_text like '%' || t.term || '%' then 2.0
                when e.search_vector @@ phraseto_tsquery('english', t.term) then 1.5
                else 0.0
              end
            )
            from terms t
          ), 0.0)
        )
      end
    )::real as relevance
  from public.archive_entries e
  where
    (filter_type is null or filter_type = 'all' or e.entry_type = filter_type)
    and (filter_year_from is null or e.year >= filter_year_from)
    and (filter_year_to is null or e.year <= filter_year_to)
    and (
      (select q from query_norm) = ''
      or exists (
        select 1
        from terms t
        where e.search_text like '%' || t.term || '%'
           or e.search_vector @@ phraseto_tsquery('english', t.term)
      )
    )
  order by
    relevance desc,
    e.year asc,
    e.date_spoken asc nulls last,
    e.created_at desc;
$$;

-- 6. Row Level Security: public read-only, writes via server-side service role only
alter table public.archive_entries enable row level security;
alter table public.synonym_groups enable row level security;

drop policy if exists "Public can read archive entries" on public.archive_entries;
create policy "Public can read archive entries"
  on public.archive_entries
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read synonym groups" on public.synonym_groups;
create policy "Public can read synonym groups"
  on public.synonym_groups
  for select
  to anon, authenticated
  using (true);
