import { Suspense } from "react";
import { ArchiveExplorer } from "@/components/ArchiveExplorer";
import { searchArchive } from "@/lib/archive";

async function ArchiveDataLoader() {
  const initialResult = await searchArchive({ sort: "chronological" });
  return <ArchiveExplorer initialResult={initialResult} />;
}

function ArchiveSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 space-y-6">
      <div className="h-56 rounded-3xl border border-[#e4d9c5] bg-[#fffdf9] animate-pulse" />
      <div className="h-44 rounded-2xl border border-[#e4d9c5] bg-[#fffdf9] animate-pulse" />
      <div className="h-44 rounded-2xl border border-[#e4d9c5] bg-[#fffdf9] animate-pulse" />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<ArchiveSkeleton />}>
      <ArchiveDataLoader />
    </Suspense>
  );
}
