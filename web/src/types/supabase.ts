import type { createClient } from "@/lib/supabase/server";

// The typed Supabase client used on the server (Server Components and Server Actions).
export type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;
