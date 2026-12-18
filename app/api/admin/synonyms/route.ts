import { revalidatePath } from "next/cache";
import { fetchSynonymGroups } from "@/lib/archive";
import { isAdminAuthenticated } from "@/lib/auth";
import { getAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const groups = await fetchSynonymGroups();
  return Response.json({ groups });
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseAdminConfigured()) {
    return Response.json(
      {
        error:
          "Supabase service role is not configured. Add SUPABASE_SERVICE_ROLE_KEY to .env.local to save custom synonym groups.",
      },
      { status: 503 }
    );
  }

  let body: {
    canonical_term?: string;
    synonyms?: string[] | string;
    description?: string;
  };
  try {
    body = (await request.json()) as {
      canonical_term?: string;
      synonyms?: string[] | string;
      description?: string;
    };
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const canonical = (body.canonical_term ?? "").trim().toLowerCase();
  if (!canonical) {
    return Response.json(
      { error: "Canonical term is required." },
      { status: 400 }
    );
  }

  const rawList = Array.isArray(body.synonyms)
    ? body.synonyms
    : String(body.synonyms ?? "").split(",");
  const synonyms = Array.from(
    new Set(
      [canonical, ...rawList.map((s) => s.trim().toLowerCase())].filter(Boolean)
    )
  );

  if (synonyms.length < 2) {
    return Response.json(
      { error: "Provide at least one synonym alongside the canonical term." },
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
    .from("synonym_groups")
    .upsert(
      {
        canonical_term: canonical,
        synonyms,
        description: body.description?.trim() || null,
      },
      { onConflict: "canonical_term" }
    )
    .select("*")
    .single();

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  revalidatePath("/");
  revalidatePath("/timeline");

  return Response.json({ group: data }, { status: 201 });
}
