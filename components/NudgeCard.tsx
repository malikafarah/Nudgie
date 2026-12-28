"use client";
import { useState } from "react";
import { AREAS, resultLabels } from "@/lib/areas";
import { explain, type Candidate, type Context } from "@/lib/pickNext";
import type { Result } from "@/lib/revision";
import { useFinish } from "@/lib/useFinish";
import { useData } from "./DataProvider";
import { Nudgie } from "./Nudgie";

// The "Do this now" card. Before Start it offers a choice; after Start it
// waits for you to finish.
export function NudgeCard({
  item,
  context,
  started,
  canSwap,
  onStart,
  onStop,
  onSwap,
  onSkip,
  onFinished,
}: {
  item: Candidate;
  context: Context;
  started: boolean;
  canSwap: boolean;
  onStart: () => void;
  onStop: () => void;
  onSwap: () => void;
  onSkip: () => void;
  onFinished: () => void;
}) {
  const { topics } = useData();
  const { finish } = useFinish();
  const [busy, setBusy] = useState(false);
  const topic = topics.find((t) => t.id === item.topicId);

  const done = async (result?: Result) => {
    setBusy(true);
    const saved = await finish({
      taskId: item.kind === "task" ? item.id : undefined,
      topic,
      result,
    });
    setBusy(false);
    if (saved) onFinished();
  };

  const light = "btn border-white bg-transparent text-white";
  const solid = "btn border-mango bg-mango text-ink";

  return (
    <section aria-label="Do this now" className="flex items-end">
      <Nudgie
        key={`push-${item.id}`}
        className="nudgie-push z-10 -mr-4 mb-1 w-20 shrink-0 md:w-28"
      />
      <div className="nudge min-w-0 flex-1">
        <div key={item.id} className="nudge-in py-5 pr-5 pl-7 md:py-7 md:pl-10">
          <h2 className="text-2xl break-words md:text-4xl">{item.title}</h2>
          <p className="mt-1 text-lg">
            {AREAS[item.area].label}, {item.minutes} min
          </p>
          {topic && <p>{topic.section}</p>}
          <p className="mt-2">
            {started ? "You're on it. Tell me how it went." : explain(item, context)}
          </p>
          {topic?.key_idea && !started && (
            <p className="mt-2">Try it before you look at your key idea.</p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {!started ? (
              <>
                <button className={solid} onClick={onStart}>
                  Start
                </button>
                {canSwap && (
                  <button className={light} onClick={onSwap}>
                    Swap
                  </button>
                )}
                <button className={light} onClick={onSkip}>
                  Skip today
                </button>
              </>
            ) : (
              <>
                {topic?.url && (
                  <a
                    className={`${light} content-center`}
                    href={topic.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open link
                  </a>
                )}
                {topic?.revise ? (
                  <>
                    <button className={solid} disabled={busy} onClick={() => done("alone")}>
                      {resultLabels(item.area).alone}
                    </button>
                    <button className={solid} disabled={busy} onClick={() => done("hint")}>
                      {resultLabels(item.area).hint}
                    </button>
                  </>
                ) : (
                  <button className={solid} disabled={busy} onClick={() => done()}>
                    Done
                  </button>
                )}
                <button className={light} onClick={onStop}>
                  Not now
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
