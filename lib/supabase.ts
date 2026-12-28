import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_KEY;

// False until .env.local is filled in. The login page explains what to do.
export const isConfigured = Boolean(url && key);

export const supabase = createClient(
  url || "https://not-configured.supabase.co",
  key || "not-configured"
);
