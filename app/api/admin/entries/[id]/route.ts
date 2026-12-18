import { revalidatePath } from "next/cache";
import type { NextRequest } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase";
import type { CreateEntryInput, EntryType } from "@/lib/types";

const ALLOWED_TYPES = new Set<EntryType>([
  "quote",
  "purport",
  "lecture",
  "letter",
  "conversation",
]);

function normalizeList(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof val === "string") {
    return val
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseAdminConfigured()) {
    return Response.json(
      {
        error:
          "Supabase is not configured for writes. Add SUPABASE_SERVICE_ROLE_KEY to .env.local.",
      },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  let body: Partial<CreateEntryInput>;
  try {
    body = (await request.json()) as Partial<CreateEntryInput>;
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (body.entry_type && !ALLOWED_TYPES.has(body.entry_type)) {
    return Response.json({ error: "Invalid entry type." }, { status: 400 });
  }
  if (
    body.verbatim_text !== undefined &&
    body.verbatim_text.trim().length === 0
  ) {
    return Response.json(
      { error: "Verbatim text cannot be empty." },
      { status: 400 }
    );
  }
  if (
    body.year !== undefined &&
    (!Number.isInteger(Number(body.year)) ||
      Number(body.year) < 1896 ||
      Number(body.year) > 2100)
  ) {
    return Response.json(
      { error: "Year must be between 1896 and 2100." },
      { status: 400 }
    );
  }

  const patch: Record<string, unknown> = {};
  if (body.entry_type !== undefined) patch.entry_type = body.entry_type;
  if (body.verbatim_text !== undefined) patch.verbatim_text = body.verbatim_text;
  if (body.verse_text !== undefined)
    patch.verse_text = body.verse_text?.trim() ? body.verse_text : null;
  if (body.source_title !== undefined)
    patch.source_title = body.source_title.trim();
  if (body.source_reference !== undefined)
    patch.source_reference = body.source_reference.trim();
  if (body.date_spoken !== undefined)
    patch.date_spoken = body.date_spoken?.trim() || null;
  if (body.year !== undefined) patch.year = Number(body.year);
  if (body.date_display !== undefined)
    patch.date_display = body.date_display.trim();
  if (body.location !== undefined)
    patch.location = body.location?.trim() || null;
  if (body.sanskrit_terms !== undefined)
    patch.sanskrit_terms = normalizeList(body.sanskrit_terms);
  if (body.topics !== undefined) patch.topics = normalizeList(body.topics);
  if (body.curator_notes !== undefined)
    patch.curator_notes = body.curator_notes?.trim() || null;

  const supabase = getAdminSupabaseClient();
  if (!supabase) {
    return Response.json(
      { error: "Supabase admin client unavailable." },
      { status: 503 }
    );
  }

  const { data, error } = await supabase
    .from("archive_entries")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  revalidatePath("/");
  revalidatePath("/timeline");
  revalidatePath(`/entry/${id}`);

  return Response.json({ entry: data });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseAdminConfigured()) {
    return Response.json(
      {
        error:
          "Supabase is not configured for writes. Add SUPABASE_SERVICE_ROLE_KEY to .env.local.",
      },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const supabase = getAdminSupabaseClient();
  if (!supabase) {
    return Response.json(
      { error: "Supabase admin client unavailable." },
      { status: 503 }
    );
  }

  const { error } = await supabase
    .from("archive_entries")
    .delete()
    .eq("id", id);

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  revalidatePath("/");
  revalidatePath("/timeline");

  return Response.json({ deleted: true });
}
