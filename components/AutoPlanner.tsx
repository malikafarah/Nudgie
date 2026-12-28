"use client";
import { useEffect, useRef } from "react";
import { usePlanToday } from "@/lib/usePlanToday";
import { useData } from "./DataProvider";

// Plans each day the first time Nudgie is opened on it. Shows nothing itself.
export function AutoPlanner() {
  const { today, routines, tasks } = useData();
  const planToday = usePlanToday();
  const plannedDay = useRef("");

  useEffect(() => {
    if (routines.length === 0 || plannedDay.current === today) return;
    plannedDay.current = today;
    planToday().then((worked) => {
      if (!worked) plannedDay.current = ""; // try again after the next load
    });
  }, [today, routines, tasks, planToday]);

  return null;
}
