import { createClient } from "@supabase/supabase-js";

const globalForSupabase = globalThis as unknown as {
  zevenSupabaseAdmin?: ReturnType<typeof createClient>;
};

export function getSupabaseAdmin() {
  if (!globalForSupabase.zevenSupabaseAdmin) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !serviceRoleKey) {
      throw new Error(
        "Supabase Storage não configurado. Preencha NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env.local.",
      );
    }

    globalForSupabase.zevenSupabaseAdmin = createClient(
      url,
      serviceRoleKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      },
    );
  }

  return globalForSupabase.zevenSupabaseAdmin;
}

export function getStorageBucket() {
  return process.env.SUPABASE_STORAGE_BUCKET ?? "media";
}
