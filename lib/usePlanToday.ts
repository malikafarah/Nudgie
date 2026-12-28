"use client";
import { useData } from "@/components/DataProvider";
import { planDay } from "./planDay";
import { supabase } from "./supabase";
import type { Routine } from "./types";

// Turns the weekly plan into today's tasks. The database saves a day's plan only
// once, unless "again" is true.
export function usePlanToday() {
  const { today, topics, tasks, events, routines, save } = useData();

  return async (options: { again?: boolean; routines?: Routine[] } = {}) => {
    const plan = planDay({
      today,
      topics,
      tasks,
      events,
      routines: options.routines ?? routines,
    });
    const { data: planned, error } = await supabase.rpc("save_plan", {
      plan_day: today,
      add_tasks: plan.add,
      carry_ids: plan.carry,
      drop_ids: plan.drop,
      again: options.again ?? false,
    });
    if (error) {
      console.error(error);
      return false;
    }
    const count = plan.add.length + plan.carry.length;
    if (planned) {
      await save(Promise.resolve({ error: null }), {
        text:
          count === 0
            ? "Nothing planned today. Enjoy the rest."
            : `Your day is planned: ${count} ${count === 1 ? "task" : "tasks"}.`,
      });
    }
    return true;
  };
}
