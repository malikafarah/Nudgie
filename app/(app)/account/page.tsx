"use client";
import { useState } from "react";
import { fetchAll, useData } from "@/components/DataProvider";
import { describeDate } from "@/lib/dates";
import { supabase } from "@/lib/supabase";
import { useSaved } from "@/lib/useSaved";

export default function AccountPage() {
  const { today } = useData();
  const [lastBackup, setLastBackup] = useSaved<string | null>("last-backup", null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const download = async () => {
    setBusy(true);
    setError("");
    try {
      const [topics, tasks, events, routines] = await Promise.all([
        fetchAll("topics"),
        fetchAll("tasks"),
        fetchAll("events"),
        fetchAll("routines"),
      ]);
      const backup = {
        exported_at: new Date().toISOString(),
        topics,
        tasks,
        events,
        routines,
      };
      const file = new Blob([JSON.stringify(backup, null, 2)], {
        type: "application/json",
      });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(file);
      link.download = `nudgie-backup-${today}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
      setLastBackup(today);
    } catch (e) {
      console.error(e);
      setError("The backup didn't download. Check your connection and try again.");
    }
    setBusy(false);
  };

  return (
    <div className="grid max-w-prose gap-8">
      <h1>Account</h1>
      <section className="grid gap-3">
        <h2>Back up your data</h2>
        <p>
          This downloads every topic, task and event, and your weekly plan, as one file. The free database
          plan keeps no backups, so do this every Sunday.
        </p>
        <p className="text-soft">
          {lastBackup
            ? `Last backup on this device: ${
                lastBackup === today
                  ? "today"
                  : describeDate(lastBackup, today).replace("late", "ago")
              }.`
            : "No backup from this device yet."}
        </p>
        {error && <p role="alert" className="text-alert">{error}</p>}
        <button
          className="btn btn-main justify-self-start"
          disabled={busy}
          onClick={download}
        >
          Download backup
        </button>
      </section>
      <section className="grid gap-3">
        <h2>Log out</h2>
        <button
          className="btn justify-self-start"
          onClick={() => supabase.auth.signOut({ scope: "local" })}
        >
          Log out on this device
        </button>
      </section>
    </div>
  );
}
