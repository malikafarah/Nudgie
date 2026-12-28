"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Nudgie } from "@/components/Nudgie";
import { isConfigured, supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [isNew, setIsNew] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const details = {
      email: String(form.get("email")),
      password: String(form.get("password")),
    };
    setBusy(true);
    setError("");
    setNotice("");
    const { data, error } = isNew
      ? await supabase.auth.signUp(details)
      : await supabase.auth.signInWithPassword(details);
    setBusy(false);
    if (error?.name === "AuthRetryableFetchError") {
      setError("Nudgie can't reach the server. Check your connection and try again.");
    } else if (error) setError(error.message);
    else if (data.session) router.replace("/");
    else {
      setNotice("Check your email for a link to confirm your account, then log in.");
      setIsNew(false);
    }
  };

  return (
    <main className="mx-auto grid min-h-dvh max-w-sm content-center gap-6 p-6">
      <div className="flex items-end gap-1">
        <Nudgie className="w-20" />
        <h1 className="text-5xl">Nudgie</h1>
      </div>
      {!isConfigured && (
        <p className="tabbed" style={{ "--area": "#b3261e" } as React.CSSProperties}>
          Nudgie isn&apos;t connected to a database yet. Add your two Supabase
          values to <code>.env.local</code>, then restart. The README has the steps.
        </p>
      )}
      <form onSubmit={submit} className="grid gap-4">
        <label className="font-semibold">
          Email
          <input
            className="field mt-1 font-normal"
            type="email"
            name="email"
            autoComplete="email"
            required
          />
        </label>
        <label className="font-semibold">
          Password
          <input
            className="field mt-1 font-normal"
            type="password"
            name="password"
            autoComplete={isNew ? "new-password" : "current-password"}
            minLength={isNew ? 8 : undefined}
            required
          />
          {isNew && <span className="text-soft font-normal">At least 8 characters.</span>}
        </label>
        {error && <p role="alert" className="text-alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        <button className="btn btn-main" disabled={busy || !isConfigured}>
          {isNew ? "Create account" : "Log in"}
        </button>
      </form>
      <button
        className="link min-h-11 justify-self-start"
        onClick={() => {
          setIsNew(!isNew);
          setError("");
        }}
      >
        {isNew ? "I already have an account" : "Create an account"}
      </button>
    </main>
  );
}
