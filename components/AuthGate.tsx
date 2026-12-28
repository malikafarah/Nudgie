"use client";
import type { Session } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

// Sends logged-out visitors to the login page. This is for convenience only:
// the row level security rules in the database are what keep data private.
export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>();

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (!next) router.replace("/login");
    });
    return () => data.subscription.unsubscribe();
  }, [router]);

  if (!session) return null;
  // The key starts everything fresh if a different person logs in.
  return <div key={session.user.id}>{children}</div>;
}
