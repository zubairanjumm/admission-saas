"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Bell, BookOpen, Building2, ChartNoAxesCombined, ChevronDown, CircleHelp,
  GraduationCap, LayoutDashboard, LogOut, Menu, Search, Settings, Users,
  UserRound, UsersRound, X, CalendarClock,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";

const navigation = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Leads", href: "/leads", icon: Users },
  { label: "Courses", href: "/courses", icon: BookOpen },
  { label: "Follow-ups", href: "/followups", icon: CalendarClock },
  { label: "Analytics", href: "/analytics", icon: ChartNoAxesCombined },
  { label: "Team", href: "/team", icon: UsersRound },
  { label: "Notifications", href: "/notifications", icon: Bell },
  { label: "Settings", href: "/settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, institute, institutes, selectInstitute, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebar = (
    <div className="flex h-full flex-col bg-[#111d35] text-slate-300">
      <Link href="/dashboard" className="flex h-[76px] items-center gap-3 border-b border-white/10 px-6">
        <div className="grid size-10 place-items-center rounded-xl bg-blue-600 text-white"><GraduationCap size={24}/></div>
        <div><div className="text-[15px] font-bold tracking-tight text-white">AdmissionFlow</div><div className="mt-0.5 text-[10px] tracking-wide text-slate-400">GROW YOUR ADMISSIONS</div></div>
      </Link>
      <div className="px-3 pt-6">
        <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-slate-500">Workspace</p>
        <nav className="space-y-1">
          {navigation.map((item) => {
            const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));
            const Icon = item.icon;
            return <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={`flex h-10 items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition ${active ? "bg-blue-600 text-white shadow-lg shadow-blue-950/20" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}><Icon size={17}/>{item.label}</Link>;
          })}
        </nav>
      </div>
      <div className="mt-auto p-3">
        <div className="rounded-xl border border-white/10 bg-white/[.04] p-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-white"><CircleHelp size={15} className="text-blue-300"/> Need a hand?</div>
          <p className="mt-2 text-[11px] leading-5 text-slate-400">Your admission workspace, organized in one place.</p>
          <Link href="/settings" className="mt-3 inline-flex text-xs font-semibold text-blue-300 hover:text-blue-200">Workspace settings <span className="ml-1">→</span></Link>
        </div>
        <button onClick={logout} className="mt-3 flex h-10 w-full items-center gap-3 rounded-lg px-3 text-xs font-medium text-slate-400 hover:bg-white/5 hover:text-white"><LogOut size={16}/> Sign out</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f6f8fc]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] lg:block">{sidebar}</aside>
      {mobileOpen && <div className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden" onClick={() => setMobileOpen(false)}><div className="h-full w-[270px]" onClick={(event) => event.stopPropagation()}>{sidebar}</div></div>}
      <div className="min-h-screen lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button aria-label="Open navigation" className="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-600 lg:hidden" onClick={() => setMobileOpen(true)}><Menu size={18}/></button>
            <div className="relative hidden w-[min(38vw,390px)] sm:block"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16}/><input className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none placeholder:text-slate-400 focus:border-blue-300 focus:bg-white" placeholder="Search leads, courses, students…"/></div>
            <div className="truncate text-sm font-semibold text-slate-800 sm:hidden">AdmissionFlow</div>
          </div>
          <div className="flex items-center gap-3 sm:gap-5">
            {institutes.length > 1 && <label className="hidden items-center gap-2 text-xs text-slate-500 sm:flex"><Building2 size={15}/><select aria-label="Select workspace" className="max-w-[180px] bg-transparent font-medium text-slate-700 outline-none" value={institute?.institute_id ?? ""} onChange={(event) => selectInstitute(event.target.value)}>{institutes.map((item) => <option key={item.institute_id} value={item.institute_id}>{item.name}</option>)}</select></label>}
            <Link href="/notifications" aria-label="Notifications" className="relative grid size-9 place-items-center rounded-full text-slate-500 hover:bg-slate-100"><Bell size={18}/></Link>
            <div className="flex items-center gap-2 border-l border-slate-200 pl-3 sm:pl-4">
              <div className="grid size-9 place-items-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">{user?.full_name.split(" ").map((part) => part[0]).slice(0,2).join("").toUpperCase()}</div>
              <div className="hidden sm:block"><div className="max-w-[150px] truncate text-xs font-semibold text-slate-800">{user?.full_name}</div><div className="text-[11px] capitalize text-slate-400">{institute?.role ?? "Member"}</div></div>
              <ChevronDown size={14} className="hidden text-slate-400 sm:block"/>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1600px] p-4 sm:p-7">{children}</main>
      </div>
    </div>
  );
}
