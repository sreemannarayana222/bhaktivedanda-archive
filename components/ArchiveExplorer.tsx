"use client";

import {
  Clock,
  Database,
  Filter,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ArchiveSearchResult, EntryType } from "@/lib/types";
import { EntryCard } from "./EntryCard";

const SAMPLE_QUERIES = [
  { label: "brahmacharya", hint: "celibacy / sense control" },
  { label: "bhakti", hint: "devotional service" },
  { label: "maya", hint: "illusion / nescience" },
  { label: "kirtana", hint: "chanting / Hare Kṛṣṇa" },
  { label: "parampara", hint: "disciplic succession" },
];

const ENTRY_TYPE_FILTERS: Array<{ value: EntryType | "all"; label: string }> = [
  { value: "all", label: "All Records" },
  { value: "quote", label: "Quotes" },
  { value: "purport", label: "Purports" },
  { value: "lecture", label: "Lectures" },
  { value: "letter", label: "Letters" },
  { value: "conversation", label: "Conversations" },
];

interface ArchiveExplorerProps {
  initialResult: ArchiveSearchResult;
}

export function ArchiveExplorer({ initialResult }: ArchiveExplorerProps) {
  const [query, setQuery] = useState(initialResult.expansion.rawQuery ?? "");
  const [entryType, setEntryType] = useState<EntryType | "all">("all");
  const [sort, setSort] = useState<"relevance" | "chronological" | "newest">(
    "chronological"
  );
  const [result, setResult] = useState<ArchiveSearchResult>(initialResult);
  const [loading, setLoading] = useState(false);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());
        if (entryType !== "all") params.set("type", entryType);
        params.set(
          "sort",
          query.trim() && sort === "chronological" ? "relevance" : sort
        );

        const res = await fetch(`/api/archive?${params.toString()}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as ArchiveSearchResult;
          setResult(data);
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          // keep previous results on transient network error
        }
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, entryType, sort]);

  const highlightTerms = result.expansion.expandedTerms;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12">
      {/* Hero & Search Panel */}
      <section className="rounded-3xl border border-[#e4d9c5] bg-[#fffdf9] p-6 sm:p-9 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#e2c6a1] bg-[#fbf2e4] px-3 py-1 text-xs font-medium text-[#8a3d0f]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Synonym-Aware Verbatim Search</span>
            </div>
            <h1 className="mt-3 font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#1d1813]">
              Śrīla Prabhupāda Verbatim Archive
            </h1>
            <p className="mt-2 max-w-2xl text-sm sm:text-base text-[#5c5145] leading-relaxed">
              Explore exact, unedited quotes, purports, lectures, and letters.
              Search Sanskrit or English terms seamlessly—searching{" "}
              <button
                type="button"
                onClick={() => setQuery("brahmacharya")}
                className="font-mono text-xs sm:text-sm underline decoration-[#c89b54] underline-offset-4 text-[#8c3f12] hover:text-[#5c2607]"
              >
                brahmacharya
              </button>{" "}
              automatically expands to <em>celibacy</em>,{" "}
              <em>sense control</em>, and <em>brahmacāri-vrata</em>.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                result.mode === "supabase"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-amber-200 bg-amber-50 text-amber-900"
              }`}
            >
              <Database className="h-3 w-3" />
              {result.mode === "supabase"
                ? "Supabase Connected"
                : "Preview Archive (Configure Supabase)"}
            </span>
          </div>
        </div>

        {/* Search Input */}
        <div className="mt-6">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-4 h-5 w-5 text-[#9e4711]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search verbatim words, Sanskrit terms, or concepts (e.g., brahmacharya, bhakti, maya)..."
              aria-label="Search quotes and purports"
              className="w-full rounded-2xl border border-[#d6c5a9] bg-[#faf6ee]/70 py-3.5 pl-12 pr-12 text-base text-[#1d1813] placeholder:text-[#8c7c6b] focus:border-[#9e4711] focus:bg-white focus:outline-hidden focus:ring-4 focus:ring-[#9e4711]/10 transition-all"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-3.5 rounded-lg p-1.5 text-[#756656] hover:bg-[#efe5d5] hover:text-[#1d1813]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Try-a-concept chips */}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#756656] font-medium">Try searching:</span>
            {SAMPLE_QUERIES.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => setQuery(item.label)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#e4d9c5] bg-[#faf6ee] px-3 py-1 text-[#4c4034] hover:border-[#9e4711]/50 hover:bg-[#f6e8d5] transition-colors"
              >
                <span className="font-mono font-medium text-[#8c3f12]">
                  {item.label}
                </span>
                <span className="text-[#837463]">({item.hint})</span>
              </button>
            ))}
          </div>
        </div>

        {/* Active Synonym Expansion Strip */}
        {result.expansion.clusters.length > 0 && (
          <div className="mt-5 rounded-2xl border border-[#e7d3b3] bg-[#fbf3e4] p-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6a3b18]">
              <Sparkles className="h-4 w-4 text-[#9e4711] shrink-0" />
              <span className="font-semibold uppercase tracking-wider text-[11px]">
                Concept Expansion Active
              </span>
            </div>
            <div className="mt-2 space-y-2">
              {result.expansion.clusters.map((cluster) => (
                <div
                  key={cluster.canonicalTerm}
                  className="flex flex-wrap items-center gap-1.5 text-xs"
                >
                  <span className="font-semibold text-[#4c280e]">
                    {cluster.canonicalTerm}:
                  </span>
                  {cluster.expandedTerms.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => setQuery(term)}
                      className="rounded-md border border-[#e0c39a] bg-white/80 px-2 py-0.5 text-[#5c3618] hover:border-[#9e4711] hover:bg-white transition-colors"
                    >
                      {term}
                    </button>
                  ))}
                  {cluster.description && (
                    <span className="text-[#7e6045] italic ml-1">
                      — {cluster.description}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Filter & Sort Toolbar */}
      <section className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#756656] mr-1">
            <Filter className="h-3.5 w-3.5" />
            Type:
          </span>
          {ENTRY_TYPE_FILTERS.map((item) => {
            const active = entryType === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => setEntryType(item.value)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#1d1813] text-[#faf6ee]"
                    : "border border-[#e4d9c5] bg-[#fffdf9] text-[#5c5145] hover:border-[#c89b54] hover:text-[#1d1813]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-2 text-[#5c5145]">
            <span className="font-medium">Order:</span>
            <select
              value={sort}
              onChange={(e) =>
                setSort(
                  e.target.value as "relevance" | "chronological" | "newest"
                )
              }
              className="rounded-lg border border-[#d6c5a9] bg-[#fffdf9] px-2.5 py-1.5 text-xs font-medium text-[#1d1813] focus:border-[#9e4711] focus:outline-hidden"
            >
              <option value="chronological">Chronological (1944 → 1977)</option>
              <option value="newest">Newest First</option>
              <option value="relevance">Best Match</option>
            </select>
          </label>

          <Link
            href="/timeline"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d6c5a9] bg-[#fffdf9] px-3 py-1.5 font-medium text-[#8c3f12] hover:bg-[#f6e8d5] transition-colors"
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Open Timeline View</span>
          </Link>
        </div>
      </section>

      {/* Results Header */}
      <div className="mt-6 flex items-center justify-between text-xs text-[#6a5d4f]">
        <p>
          {loading
            ? "Searching archive..."
            : `Showing ${result.entries.length} verbatim ${
                result.entries.length === 1 ? "record" : "records"
              }${query.trim() ? ` for “${query.trim()}”` : ""}`}
        </p>
        {result.mode === "preview" && (
          <Link
            href="/admin"
            className="text-[#8c3f12] underline decoration-[#c89b54] underline-offset-4 hover:text-[#5c2607]"
          >
            Add entries or connect Supabase →
          </Link>
        )}
      </div>

      {/* Results List */}
      <section className="mt-4 space-y-5">
        {result.entries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#d6c5a9] bg-[#fffdf9]/70 p-10 text-center">
            <p className="font-serif text-xl text-[#3d3227]">
              No matching verbatim records found
            </p>
            <p className="mt-2 text-sm text-[#6a5d4f]">
              Try another keyword, remove a type filter, or add new quotes and
              purports in the{" "}
              <Link
                href="/admin"
                className="font-medium text-[#9e4711] underline underline-offset-4"
              >
                Admin Console
              </Link>
              .
            </p>
          </div>
        ) : (
          result.entries.map((entry) => (
            <EntryCard
              key={entry.id}
              entry={entry}
              highlightTerms={highlightTerms}
              matchedTerms={result.matchedTermsById[entry.id] ?? []}
            />
          ))
        )}
      </section>
    </div>
  );
}
