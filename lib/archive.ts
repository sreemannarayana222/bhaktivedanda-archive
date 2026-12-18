import { SAMPLE_ARCHIVE_ENTRIES } from "./sample-data";
import {
  getPublicSupabaseClient,
  isSupabaseConfigured,
} from "./supabase";
import {
  expandSearchQuery,
  mergeSynonymGroups,
  normalizeForSearch,
} from "./synonyms";
import type {
  ArchiveEntry,
  ArchiveSearchResult,
  EntryType,
  SynonymGroup,
} from "./types";

export interface SearchArchiveOptions {
  query?: string;
  entryType?: EntryType | "all";
  yearFrom?: number | null;
  yearTo?: number | null;
  sort?: "relevance" | "chronological" | "newest";
}

function buildHaystack(entry: ArchiveEntry): string {
  return normalizeForSearch(
    [
      entry.verbatim_text,
      entry.verse_text ?? "",
      entry.source_title,
      entry.source_reference,
      entry.location ?? "",
      entry.date_display,
      ...entry.sanskrit_terms,
      ...entry.topics,
    ].join(" ")
  );
}

function collectMatchedTerms(
  entry: ArchiveEntry,
  expandedTerms: string[]
): string[] {
  if (expandedTerms.length === 0) return [];
  const haystack = buildHaystack(entry);
  const hits: string[] = [];

  for (const term of expandedTerms) {
    if (term && haystack.includes(term)) {
      hits.push(term);
    }
  }
  return Array.from(new Set(hits));
}

function scoreEntry(
  entry: ArchiveEntry,
  normalizedQuery: string,
  expandedTerms: string[]
): number {
  if (!normalizedQuery) return 1;
  const haystack = buildHaystack(entry);
  let score = 0;

  if (haystack.includes(normalizedQuery)) {
    score += 5;
  }
  if (
    normalizeForSearch(entry.source_title).includes(normalizedQuery) ||
    normalizeForSearch(entry.source_reference).includes(normalizedQuery)
  ) {
    score += 2;
  }

  for (const term of expandedTerms) {
    if (term && haystack.includes(term)) {
      score += 2;
    }
  }

  // Fallback token-level partial match when query has multiple words
  const tokens = normalizedQuery.split(/\s+/).filter((t) => t.length >= 3);
  if (score === 0 && tokens.length > 1) {
    let tokenHits = 0;
    for (const token of tokens) {
      if (haystack.includes(token)) tokenHits += 1;
    }
    if (tokenHits > 0) {
      score += tokenHits;
    }
  }

  return score;
}

export async function fetchSynonymGroups(): Promise<SynonymGroup[]> {
  if (!isSupabaseConfigured()) {
    return mergeSynonymGroups([]);
  }

  const supabase = getPublicSupabaseClient();
  if (!supabase) return mergeSynonymGroups([]);

  const { data, error } = await supabase
    .from("synonym_groups")
    .select("id, canonical_term, synonyms, description")
    .order("canonical_term", { ascending: true });

  if (error || !data) {
    return mergeSynonymGroups([]);
  }

  return mergeSynonymGroups(data as SynonymGroup[]);
}

