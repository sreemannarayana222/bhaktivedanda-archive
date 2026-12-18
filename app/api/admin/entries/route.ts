import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/auth";
import { SAMPLE_ARCHIVE_ENTRIES } from "@/lib/sample-data";
import { getAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase";
import type { CreateEntryInput, EntryType } from "@/lib/types";

const ALLOWED_TYPES = new Set<EntryType>([
  "quote",
  "purport",
  "lecture",
  "letter",
  "conversation",
]);

function normalizeStringArray(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val
      .map((item) => String(item).trim())
      .filter((item) => item.length > 0);
  }
  if (typeof val === "string") {
    return val
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
  }
  return [];
}

function validateEntryPayload(body: Partial<CreateEntryInput>): {
  data?: CreateEntryInput;
  error?: string;
} {
  const entryType = body.entry_type ?? "quote";
  if (!ALLOWED_TYPES.has(entryType)) {
    return { error: "Invalid entry type." };
  }

  // Preserve exact verbatim whitespace & line breaks inside verbatim_text
  // (only verify non-empty after trim check)
  const verbatimText = body.verbatim_text ?? "";
  if (verbatimText.trim().length === 0) {
    return { error: "Verbatim quote or purport text is required." };
  }

  const sourceTitle = (body.source_title ?? "").trim();
  if (!sourceTitle) {
    return { error: "Source title is required." };
  }

  const sourceReference = (body.source_reference ?? "").trim();
  if (!sourceReference) {
    return { error: "Source reference is required." };
  }

  const dateSpoken = body.date_spoken?.trim() || null;
  if (dateSpoken && !/^\d{4}-\d{2}-\d{2}$/.test(dateSpoken)) {
    return { error: "Date spoken must use YYYY-MM-DD format." };
  }

  const yearNum = Number(body.year);
  if (!Number.isInteger(yearNum) || yearNum < 1896 || yearNum > 2100) {
    return { error: "Year must be a valid integer between 1896 and 2100." };
  }

  const dateDisplay = (body.date_display ?? "").trim() || String(yearNum);

  return {
    data: {
      entry_type: entryType,
      verbatim_text: verbatimText,
      verse_text: body.verse_text?.trim() ? body.verse_text : null,
      source_title: sourceTitle,
      source_reference: sourceReference,
      date_spoken: dateSpoken,
      year: yearNum,
      date_display: dateDisplay,
      location: body.location?.trim() || null,
      sanskrit_terms: normalizeStringArray(body.sanskrit_terms),
      topics: normalizeStringArray(body.topics),
      curator_notes: body.curator_notes?.trim() || null,
    },
  };
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseAdminConfigured()) {
    return Response.json({
      entries: SAMPLE_ARCHIVE_ENTRIES,
      mode: "preview",
    });
  }

  const supabase = getAdminSupabaseClient();
  if (!supabase) {
    return Response.json(
      { error: "Supabase admin client unavailable." },
      { status: 503 }
    );
  }

  const { data, error } = await supabase
    .from("archive_entries")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json({ entries: data ?? [], mode: "supabase" });
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseAdminConfigured()) {
    return Response.json(
      {
        error:
          "Supabase is not configured for writes. Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to .env.local and run supabase/schema.sql.",
      },
      { status: 503 }
    );
  }

  let body: Partial<CreateEntryInput>;
  try {
    body = (await request.json()) as Partial<CreateEntryInput>;
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const validated = validateEntryPayload(body);
  if (validated.error || !validated.data) {
    return Response.json(
      { error: validated.error ?? "Invalid payload." },
      { status: 400 }
    );
  }

  const supabase = getAdminSupabaseClient();
  if (!supabase) {
    return Response.json(
      { error: "Supabase admin client unavailable." },
      { status: 503 }
    );
  }

  const { data, error } = await supabase
    .from("archive_entries")
    .insert(validated.data)
    .select("*")
    .single();

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  revalidatePath("/");
  revalidatePath("/timeline");

  return Response.json({ entry: data }, { status: 201 });
}
