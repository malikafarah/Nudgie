"use client";
import { useEffect, useRef } from "react";
import { useData } from "./DataProvider";

// A pop-up form. The browser handles focus, and Escape closes it.
export function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const { saveError } = useData();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="max-h-[92dvh] w-[min(30rem,calc(100vw-1.5rem))] overflow-y-auto rounded-xl bg-paper p-5"
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2>{title}</h2>
        <button type="button" className="link -my-2 min-h-11 px-1" onClick={onClose}>
          Close
        </button>
      </div>
      {children}
      {saveError && (
        <p role="alert" className="text-alert mt-3 font-semibold">
          {saveError}
        </p>
      )}
    </dialog>
  );
}
