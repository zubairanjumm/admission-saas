"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Bell, BookOpen, Building2, ChartNoAxesCombined, ChevronDown,
  GraduationCap, LayoutDashboard, LogOut, Menu, Settings, Users,
  UsersRound, X, CalendarClock,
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
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, institute, institutes, selectInstitute, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const sidebar = (
    <div className="flex h-full flex-col bg-white text-slate-600">
      <Link href="/dashboard" onClick={() => setMobileOpen(false)} className="flex h-[68px] items-center gap-3 border-b border-slate-100 px-5">
        <div className="grid size-9 place-items-center rounded-xl bg-blue-600 text-white"><GraduationCap size={21}/></div>
        <div><div className="text-sm font-bold tracking-tight text-slate-900">Your workspace</div><div className="mt-0.5 text-[10px] text-slate-400">ADMISSIONS MANAGEMENT</div></div>
      </Link>
      <div className="px-3 pt-6">
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[.13em] text-slate-400">Menu</p>
        <nav className="space-y-1">
          {navigation.map((item) => {
            const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));
            const Icon = item.icon;
            return <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition-colors ${active ? "bg-blue-50 text-blue-700" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"}`}><Icon size={17} strokeWidth={1.8}/>{item.label}</Link>;
          })}
        </nav>
      </div>
      <div className="mt-auto border-t border-slate-100 p-3">
        <Link href="/settings" onClick={() => setMobileOpen(false)} className="mb-2 flex min-h-10 items-center gap-3 rounded-lg px-3 text-[13px] font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-900"><Settings size={17} strokeWidth={1.8}/>Workspace settings</Link>
        <button onClick={logout} className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-[13px] font-medium text-slate-500 hover:bg-red-50 hover:text-red-600"><LogOut size={17} strokeWidth={1.8}/>Sign out</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[232px] border-r border-slate-200/80 lg:block">{sidebar}</aside>
      {mobileOpen && <div className="fixed inset-0 z-40 bg-slate-950/30 lg:hidden" onClick={() => setMobileOpen(false)}><div className="h-full w-[min(82vw,280px)] shadow-2xl" onClick={(event) => event.stopPropagation()}>{sidebar}</div></div>}
      <div className="min-h-screen lg:pl-[232px]">
        <header className="sticky top-0 z-20 flex h-[64px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button aria-label="Open navigation" className="grid size-9 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setMobileOpen(true)}><Menu size={20}/></button>
            <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-900">{institute?.name ?? "Your workspace"}</p><p className="hidden text-[11px] text-slate-400 sm:block">Keep every admission moving</p></div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            {institutes.length > 1 && <label className="hidden items-center gap-2 text-xs text-slate-500 md:flex"><Building2 size={15}/><select aria-label="Select workspace" className="max-w-[170px] bg-transparent font-medium text-slate-700 outline-none" value={institute?.institute_id ?? ""} onChange={(event) => selectInstitute(event.target.value)}>{institutes.map((item) => <option key={item.institute_id} value={item.institute_id}>{item.name}</option>)}</select></label>}
            <Link href="/notifications" aria-label="Notifications" className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><Bell size={18}/></Link>
            <div className="relative">
              <button onClick={() => setProfileOpen((v) => !v)} className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-slate-50" aria-expanded={profileOpen}>
                <div className="grid size-8 place-items-center rounded-full bg-blue-50 text-[11px] font-bold text-blue-700">{user?.full_name.split(" ").map((part) => part[0]).slice(0,2).join("").toUpperCase()}</div>
                <div className="hidden text-left sm:block"><p className="max-w-[130px] truncate text-xs font-semibold text-slate-800">{user?.full_name}</p><p className="text-[10px] capitalize text-slate-400">{institute?.role ?? "Member"}</p></div>
                <ChevronDown size={14} className="hidden text-slate-400 sm:block"/>
              </button>
              {profileOpen && <div className="absolute right-0 top-12 z-30 w-48 rounded-xl border border-slate-200 bg-white p-2 shadow-lg"><Link onClick={() => setProfileOpen(false)} href="/settings" className="block rounded-lg px-3 py-2 text-xs text-slate-600 hover:bg-slate-50">Workspace settings</Link><button onClick={logout} className="w-full rounded-lg px-3 py-2 text-left text-xs text-red-600 hover:bg-red-50">Sign out</button></div>}
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">{children}</main>
        <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-slate-200 bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] pt-1 backdrop-blur lg:hidden">
          {navigation.filter((item) => ["/dashboard","/leads","/courses","/followups","/analytics"].includes(item.href)).map((item) => { const Icon=item.icon; const active=pathname===item.href; return <Link key={item.href} href={item.href} className={`flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] font-medium ${active?"text-blue-700":"text-slate-400"}`}><Icon size={18} strokeWidth={active?2.2:1.7}/>{item.label}</Link>; })}
        </nav>
        <div className="h-16 lg:hidden"/>
      </div>
    </div>
  );
}
