"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LuHardDrive, LuLayoutDashboard, LuLogOut, LuMap, LuPanelLeft, LuUsers } from "react-icons/lu";
import { APP_NAME } from "@/lib/app-config";
import { logout } from "./actions";

const links = [
  ["/admin", "Dashboard", LuLayoutDashboard],
  ["/admin/users", "Users", LuUsers],
  ["/admin/trips", "Trips", LuMap],
  ["/admin/storage", "Storage", LuHardDrive],
] as const;

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [wideOpen, setWideOpen] = useState(true);
  const current = [...links].reverse().find(([href]) => path === href || path.startsWith(href + "/"));

  return (
    <div className="flex min-h-dvh">
      {phoneOpen && <button aria-label="Close menu" className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={() => setPhoneOpen(false)} />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-zinc-200 bg-zinc-50 transition-transform md:sticky md:top-0 md:h-dvh md:translate-x-0 ${phoneOpen ? "translate-x-0" : "-translate-x-full"} ${wideOpen ? "" : "md:hidden"}`}
      >
        <div className="flex h-14 items-center gap-2 border-b border-zinc-200 px-4">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-zinc-900 text-sm font-bold text-white">{APP_NAME[0]}</span>
          <span className="text-sm leading-tight font-semibold">
            {APP_NAME}
            <span className="block text-xs font-normal text-zinc-500">Admin panel</span>
          </span>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-2">
          <p className="px-2 py-1 text-xs font-medium text-zinc-500">Manage</p>
          {links.map(([href, label, Icon]) => (
            <Link
              key={href}
              href={href}
              onClick={() => setPhoneOpen(false)}
              aria-current={current?.[0] === href ? "page" : undefined}
              className={`flex h-9 items-center gap-2 rounded-md px-2 text-sm ${current?.[0] === href ? "bg-zinc-200/70 font-medium" : "hover:bg-zinc-100"}`}
            >
              <Icon /> {label}
            </Link>
          ))}
        </nav>
        <form action={logout} className="border-t border-zinc-200 p-2">
          <button className="flex h-9 w-full items-center gap-2 rounded-md px-2 text-sm hover:bg-zinc-100">
            <LuLogOut /> Sign out
          </button>
        </form>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-zinc-200 bg-white px-4">
          <button
            aria-label="Toggle sidebar"
            className="grid h-9 w-9 place-items-center rounded-md hover:bg-zinc-100"
            onClick={() => (matchMedia("(min-width: 768px)").matches ? setWideOpen((v) => !v) : setPhoneOpen(true))}
          >
            <LuPanelLeft />
          </button>
          <span className="h-4 w-px bg-zinc-200" />
          <span className="text-sm font-medium">{current?.[1] ?? "Admin"}</span>
        </header>
        <main className="mx-auto max-w-6xl space-y-4 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