export async function searchArchive(
  options: SearchArchiveOptions = {}
): Promise<ArchiveSearchResult> {
  const {
    query = "",
    entryType = "all",
    yearFrom = null,
    yearTo = null,
    sort = query.trim() ? "relevance" : "chronological",
  } = options;

  const synonymGroups = await fetchSynonymGroups();
  const expansion = expandSearchQuery(query, synonymGroups);
  const configured = isSupabaseConfigured();

  if (configured) {
    const supabase = getPublicSupabaseClient();
    if (supabase) {
      // First attempt the server-side PostgreSQL RPC with synonym expansion
      const { data: rpcData, error: rpcError } = await supabase.rpc(
        "search_archive_entries",
        {
          search_query: query.trim(),
          expanded_terms: expansion.expandedTerms,
          filter_type: entryType === "all" ? null : entryType,
          filter_year_from: yearFrom,
          filter_year_to: yearTo,
        }
      );

      if (!rpcError && Array.isArray(rpcData)) {
        const entries = sortEntries(
          rpcData as ArchiveEntry[],
          sort,
          expansion.normalizedQuery,
          expansion.expandedTerms
        );
        return {
          entries,
          expansion,
          matchedTermsById: buildMatchedMap(entries, expansion.expandedTerms),
          mode: "supabase",
        };
      }

      // Graceful fallback to direct table query + in-memory synonym filtering
      // if the RPC function hasn't been created yet
      let req = supabase
        .from("archive_entries")
        .select("*")
        .order("year", { ascending: true })
        .order("date_spoken", { ascending: true, nullsFirst: false });

      if (entryType !== "all") {
        req = req.eq("entry_type", entryType);
      }
      if (yearFrom !== null) {
        req = req.gte("year", yearFrom);
      }
      if (yearTo !== null) {
        req = req.lte("year", yearTo);
      }

      const { data: rows, error: rowsError } = await req;
      if (!rowsError && Array.isArray(rows)) {
        const filtered = filterAndScoreEntries(
          rows as ArchiveEntry[],
          expansion.normalizedQuery,
          expansion.expandedTerms,
          entryType,
          yearFrom,
          yearTo,
          sort
        );
        return {
          entries: filtered,
          expansion,
          matchedTermsById: buildMatchedMap(filtered, expansion.expandedTerms),
          mode: "supabase",
        };
      }
    }
  }

  // Preview mode fallback when Supabase env vars aren't configured yet
  const entries = filterAndScoreEntries(
    SAMPLE_ARCHIVE_ENTRIES,
    expansion.normalizedQuery,
    expansion.expandedTerms,
    entryType,
    yearFrom,
    yearTo,
    sort
  );

  return {
    entries,
    expansion,
    matchedTermsById: buildMatchedMap(entries, expansion.expandedTerms),
    mode: "preview",
  };
}

export async function getArchiveEntryById(
  id: string
): Promise<{ entry: ArchiveEntry | null; mode: "supabase" | "preview" }> {
  if (isSupabaseConfigured()) {
    const supabase = getPublicSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("archive_entries")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (!error && data) {
        return { entry: data as ArchiveEntry, mode: "supabase" };
      }
    }
  }

  const sample = SAMPLE_ARCHIVE_ENTRIES.find((item) => item.id === id) ?? null;
  return {
    entry: sample,
    mode: isSupabaseConfigured() ? "supabase" : "preview",
  };
}

function filterAndScoreEntries(
  rows: ArchiveEntry[],
  normalizedQuery: string,
  expandedTerms: string[],
  entryType: EntryType | "all",
  yearFrom: number | null,
  yearTo: number | null,
  sort: "relevance" | "chronological" | "newest"
): ArchiveEntry[] {
  const filtered = rows.filter((entry) => {
    if (entryType !== "all" && entry.entry_type !== entryType) return false;
    if (yearFrom !== null && entry.year < yearFrom) return false;
    if (yearTo !== null && entry.year > yearTo) return false;

    if (!normalizedQuery) return true;
    return scoreEntry(entry, normalizedQuery, expandedTerms) > 0;
  });

  return sortEntries(filtered, sort, normalizedQuery, expandedTerms);
}

function sortEntries(
  entries: ArchiveEntry[],
  sort: "relevance" | "chronological" | "newest",
  normalizedQuery: string,
  expandedTerms: string[]
): ArchiveEntry[] {
  const copy = [...entries];

  copy.sort((a, b) => {
    if (sort === "relevance" && normalizedQuery) {
      const diff =
        scoreEntry(b, normalizedQuery, expandedTerms) -
        scoreEntry(a, normalizedQuery, expandedTerms);
      if (diff !== 0) return diff;
    }

    if (sort === "newest") {
      if (b.year !== a.year) return b.year - a.year;
      return (b.date_spoken ?? "").localeCompare(a.date_spoken ?? "");
    }

    if (a.year !== b.year) return a.year - b.year;
    return (a.date_spoken ?? "").localeCompare(b.date_spoken ?? "");
  });

  return copy;
}

function buildMatchedMap(
  entries: ArchiveEntry[],
  expandedTerms: string[]
): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  for (const entry of entries) {
    map[entry.id] = collectMatchedTerms(entry, expandedTerms);
  }
  return map;
}
