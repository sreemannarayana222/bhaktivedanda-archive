"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import type { ArchiveEntry } from "@/lib/types";

export function CopyCitationButton({ entry }: { entry: ArchiveEntry }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const citation = `"${entry.verbatim_text}"\n— His Divine Grace A.C. Bhaktivedanta Swami Prabhupāda, ${entry.source_title} (${entry.source_reference}, ${entry.date_display}${entry.location ? `, ${entry.location}` : ""})`;
    try {
      await navigator.clipboard.writeText(citation);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 rounded-xl border border-[#d6c5a9] bg-[#faf6ee] px-3.5 py-2 text-xs font-semibold text-[#4c4034] hover:border-[#9e4711] hover:text-[#9e4711] transition-colors"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-700" />
          <span className="text-emerald-800">Verbatim &amp; Citation Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          <span>Copy Verbatim + Citation</span>
        </>
      )}
    </button>
  );
}
