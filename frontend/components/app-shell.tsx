"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Bell, BookOpen, Building2, ChartNoAxesCombined, ChevronDown,
  LayoutDashboard, LogOut, Menu, Settings, Users,
  UsersRound, CalendarClock, Sparkles,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { ThemeToggle } from "@/components/theme-toggle";

const navigation = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Leads", href: "/leads", icon: Users },
  { label: "Courses", href: "/courses", icon: BookOpen },
  { label: "Follow-ups", href: "/followups", icon: CalendarClock },
  { label: "Analytics", href: "/analytics", icon: ChartNoAxesCombined },
  { label: "Team", href: "/team", icon: UsersRound },
  { label: "Notifications", href: "/notifications", icon: Bell },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, institute, institutes, selectInstitute, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const initials = user?.full_name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase() ?? "U";

  const sidebar = (
    <div className="flex h-full flex-col bg-[#101f3e] text-slate-300">
      <Link href="/dashboard" onClick={() => setMobileOpen(false)} className="flex h-[76px] items-center gap-3 border-b border-white/[.08] px-5">
        <img src="https://imgs.search.brave.com/FdBothJwyMBhVtoiGNL4Uea-7Pw_3LOPos3e_cnm2cw/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly90My5m/dGNkbi5uZXQvanBn/LzAxLzQ0LzUwLzM2/LzM2MF9GXzE0NDUwMzY5N19lckZUZ0lX/YzhQbklvREliRTFr/UVJmZHdjdDJobTU0/Ry5qcGc" alt="Classpath logo" className="classpath-logo dashboard-logo" />
        <div><div className="text-[15px] font-bold tracking-tight text-white">Classpath</div><div className="mt-0.5 text-[9px] font-semibold tracking-[.15em] text-slate-500">ADMISSIONS PLATFORM</div></div>
      </Link>
      <div className="px-3 pt-7">
        <p className="mb-3 px-3 text-[9px] font-bold uppercase tracking-[.17em] text-slate-500">Workspace</p>
        <nav className="space-y-1">
          {navigation.map((item) => {
            const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));
            const Icon = item.icon;
            return <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={`group relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-[12px] font-semibold transition-all duration-200 ${active ? "bg-gradient-to-r from-blue-500/25 to-blue-500/10 text-white shadow-inner shadow-white/[.03]" : "text-slate-400 hover:bg-white/[.06] hover:text-white"}`}>
              {active && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-blue-300" />}
              <Icon size={17} strokeWidth={active ? 2.2 : 1.8} className={active ? "text-blue-200" : "text-slate-500 transition-colors group-hover:text-slate-200"}/>{item.label}
              {item.href === "/notifications" && <span className="ml-auto size-1.5 rounded-full bg-cyan-300" />}
            </Link>;
          })}
        </nav>
      </div>
      <div className="mt-auto px-3 pb-4">
        <div className="mb-3 rounded-xl border border-white/[.08] bg-white/[.04] p-3">
          <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-300"><Sparkles size={13} className="text-blue-300"/> Keep admissions moving</div>
          <p className="mt-1.5 text-[10px] leading-5 text-slate-500">A little follow-up today can make a big difference.</p>
        </div>
        <Link href="/settings" onClick={() => setMobileOpen(false)} className="mb-1 flex min-h-10 items-center gap-3 rounded-lg px-3 text-[11px] font-medium text-slate-400 transition-colors hover:bg-white/[.06] hover:text-white"><Settings size={16}/>Workspace settings</Link>
        <button onClick={logout} className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-[11px] font-medium text-slate-400 transition-colors hover:bg-rose-500/10 hover:text-rose-300"><LogOut size={16}/>Sign out</button>
      </div>
    </div>
  );

  return (
    <div className="app-shell-root min-h-screen bg-[#f5f6fb]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] border-r border-[#1b3157] lg:block">{sidebar}</aside>
      {mobileOpen && <div className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px] lg:hidden" onClick={() => setMobileOpen(false)}><div className="h-full w-[min(84vw,292px)] shadow-2xl shadow-slate-950/30" onClick={(event) => event.stopPropagation()}>{sidebar}</div></div>}
      <div className="min-h-screen lg:pl-[248px]">
        <header className="dashboard-header sticky top-0 z-20 flex h-[70px] items-center justify-between border-b border-[#e9eaf2] bg-white/90 px-4 backdrop-blur-xl sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button aria-label="Open navigation" className="grid size-9 place-items-center rounded-xl text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-700 lg:hidden" onClick={() => setMobileOpen(true)}><Menu size={20}/></button>
            <div className="min-w-0"><p className="truncate text-[13px] font-bold tracking-tight text-[#202341]">{institute?.name ?? "Your workspace"}</p><p className="hidden text-[10px] text-slate-400 sm:block">Your admissions at a glance</p></div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            {institutes.length > 1 && <label className="hidden items-center gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-[11px] text-slate-500 md:flex"><Building2 size={14}/><select aria-label="Select workspace" className="max-w-[170px] bg-transparent font-semibold text-slate-700 outline-none" value={institute?.institute_id ?? ""} onChange={(event) => selectInstitute(event.target.value)}>{institutes.map((item) => <option key={item.institute_id} value={item.institute_id}>{item.name}</option>)}</select></label>}
            <ThemeToggle />
            <Link href="/notifications" aria-label="Notifications" className="relative grid size-9 place-items-center rounded-xl text-slate-500 transition-colors hover:bg-blue-50 hover:text-blue-700"><Bell size={18}/><span className="absolute right-[8px] top-[7px] size-1.5 rounded-full bg-blue-500 ring-2 ring-white"/></Link>
            <div className="relative">
              <button onClick={() => setProfileOpen((v) => !v)} className="flex items-center gap-2 rounded-xl border border-transparent p-1.5 transition-colors hover:border-slate-100 hover:bg-slate-50" aria-expanded={profileOpen}>
                <div className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-blue-100 to-blue-100 text-[10px] font-extrabold text-blue-700 ring-1 ring-blue-200/70">{initials}</div>
                <div className="hidden text-left sm:block"><p className="max-w-[130px] truncate text-[11px] font-bold text-slate-800">{user?.full_name}</p><p className="text-[9px] capitalize text-slate-400">{institute?.role ?? "Member"}</p></div>
                <ChevronDown size={13} className="hidden text-slate-400 sm:block"/>
              </button>
              {profileOpen && <div className="absolute right-0 top-12 z-30 w-52 rounded-xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/10"><div className="border-b border-slate-100 px-3 py-2"><p className="truncate text-[11px] font-bold text-slate-800">{user?.full_name}</p><p className="truncate text-[10px] text-slate-400">{user?.email}</p></div><Link onClick={() => setProfileOpen(false)} href="/settings" className="mt-1 block rounded-lg px-3 py-2.5 text-[11px] font-medium text-slate-600 hover:bg-blue-50 hover:text-blue-700">Workspace settings</Link><button onClick={logout} className="w-full rounded-lg px-3 py-2.5 text-left text-[11px] font-medium text-rose-600 hover:bg-rose-50">Sign out</button></div>}
            </div>
          </div>
        </header>
        <main className="dashboard-content mx-auto w-full max-w-[1500px] p-4 pb-6 sm:p-6 lg:p-8">{children}</main>
        <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-slate-200/80 bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] pt-1 shadow-[0_-8px_28px_rgba(28,35,75,.06)] backdrop-blur-xl lg:hidden">
          {navigation.filter((item) => ["/dashboard","/leads","/courses","/followups","/analytics"].includes(item.href)).map((item) => { const Icon=item.icon; const active=pathname===item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href + "/")); return <Link key={item.href} href={item.href} className={`relative flex min-h-14 flex-col items-center justify-center gap-1 text-[9px] font-semibold transition-colors ${active?"text-blue-700":"text-slate-400"}`}>{active && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-blue-600"/>}<Icon size={18} strokeWidth={active?2.2:1.7}/>{item.label}</Link>; })}
        </nav>
        <div className="h-16 lg:hidden"/>
      </div>
    </div>
  );
}
