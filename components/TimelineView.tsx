"use client";

import { Calendar, Clock, MapPin, Search, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ArchiveEntry, ArchiveSearchResult, EntryType } from "@/lib/types";
import { ENTRY_TYPE_STYLES } from "./EntryCard";
import { HighlightedText } from "./HighlightedText";

function getHistoricalEraLabel(year: number): string {
  if (year <= 1964) return "India Foundations & Early Writings";
  if (year <= 1967) return "Arrival in America & 26 Second Avenue";
  if (year <= 1971) return "Global Expansion & Establishing Temples";
  return "Literary Pinnacle & World Tours";
}

interface TimelineViewProps {
  initialResult: ArchiveSearchResult;
}

export function TimelineView({ initialResult }: TimelineViewProps) {
  const [query, setQuery] = useState("");
  const [entryType, setEntryType] = useState<EntryType | "all">("all");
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
        params.set("sort", "chronological");

        const res = await fetch(`/api/archive?${params.toString()}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as ArchiveSearchResult;
          setResult(data);
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          // ignore abort
        }
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, entryType]);

  const groupedByYear = useMemo(() => {
    const groups = new Map<number, ArchiveEntry[]>();
    const sorted = [...result.entries].sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year;
      return (a.date_spoken ?? "").localeCompare(b.date_spoken ?? "");
    });

    for (const entry of sorted) {
      const existing = groups.get(entry.year) ?? [];
      existing.push(entry);
      groups.set(entry.year, existing);
    }

    return Array.from(groups.entries());
  }, [result.entries]);

  const years = groupedByYear.map(([year]) => year);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12">
      {/* Timeline Header */}
      <section className="rounded-3xl border border-[#e4d9c5] bg-[#fffdf9] p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#e2c6a1] bg-[#fbf2e4] px-3 py-1 text-xs font-medium text-[#8a3d0f]">
              <Clock className="h-3.5 w-3.5" />
              <span>Chronological Archive</span>
            </div>
            <h1 className="mt-3 font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#1d1813]">
              Chronological Timeline (1944–1977)
            </h1>
            <p className="mt-2 max-w-2xl text-sm sm:text-base text-[#5c5145]">
              Trace Śrīla Prabhupāda’s verbatim quotes, purports, lectures, and
              correspondence in historical sequence across decades and continents.
            </p>
          </div>
          <div className="text-xs font-mono text-[#756656] bg-[#faf6ee] border border-[#e4d9c5] rounded-xl px-4 py-2.5">
            {result.entries.length} records · {years.length}{" "}
            {years.length === 1 ? "year" : "years"}
          </div>
        </div>

        {/* Timeline Filter & Synonym Search */}
        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 flex items-center">
            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#9e4711]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter timeline by keyword or synonym (e.g., brahmacharya, guru)..."
              className="w-full rounded-xl border border-[#d6c5a9] bg-[#faf6ee]/70 py-2.5 pl-10 pr-10 text-sm text-[#1d1813] placeholder:text-[#8c7c6b] focus:border-[#9e4711] focus:bg-white focus:outline-hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear filter"
                className="absolute right-2.5 rounded p-1 text-[#756656] hover:bg-[#efe5d5]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <select
            value={entryType}
            onChange={(e) =>
              setEntryType(e.target.value as EntryType | "all")
            }
            aria-label="Filter timeline by entry type"
            className="rounded-xl border border-[#d6c5a9] bg-[#faf6ee]/70 px-3.5 py-2.5 text-sm font-medium text-[#1d1813] focus:border-[#9e4711] focus:outline-hidden"
          >
            <option value="all">All Types</option>
            <option value="quote">Quotes</option>
            <option value="purport">Purports</option>
            <option value="lecture">Lectures</option>
            <option value="letter">Letters</option>
            <option value="conversation">Conversations</option>
          </select>
        </div>

        {result.expansion.clusters.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-[#7c4b23]">
            <Sparkles className="h-3.5 w-3.5 text-[#9e4711]" />
            <span>Synonym expansion:</span>
            {result.expansion.clusters.map((c) => (
              <span
                key={c.canonicalTerm}
                className="rounded-md bg-[#f5e7d1] px-2 py-0.5 font-medium"
              >
                {c.canonicalTerm} ({c.expandedTerms.slice(0, 4).join(", ")})
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Main Grid: Sticky Year Index + Vertical Spine */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-[180px_1fr] gap-8 items-start">
        {/* Year Scrubber Rail */}
        <aside className="lg:sticky lg:top-24 rounded-2xl border border-[#e4d9c5] bg-[#fffdf9] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#837463] mb-3">
            Jump to Year
          </p>
          {years.length === 0 ? (
            <p className="text-xs text-[#837463]">No years match</p>
          ) : (
            <div className="flex lg:flex-col flex-wrap gap-1.5">
              {groupedByYear.map(([year, items]) => (
                <a
                  key={year}
                  href={`#year-${year}`}
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-mono text-[#4c4034] hover:bg-[#f4e5d1] hover:text-[#83390b] transition-colors"
                >
                  <span className="font-semibold">{year}</span>
                  <span className="text-[10px] text-[#8c7c6b]">
                    {items.length}
                  </span>
                </a>
              ))}
            </div>
          )}
        </aside>

        {/* Chronological Spine */}
        <section className="relative">
          {loading && (
            <p className="mb-4 text-xs font-mono text-[#8c3f12]">
              Updating timeline...
            </p>
          )}

          {groupedByYear.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#d6c5a9] bg-[#fffdf9]/70 p-10 text-center">
              <p className="font-serif text-xl text-[#3d3227]">
                No timeline entries match this filter
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setEntryType("all");
                }}
                className="mt-3 rounded-lg bg-[#9e4711] px-4 py-2 text-xs font-medium text-white hover:bg-[#7d360b]"
              >
                Reset Timeline Filters
              </button>
            </div>
          ) : (
            <div className="relative pl-6 sm:pl-9 border-l-2 border-[#dfc9a6] space-y-12">
              {groupedByYear.map(([year, entries]) => (
                <div
                  key={year}
                  id={`year-${year}`}
                  className="scroll-mt-24 relative"
                >
                  {/* Spine Node */}
                  <span
                    aria-hidden="true"
                    className="absolute -left-[33px] sm:-left-[45px] top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#9e4711] bg-[#faf6ee]"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#9e4711]" />
                  </span>

                  {/* Year Banner */}
                  <div className="mb-5 flex flex-wrap items-baseline gap-3">
                    <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1d1813]">
                      {year}
                    </h2>
                    <span className="text-xs font-medium uppercase tracking-wider text-[#9e4711]">
                      {getHistoricalEraLabel(year)}
                    </span>
                  </div>

                  {/* Entries for this year */}
                  <div className="space-y-4">
                    {entries.map((entry) => {
                      const meta =
                        ENTRY_TYPE_STYLES[entry.entry_type] ??
                        ENTRY_TYPE_STYLES.quote;

                      return (
                        <article
                          key={entry.id}
                          className="rounded-2xl border border-[#e4d9c5] bg-[#fffdf9] p-5 shadow-xs hover:border-[#cfa978] transition-all"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#f1e9da]">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                              >
                                {meta.label}
                              </span>
                              <span className="inline-flex items-center gap-1 text-xs font-mono text-[#6a5d4f]">
                                <Calendar className="h-3 w-3 text-[#9e4711]" />
                                {entry.date_display}
                              </span>
                              {entry.location && (
                                <span className="inline-flex items-center gap-1 text-xs text-[#756656]">
                                  <MapPin className="h-3 w-3 text-[#a28d75]" />
                                  {entry.location}
                                </span>
                              )}
                            </div>

                            <Link
                              href={`/entry/${entry.id}`}
                              className="text-xs font-medium text-[#9e4711] hover:underline underline-offset-4"
                            >
                              Full Record →
                            </Link>
                          </div>

                          {entry.verse_text && (
                            <p className="mt-3 rounded-lg bg-[#f8f2e6] px-3 py-2 font-serif italic text-xs sm:text-sm text-[#564839] whitespace-pre-wrap">
                              <HighlightedText
                                text={entry.verse_text}
                                terms={result.expansion.expandedTerms}
                              />
                            </p>
                          )}

                          <blockquote className="mt-3 font-serif text-[16.5px] sm:text-[17.5px] leading-[1.75] text-[#1d1813] whitespace-pre-wrap">
                            “
                            <HighlightedText
                              text={entry.verbatim_text}
                              terms={result.expansion.expandedTerms}
                            />
                            ”
                          </blockquote>

                          <div className="mt-3 pt-2.5 border-t border-[#f4ecde] flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#3d3227]">
                              {entry.source_title}{" "}
                              <span className="font-mono font-normal text-[#756656]">
                                · {entry.source_reference}
                              </span>
                            </span>
                            {entry.topics.length > 0 && (
                              <span className="text-[#837463]">
                                {entry.topics.join(" · ")}
                              </span>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
