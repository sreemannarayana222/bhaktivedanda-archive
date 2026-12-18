export type EntryType =
  | "quote"
  | "purport"
  | "lecture"
  | "letter"
  | "conversation";

export interface ArchiveEntry {
  id: string;
  entry_type: EntryType;
  verbatim_text: string;
  verse_text: string | null;
  source_title: string;
  source_reference: string;
  date_spoken: string | null;
  year: number;
  date_display: string;
  location: string | null;
  sanskrit_terms: string[];
  topics: string[];
  curator_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface SynonymGroup {
  id?: string;
  canonical_term: string;
  synonyms: string[];
  description?: string | null;
}

export interface MatchedSynonymCluster {
  canonicalTerm: string;
  description?: string | null;
  matchedInput: string;
  expandedTerms: string[];
}

export interface SearchExpansionResult {
  rawQuery: string;
  normalizedQuery: string;
  expandedTerms: string[];
  clusters: MatchedSynonymCluster[];
}

export interface ArchiveSearchResult {
  entries: ArchiveEntry[];
  expansion: SearchExpansionResult;
  matchedTermsById: Record<string, string[]>;
  mode: "supabase" | "preview";
}

export interface CreateEntryInput {
  entry_type: EntryType;
  verbatim_text: string;
  verse_text?: string | null;
  source_title: string;
  source_reference: string;
  date_spoken?: string | null;
  year: number;
  date_display: string;
  location?: string | null;
  sanskrit_terms?: string[];
  topics?: string[];
  curator_notes?: string | null;
}
