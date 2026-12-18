# Bhaktivedanta Verbatim Archive

A Next.js 16 + Supabase web application for preserving and exploring verbatim quotes, purports, lectures, letters, and conversations of His Divine Grace A.C. Bhaktivedanta Swami Prabhupāda.

## Features

- **Synonym-Aware Verbatim Search (`/`)**: Normalizes IAST diacritics (`Kṛṣṇa` ↔ `krsna`, `brahmacarya` ↔ `brahmacharya`) and expands Sanskrit/English concept clusters (e.g., searching `brahmacharya` matches `celibacy`, `sense control`, `self-control`, and `brahmacāri-vrata`), highlighting matched terms without altering the verbatim text.
- **Chronological Timeline View (`/timeline`)**: Browse archival entries year by year (1944–1977) with a sticky year navigator, era groupings, and synonym-aware timeline filtering.
- **Password-Protected Curator Workbench (`/admin`)**: Authenticated via HTTP-only HMAC-signed session cookies against `ADMIN_PASSWORD`. Includes an IAST diacritic insertion toolbar, live archival preview, edit/delete ledger, and a Supabase synonym lexicon manager.

## Supabase & Environment Setup

1. Copy `.env.local.example` to `.env.local` and fill in your values:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-side only, used for `/admin` writes)
   - `ADMIN_PASSWORD` (passphrase to unlock `/admin`)

2. In your Supabase SQL Editor, run:
   - `supabase/schema.sql` (creates `archive_entries`, `synonym_groups`, `normalize_iast()`, `search_archive_entries` RPC, and public read-only RLS policies)
   - `supabase/seed.sql` (seeds starter verbatim entries and 18 Sanskrit/English synonym clusters)

3. Run locally:
   ```bash
   npm run dev
   ```
   When Supabase keys are not yet set, the public archive and timeline run in **Preview Mode** using starter seed records so you can test search and layout immediately.
