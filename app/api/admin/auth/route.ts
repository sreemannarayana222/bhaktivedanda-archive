import { cookies } from "next/headers";
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  isAdminAuthenticated,
  isAdminPasswordConfigured,
  verifyAdminPassword,
} from "@/lib/auth";
import {
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from "@/lib/supabase";

export async function GET() {
  const configured = isAdminPasswordConfigured();
  const authenticated = await isAdminAuthenticated();

  return Response.json({
    configured,
    authenticated,
    supabaseConfigured: isSupabaseConfigured(),
    supabaseAdminConfigured: isSupabaseAdminConfigured(),
  });
}

export async function POST(request: Request) {
  if (!isAdminPasswordConfigured()) {
    return Response.json(
      {
        error:
          "ADMIN_PASSWORD is not configured in environment variables (.env.local).",
      },
      { status: 503 }
    );
  }

  let body: { password?: string };
  try {
    body = (await request.json()) as { password?: string };
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const password = body.password ?? "";
  if (!verifyAdminPassword(password)) {
    return Response.json(
      { error: "Incorrect archive curator password." },
      { status: 401 }
    );
  }

  const token = createSessionToken();
  if (!token) {
    return Response.json(
      { error: "Failed to initialize session token." },
      { status: 500 }
    );
  }

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return Response.json({ authenticated: true });
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);
  return Response.json({ authenticated: false });
}
