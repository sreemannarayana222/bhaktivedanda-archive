import { ArrowLeft, Calendar, Clock, MapPin } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CopyCitationButton } from "@/components/CopyCitationButton";
import { ENTRY_TYPE_STYLES } from "@/components/EntryCard";
import { getArchiveEntryById } from "@/lib/archive";

async function EntryReaderContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { entry } = await getArchiveEntryById(id);

  if (!entry) {
    notFound();
  }

  const meta = ENTRY_TYPE_STYLES[entry.entry_type] ?? ENTRY_TYPE_STYLES.quote;

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs font-medium">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e4d9c5] bg-[#fffdf9] px-3 py-1.5 text-[#4c4034] hover:border-[#9e4711] hover:text-[#9e4711]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Archive</span>
          </Link>
          <Link
            href={`/timeline#year-${entry.year}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e4d9c5] bg-[#fffdf9] px-3 py-1.5 text-[#4c4034] hover:border-[#9e4711] hover:text-[#9e4711]"
          >
            <Clock className="h-3.5 w-3.5" />
            <span>View in {entry.year} Timeline</span>
          </Link>
        </div>

        <CopyCitationButton entry={entry} />
      </div>

      <article className="rounded-3xl border border-[#e4d9c5] bg-[#fffdf9] p-6 sm:p-10 shadow-sm">
        <div className="flex flex-wrap items-center gap-2.5 pb-4 border-b border-[#efe7d8]">
          <span
            className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
          >
            {meta.label}
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#6a5d4f]">
            <Calendar className="h-3.5 w-3.5 text-[#9e4711]" />
            {entry.date_display}
          </span>
          {entry.location && (
            <span className="inline-flex items-center gap-1 text-xs text-[#756656]">
              <MapPin className="h-3.5 w-3.5 text-[#a28d75]" />
              {entry.location}
            </span>
          )}
        </div>

        <header className="mt-5">
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1d1813]">
            {entry.source_title}
          </h1>
          <p className="mt-1 font-mono text-xs sm:text-sm text-[#756656]">
            {entry.source_reference}
          </p>
        </header>

        {entry.verse_text && (
          <div className="mt-6 rounded-2xl border border-[#ece1cf] bg-[#f8f2e6]/80 p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8a6d48] mb-1.5">
              Verse / Root Text
            </p>
            <p className="font-serif italic text-base sm:text-lg leading-relaxed text-[#473a2d] whitespace-pre-wrap">
              {entry.verse_text}
            </p>
          </div>
        )}

        <blockquote className="mt-7">
          <p className="font-serif text-lg sm:text-[21px] leading-[1.85] text-[#1d1813] whitespace-pre-wrap">
            “{entry.verbatim_text}”
          </p>
          <footer className="mt-4 text-sm font-medium text-[#6a5d4f]">
            — His Divine Grace A.C. Bhaktivedanta Swami Prabhupāda
          </footer>
        </blockquote>

        {(entry.sanskrit_terms.length > 0 ||
          entry.topics.length > 0 ||
          entry.curator_notes) && (
          <div className="mt-8 pt-6 border-t border-[#efe7d8] space-y-4">
            {(entry.sanskrit_terms.length > 0 || entry.topics.length > 0) && (
              <div className="flex flex-wrap gap-2">
                {entry.sanskrit_terms.map((term) => (
                  <span
                    key={term}
                    className="rounded-lg bg-[#f5ede0] px-2.5 py-1 text-xs font-medium italic text-[#7c4319]"
                  >
                    {term}
                  </span>
                ))}
                {entry.topics.map((topic) => (
                  <span
                    key={topic}
                    className="rounded-lg border border-[#e4d9c5] bg-white px-2.5 py-1 text-xs text-[#5c5145]"
                  >
                    {topic}
                  </span>
                ))}
              </div>
            )}

            {entry.curator_notes && (
              <div className="rounded-xl bg-[#faf6ee] border border-[#ece1cf] p-4 text-xs text-[#5c5145]">
                <span className="font-semibold uppercase tracking-wider text-[10px] text-[#837463] block mb-1">
                  Archival Provenance Note
                </span>
                {entry.curator_notes}
              </div>
            )}
          </div>
        )}
      </article>
    </div>
  );
}

export default function EntryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12">
          <div className="h-80 rounded-3xl border border-[#e4d9c5] bg-[#fffdf9] animate-pulse" />
        </div>
      }
    >
      <EntryReaderContent params={params} />
    </Suspense>
  );
}
