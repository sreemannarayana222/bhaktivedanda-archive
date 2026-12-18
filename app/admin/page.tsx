import { Suspense } from "react";
import { AdminWorkbench } from "@/components/AdminWorkbench";
import {
  isAdminAuthenticated,
  isAdminPasswordConfigured,
} from "@/lib/auth";
import {
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from "@/lib/supabase";

async function AdminAuthLoader() {
  const configured = isAdminPasswordConfigured();
  const authenticated = await isAdminAuthenticated();
  const supabaseConfigured = isSupabaseConfigured();
  const supabaseAdminConfigured = isSupabaseAdminConfigured();

  return (
    <AdminWorkbench
      initialConfigured={configured}
      initialAuthenticated={authenticated}
      initialSupabaseConfigured={supabaseConfigured}
      initialSupabaseAdminConfigured={supabaseAdminConfigured}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16">
          <div className="h-64 rounded-3xl border border-[#e4d9c5] bg-[#fffdf9] animate-pulse" />
        </div>
      }
    >
      <AdminAuthLoader />
    </Suspense>
  );
}
