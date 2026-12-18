"use client";

import {
  ArrowUpRight,
  Calendar,
  Check,
  Copy,
  MapPin,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { ArchiveEntry, EntryType } from "@/lib/types";
import { HighlightedText } from "./HighlightedText";

export const ENTRY_TYPE_STYLES: Record<
  EntryType,
  { label: string; badgeClass: string }
> = {
  quote: {
    label: "Quote",
    badgeClass: "bg-[#f4e5d1] text-[#83390b] border-[#e2c6a1]",
  },
  purport: {
    label: "Purport",
    badgeClass: "bg-[#eae4f3] text-[#4c2e7a] border-[#d3c7e6]",
  },
  lecture: {
    label: "Lecture",
    badgeClass: "bg-[#e3eee6] text-[#1f5734] border-[#c2dcc9]",
  },
  letter: {
    label: "Letter",
    badgeClass: "bg-[#e4ecf4] text-[#1f4970] border-[#c3d5e8]",
  },
  conversation: {
    label: "Conversation",
    badgeClass: "bg-[#f5e7e1] text-[#7c3021] border-[#e4c6ba]",
  },
};

interface EntryCardProps {
  entry: ArchiveEntry;
  highlightTerms?: string[];
  matchedTerms?: string[];
  compact?: boolean;
}

export function EntryCard({
  entry,
  highlightTerms = [],
  matchedTerms = [],
  compact = false,
}: EntryCardProps) {
  const [copied, setCopied] = useState(false);
  const meta = ENTRY_TYPE_STYLES[entry.entry_type] ?? ENTRY_TYPE_STYLES.quote;

  async function handleCopy() {
    const citation = `"${entry.verbatim_text}"\n— His Divine Grace A.C. Bhaktivedanta Swami Prabhupāda, ${entry.source_title} (${entry.source_reference}, ${entry.date_display}${entry.location ? `, ${entry.location}` : ""})`;
    try {
      await navigator.clipboard.writeText(citation);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <article className="group rounded-2xl border border-[#e4d9c5] bg-[#fffdf9] p-5 sm:p-6 shadow-xs hover:border-[#cfa978] hover:shadow-md transition-all">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#efe7d8]">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${meta.badgeClass}`}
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

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-md border border-[#e4d9c5] bg-[#faf6ee] px-2.5 py-1 text-xs font-medium text-[#5c5145] hover:border-[#cfa978] hover:text-[#1d1813] transition-colors"
            title="Copy verbatim text with citation"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-700" />
                <span className="text-emerald-800">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>Copy Verbatim</span>
              </>
            )}
          </button>

          <Link
            href={`/entry/${entry.id}`}
            className="inline-flex items-center gap-1 rounded-md border border-[#e4d9c5] bg-[#faf6ee] px-2.5 py-1 text-xs font-medium text-[#9e4711] hover:bg-[#9e4711] hover:text-white hover:border-[#9e4711] transition-colors"
          >
            <span>Read</span>
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {entry.verse_text && (
        <div className="mt-4 rounded-xl border border-[#ece1cf] bg-[#f8f2e6]/70 px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8a6d48] mb-1">
            Verse / Root Text
          </p>
          <p className="font-serif italic text-sm sm:text-[15px] leading-relaxed text-[#4f4235] whitespace-pre-wrap">
            <HighlightedText text={entry.verse_text} terms={highlightTerms} />
          </p>
        </div>
      )}

      <blockquote className="mt-4">
        <p
          className={`font-serif text-[#1d1813] whitespace-pre-wrap leading-[1.78] ${
            compact ? "text-[16px]" : "text-[17px] sm:text-[18.5px]"
          }`}
        >
          “
          <HighlightedText text={entry.verbatim_text} terms={highlightTerms} />
          ”
        </p>
      </blockquote>

      <div className="mt-4 pt-3 border-t border-[#f2eadc] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-[#2d251d]">
            <HighlightedText text={entry.source_title} terms={highlightTerms} />
          </p>
          <p className="text-xs font-mono text-[#756656] mt-0.5">
            <HighlightedText
              text={entry.source_reference}
              terms={highlightTerms}
            />
          </p>
        </div>

        {(entry.sanskrit_terms.length > 0 || entry.topics.length > 0) && (
          <div className="flex flex-wrap gap-1.5 sm:justify-end">
            {entry.sanskrit_terms.slice(0, 3).map((term) => (
              <span
                key={term}
                className="rounded-md bg-[#f5ede0] px-2 py-0.5 text-[11px] font-medium italic text-[#7c4319]"
              >
                {term}
              </span>
            ))}
            {entry.topics.slice(0, 3).map((topic) => (
              <span
                key={topic}
                className="rounded-md border border-[#e9decb] bg-white px-2 py-0.5 text-[11px] text-[#66594c]"
              >
                {topic}
              </span>
            ))}
          </div>
        )}
      </div>

      {matchedTerms.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 rounded-lg bg-[#fbf4e7] px-3 py-1.5 text-[11px] text-[#7c4b23]">
          <Sparkles className="h-3 w-3 shrink-0 text-[#9e4711]" />
          <span className="font-medium">Matched terms:</span>
          {matchedTerms.slice(0, 6).map((term) => (
            <span
              key={term}
              className="rounded bg-[#f1dec2] px-1.5 py-0.5 font-mono text-[10.5px] text-[#5c300f]"
            >
              {term}
            </span>
          ))}
        </div>
      )}
    </article>
  );
}
