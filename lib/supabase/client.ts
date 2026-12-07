"use client";
// The browser never talks to Supabase directly and holds no keys or tokens.
// Requests go to our own server (app/api/sb), which adds them.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export const db = () =>
  (client ??= createClient(`${location.origin}/api/sb`, "via-server", {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  }));
