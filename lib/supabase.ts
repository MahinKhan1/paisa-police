import { createClient } from "@supabase/supabase-js";
export const hasSupabase = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export const supabase = hasSupabase ? createClient(process.env.NEXT_PUBLIC_SUPABASE_URL as string, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string) : null;
export const demoEmail = (u: string) => u.trim().toLowerCase().replace(/[^a-z0-9]/g, "") + "@paisapolice.local";
