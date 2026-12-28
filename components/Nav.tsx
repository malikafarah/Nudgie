"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Nudgie } from "./Nudgie";
import { QuickAddDialog } from "./QuickAddDialog";

const LINKS = [
  { href: "/", label: "Today" },
  { href: "/topics", label: "Topics" },
  { href: "/calendar", label: "Calendar" },
  { href: "/account", label: "Account" },
];

export function Nav() {
  const path = usePathname();
  const [adding, setAdding] = useState(false);

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] md:inset-y-0 md:right-auto md:w-56 md:border-t-0 md:border-r md:p-5">
        <div className="mb-6 hidden items-end gap-1 md:flex">
          <Nudgie className="w-11" />
          <span className="font-display text-3xl leading-none font-bold">Nudgie</span>
        </div>
        <nav className="grid grid-cols-5 md:grid-cols-1 md:gap-1">
          {/* In the middle of the bar on a phone, at the top on a laptop. */}
          <button
            className="btn btn-main order-1 m-1.5 px-0 md:order-none md:mx-0 md:mt-0 md:mb-5"
            aria-label="Add tasks"
            onClick={() => setAdding(true)}
          >
            Add<span className="hidden md:inline"> tasks</span>
          </button>
          {LINKS.map(({ href, label }, i) => {
            const current = path === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={current ? "page" : undefined}
                className={`grid min-h-14 place-content-center border-t-4 md:order-none md:min-h-11 md:justify-start md:border-t-0 md:border-l-6 md:pl-3 ${
                  i < 2 ? "" : "order-2"
                } ${
                  current ? "border-mango font-semibold" : "text-soft border-transparent"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
      {adding && <QuickAddDialog onClose={() => setAdding(false)} />}
    </>
  );
}
