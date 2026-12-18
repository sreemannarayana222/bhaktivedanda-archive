import { Suspense } from "react";
import { TimelineView } from "@/components/TimelineView";
import { searchArchive } from "@/lib/archive";

async function TimelineDataLoader() {
  const initialResult = await searchArchive({ sort: "chronological" });
  return <TimelineView initialResult={initialResult} />;
}

function TimelineSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 space-y-6">
      <div className="h-48 rounded-3xl border border-[#e4d9c5] bg-[#fffdf9] animate-pulse" />
      <div className="h-64 rounded-2xl border border-[#e4d9c5] bg-[#fffdf9] animate-pulse" />
    </div>
  );
}

export default function TimelinePage() {
  return (
    <Suspense fallback={<TimelineSkeleton />}>
      <TimelineDataLoader />
    </Suspense>
  );
}
