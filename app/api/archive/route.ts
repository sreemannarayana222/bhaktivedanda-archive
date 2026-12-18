import type { NextRequest } from "next/server";
import { searchArchive } from "@/lib/archive";
import type { EntryType } from "@/lib/types";

const VALID_TYPES = new Set<string>([
  "all",
  "quote",
  "purport",
  "lecture",
  "letter",
  "conversation",
]);

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const query = params.get("q") ?? "";
  const rawType = params.get("type") ?? "all";
  const entryType = (VALID_TYPES.has(rawType) ? rawType : "all") as
    | EntryType
    | "all";

  const yearFromParam = params.get("yearFrom");
  const yearToParam = params.get("yearTo");
  const yearFrom =
    yearFromParam && /^\d{4}$/.test(yearFromParam)
      ? Number(yearFromParam)
      : null;
  const yearTo =
    yearToParam && /^\d{4}$/.test(yearToParam) ? Number(yearToParam) : null;

  const sortParam = params.get("sort");
  const sort =
    sortParam === "chronological" ||
    sortParam === "newest" ||
    sortParam === "relevance"
      ? sortParam
      : query.trim()
      ? "relevance"
      : "chronological";

  const result = await searchArchive({
    query,
    entryType,
    yearFrom,
    yearTo,
    sort,
  });

  return Response.json(result);
}
