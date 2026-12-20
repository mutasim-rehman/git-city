import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

// The shipped rosters and local profiles work without multiplayer credentials.
export const supabase = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl,supabaseAnonKey) : null;
