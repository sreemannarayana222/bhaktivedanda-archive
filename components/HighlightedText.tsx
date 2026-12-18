"use client";

import { normalizeForSearch } from "@/lib/synonyms";

interface HighlightedTextProps {
  text: string;
  terms: string[];
  className?: string;
}

/**
 * Highlights both exact matches and diacritic-stripped / synonym-expanded
 * matches inside verbatim text while preserving the original characters untouched.
 */
export function HighlightedText({
  text,
  terms,
  className,
}: HighlightedTextProps) {
  const cleanTerms = Array.from(
    new Set(
      terms
        .map((t) => normalizeForSearch(t))
        .filter((t) => t.length >= 2)
    )
  ).sort((a, b) => b.length - a.length);

  if (cleanTerms.length === 0) {
    return <span className={className}>{text}</span>;
  }

  // Build mapping from normalized index back to original string index
  const origChars = Array.from(text);
  const normPieces: string[] = [];
  const normToOrigIndex: number[] = [];

  for (let i = 0; i < origChars.length; i++) {
    const ch = origChars[i];
    const normCh = normalizeForSearch(ch);
    // Keep spaces consistent: normalizeForSearch trims single spaces to ""
    const piece = ch === " " || ch === "\n" || ch === "\t" ? " " : normCh;
    if (!piece) continue;
    for (let j = 0; j < piece.length; j++) {
      normPieces.push(piece[j]);
      normToOrigIndex.push(i);
    }
  }

  const normText = normPieces.join("");
  const ranges: Array<[number, number]> = [];

  for (const term of cleanTerms) {
    let startIdx = 0;
    while (startIdx < normText.length) {
      const found = normText.indexOf(term, startIdx);
      if (found === -1) break;

      const endNorm = found + term.length - 1;
      const origStart = normToOrigIndex[found];
      const origEnd = normToOrigIndex[endNorm] + 1;

      if (origStart !== undefined && origEnd !== undefined) {
        ranges.push([origStart, origEnd]);
      }
      startIdx = found + term.length;
    }
  }

  if (ranges.length === 0) {
    return <span className={className}>{text}</span>;
  }

  // Merge overlapping highlight ranges
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [ranges[0]];
  for (let i = 1; i < ranges.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = ranges[i];
    if (curr[0] <= prev[1]) {
      prev[1] = Math.max(prev[1], curr[1]);
    } else {
      merged.push(curr);
    }
  }

  const segments: React.ReactNode[] = [];
  let cursor = 0;
  merged.forEach(([start, end], idx) => {
    if (start > cursor) {
      segments.push(
        <span key={`t-${idx}`}>{origChars.slice(cursor, start).join("")}</span>
      );
    }
    segments.push(
      <mark
        key={`m-${idx}`}
        className="rounded bg-[#f4d7ae]/75 px-0.5 text-[#1d1813] ring-1 ring-[#d6a360]/40"
      >
        {origChars.slice(start, end).join("")}
      </mark>
    );
    cursor = end;
  });

  if (cursor < origChars.length) {
    segments.push(
      <span key="t-end">{origChars.slice(cursor).join("")}</span>
    );
  }

  return <span className={className}>{segments}</span>;
}
