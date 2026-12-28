"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { toLocalDate } from "@/lib/dates";
import { supabase } from "@/lib/supabase";
import type { PlannedEvent, Routine, Task, Topic } from "@/lib/types";

// Loads everything once, keeps it live, and gives every screen the same data.

type Rows = {
  topics: Topic[];
  tasks: Task[];
  events: PlannedEvent[];
  routines: Routine[];
};
export type TableName = keyof Rows;
const TABLES: TableName[] = ["topics", "tasks", "events", "routines"];
const PAGE_SIZE = 1000; // the most rows Supabase returns at once

// With openSince, leaves out tasks that were finished before that day.
export async function fetchAll(table: TableName, openSince?: string) {
  const rows: unknown[] = [];
  while (true) {
    let query = supabase
      .from(table)
      .select("*")
      .order("id")
      .range(rows.length, rows.length + PAGE_SIZE - 1);
    if (openSince && table === "tasks") {
      const midnight = new Date(`${openSince}T00:00`);
      query = query.or(
        `completed_at.is.null,completed_at.gte.${midnight.toISOString()}`
      );
    }
    const { data, error } = await query;
    if (error) throw error;
    rows.push(...data);
    if (data.length < PAGE_SIZE) return rows;
  }
}

type Message = {
  text: string;
  isError: boolean;
  undo?: () => void;
};

type DataContext = Rows & {
  today: string;
  saveError: string | null; // forms show this, as they cover the message bar
  // Waits for a change, reloads, and tells the user how it went.
  // Resolves to true only if the change was saved.
  save: (
    change: PromiseLike<{ error: { message: string } | null }>,
    success?: { text: string; undo?: () => void }
  ) => Promise<boolean>;
};

const Context = createContext<DataContext | null>(null);

export function useData() {
  const value = useContext(Context);
  if (!value) throw new Error("useData needs a DataProvider above it");
  return value;
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [rows, setRows] = useState<Rows | null>(null);
  const [today, setToday] = useState(() => toLocalDate());
  const [offline, setOffline] = useState(false);
  const [missingTable, setMissingTable] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const latest = useRef(0);

  // Always loads every table, so the screens can never disagree.
  const load = useCallback(async () => {
    const request = ++latest.current;
    const day = toLocalDate(); // read once, in case midnight passes meanwhile
    try {
      const [topics, tasks, events, routines] = await Promise.all(
        TABLES.map((table) => fetchAll(table, day))
      );
      if (request !== latest.current) return; // a newer load has started
      setRows({ topics, tasks, events, routines } as Rows);
      setMissingTable(false);
      setToday(day);
      setOffline(false);
    } catch (error) {
      console.error(error);
      if (request !== latest.current) return;
      setOffline(true);
      const code = (error as { code?: string }).code ?? "";
      setMissingTable(["PGRST205", "42P01"].includes(code));
    }
  }, []);

  useEffect(() => {
    // An import changes hundreds of rows at once. Wait for the burst to end.
    let timer: ReturnType<typeof setTimeout>;
    const loadSoon = () => {
      clearTimeout(timer);
      timer = setTimeout(load, 250);
    };
    const onReturn = () => {
      if (document.visibilityState === "visible") loadSoon();
    };

    loadSoon();
    const channel = supabase.channel("nudgie-live");
    for (const table of TABLES) {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        loadSoon
      );
    }
    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") loadSoon(); // catch up after reconnecting
    });
    // A phone drops the live connection in the background. Reload on return.
    window.addEventListener("focus", onReturn);
    window.addEventListener("online", onReturn);
    document.addEventListener("visibilitychange", onReturn);

    return () => {
      clearTimeout(timer);
      supabase.removeChannel(channel);
      window.removeEventListener("focus", onReturn);
      window.removeEventListener("online", onReturn);
      document.removeEventListener("visibilitychange", onReturn);
    };
  }, [load]);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), 7000);
    return () => clearTimeout(timer);
  }, [message]);

  const save: DataContext["save"] = async (change, success) => {
    const { error } = await change;
    if (error) {
      console.error(error);
      setMessage({
        text: "That wasn't saved. Check your connection and try again.",
        isError: true,
      });
      return false;
    }
    setMessage(success ? { ...success, isError: false } : null);
    await load();
    return true;
  };

  if (!rows) {
    return (
      <div className="grid min-h-dvh place-content-center gap-4 p-6 text-center">
        {offline ? (
          <>
            <p className="max-w-sm">
              {missingTable
                ? "Your database is missing a table. Run the files in the supabase folder that you haven't run yet, in order, in Supabase's SQL editor."
                : "Nudgie can't reach your data. Check your connection."}
            </p>
            <button className="btn justify-self-center" onClick={load}>
              Try again
            </button>
          </>
        ) : (
          <p role="status">Loading your day</p>
        )}
      </div>
    );
  }

  return (
    <Context.Provider value={{
        ...rows,
        today,
        saveError: message?.isError ? message.text : null,
        save,
      }}>
      {offline && (
        <div className="flex flex-wrap items-center justify-center gap-x-4 bg-mango px-4 py-1">
          <p role="status">You&apos;re offline. This is what was last loaded.</p>
          <button className="link min-h-11" onClick={load}>
            Try again
          </button>
        </div>
      )}
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-24 z-20 flex justify-center px-4 md:bottom-6"
      >
        {message && (
          <div
            className={`pointer-events-auto flex items-center gap-4 rounded-lg px-4 py-1 text-white ${
              message.isError ? "bg-alert" : "bg-ink"
            }`}
          >
            <span className="py-2">{message.text}</span>
            {message.undo && (
              <button
                className="link min-h-11"
                onClick={() => {
                  message.undo?.();
                  setMessage(null);
                }}
              >
                Undo
              </button>
            )}
          </div>
        )}
      </div>
    </Context.Provider>
  );
}
