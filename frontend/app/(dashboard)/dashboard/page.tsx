"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, BellRing, BookOpen, CalendarClock, CheckCircle2,
  CircleAlert, GraduationCap, Plus, RefreshCw, Sparkles, UserRoundPlus, Users,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { DashboardSummary, FollowUp, Lead, LeadSource } from "@/lib/types";

const statusLabels: Record<string, string> = {
  new: "New inquiry", contacted: "Contacted", interested: "Interested",
  follow_up: "Follow-up", registered: "Registered", lost: "Lost",
};
const statusColors: Record<string, string> = {
  new: "bg-sky-50 text-sky-700 ring-sky-100",
  contacted: "bg-cyan-50 text-cyan-700 ring-cyan-100",
  interested: "bg-blue-50 text-blue-700 ring-blue-100",
  follow_up: "bg-amber-50 text-amber-700 ring-amber-100",
  registered: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  lost: "bg-slate-100 text-slate-600 ring-slate-200",
};
const sourceTones = [
  "bg-blue-500", "bg-sky-500", "bg-emerald-500", "bg-amber-500",
  "bg-fuchsia-500", "bg-cyan-500",
];

type DashboardCache = { summary: DashboardSummary | null; leads: Lead[]; followups: FollowUp[]; sources: LeadSource[] };
let dashboardCache: DashboardCache = { summary: null, leads: [], followups: [], sources: [] };

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(value));
}
function initials(name: string) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}
function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

function MetricCard({ label, value, note, icon: Icon, accent, href }: {
  label: string; value: string | number; note: string; icon: typeof Users;
  accent: string; href: string;
}) {
  return (
    <Link href={href} className="group surface block p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-950/[.05]">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-semibold tracking-wide text-slate-500">{label}</span>
        <span className={`grid size-10 place-items-center rounded-xl ${accent}`}><Icon size={18}/></span>
      </div>
      <div className="mt-3 flex items-end justify-between gap-2">
        <span className="text-[30px] font-bold leading-none tracking-[-1.5px] text-[#202341] tabular-nums">{value}</span>
        <ArrowUpRight size={16} className="mb-1 text-slate-300 transition-colors group-hover:text-blue-600"/>
      </div>
      <p className="mt-3 text-[10px] leading-4 text-slate-400">{note}</p>
    </Link>
  );
}

function SectionHeading({ title, description, href, action }: {
  title: string; description: string; href?: string; action?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div><h2 className="text-[13px] font-bold tracking-tight text-[#202341]">{title}</h2><p className="mt-1 text-[10px] text-slate-400">{description}</p></div>
      {href && <Link href={href} className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold text-blue-700 transition-colors hover:text-blue-900">{action ?? "View all"}<ArrowRight size={13}/></Link>}
    </div>
  );
}

function DashboardSkeleton() {
  return <div className="space-y-5 animate-pulse">
    <div className="h-36 rounded-2xl bg-slate-200/70"/>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[1,2,3,4].map((item) => <div key={item} className="h-32 rounded-2xl bg-slate-200/70"/>)}</div>
    <div className="grid gap-5 xl:grid-cols-2"><div className="h-64 rounded-2xl bg-slate-200/70"/><div className="h-64 rounded-2xl bg-slate-200/70"/></div>
  </div>;
}

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(() => dashboardCache.summary);
  const [leads, setLeads] = useState<Lead[]>(() => dashboardCache.leads);
  const [followups, setFollowups] = useState<FollowUp[]>(() => dashboardCache.followups);
  const [sources, setSources] = useState<LeadSource[]>(() => dashboardCache.sources);
  const [loading, setLoading] = useState(() => dashboardCache.summary === null);
  const [refreshing, setRefreshing] = useState(() => dashboardCache.summary !== null);
  const [error, setError] = useState("");

  const load = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true); else setLoading(true);
    setError("");
    try {
      const [nextSummary, nextLeads, nextFollowups, nextSources] = await Promise.all([
        apiFetch<DashboardSummary>("/analytics/summary"),
        apiFetch<Lead[]>("/leads?limit=6"),
        apiFetch<FollowUp[]>("/followups?completed=false&limit=5"),
        apiFetch<LeadSource[]>("/analytics/lead-sources"),
      ]);
      dashboardCache = { summary: nextSummary, leads: nextLeads, followups: nextFollowups, sources: nextSources };
      setSummary(nextSummary);
      setLeads(nextLeads);
      setFollowups(nextFollowups);
      setSources(nextSources);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load dashboard data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const pipeline = summary ? [
    { label: "New inquiries", count: summary.new_leads, color: "bg-sky-500", tint: "bg-sky-50 text-sky-700" },
    { label: "In progress", count: Math.max(0, summary.active_leads - summary.new_leads), color: "bg-blue-500", tint: "bg-blue-50 text-blue-700" },
    { label: "Registered", count: summary.registered_leads, color: "bg-emerald-500", tint: "bg-emerald-50 text-emerald-700" },
    { label: "Lost", count: summary.lost_leads, color: "bg-slate-400", tint: "bg-slate-100 text-slate-600" },
  ] : [];
  const maxSource = Math.max(...sources.map((source) => source.count), 1);
  const overdueCount = followups.filter((item) => new Date(item.due_at) < new Date()).length;

  return (
    <div className="space-y-6">
      <section className="relative isolate overflow-hidden rounded-2xl bg-[linear-gradient(115deg,#102447_0%,#174a87_58%,#2368b5_100%)] p-5 text-white shadow-xl shadow-blue-950/10 sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-28 -z-10 size-80 rounded-full border border-white/10 shadow-[0_0_0_35px_rgba(255,255,255,.025),0_0_0_75px_rgba(255,255,255,.02)]"/>
        <div className="pointer-events-none absolute -bottom-32 right-[28%] -z-10 size-56 rounded-full bg-cyan-300/10 blur-3xl"/>
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[.08] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[.15em] text-blue-100"><Sparkles size={12}/> Workspace overview</div>
            <h1 className="mt-4 text-[26px] font-bold tracking-[-1.1px] sm:text-[32px]">{greeting()}.</h1>
            <p className="mt-2 max-w-lg text-[12px] leading-6 text-blue-100/80">Here’s the latest picture of your admissions. Keep every conversation moving toward an enrollment.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/leads" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-white px-4 text-[11px] font-bold text-blue-800 shadow-lg shadow-blue-950/10 transition-all hover:-translate-y-0.5 hover:bg-blue-50"><Plus size={15}/> Add a lead</Link>
            <Link href="/followups" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 text-[11px] font-semibold text-white transition-colors hover:bg-white/15"><CalendarClock size={15}/> Follow-ups</Link>
          </div>
        </div>
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-4 text-[10px] text-blue-100/75">
          <span className="inline-flex items-center gap-2"><span className="size-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,.8)]"/> Your workspace is up to date</span>
          <span className="hidden text-white/20 sm:inline">•</span>
          <span>One place for every inquiry and next step</span>
          <button onClick={() => void load(true)} disabled={refreshing} className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-blue-100 transition-colors hover:bg-white/10 disabled:opacity-60"><RefreshCw size={12} className={refreshing ? "animate-spin" : ""}/> Refresh data</button>
        </div>
      </section>

      {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[11px] text-rose-700"><span>{error}</span><button onClick={() => void load()} className="font-bold underline underline-offset-2">Try again</button></div>}

      {loading ? <DashboardSkeleton/> : summary ? <>
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Total inquiries" value={summary.total_leads} note="Every prospective student in this workspace" icon={Users} accent="bg-sky-50 text-sky-600" href="/leads"/>
          <MetricCard label="New inquiries" value={summary.new_leads} note="Waiting for the first conversation" icon={UserRoundPlus} accent="bg-blue-50 text-blue-600" href="/leads"/>
          <MetricCard label="Registered students" value={summary.registered_leads} note={`${summary.conversion_rate}% inquiry-to-registration rate`} icon={GraduationCap} accent="bg-emerald-50 text-emerald-600" href="/analytics"/>
          <MetricCard label="Overdue follow-ups" value={summary.overdue_followups} note={`${summary.upcoming_followups} coming up in the next 7 days`} icon={CalendarClock} accent="bg-amber-50 text-amber-600" href="/followups"/>
        </section>

        <section className="grid gap-5 xl:grid-cols-[1.12fr_.88fr]">
          <div className="surface p-5 sm:p-6">
            <SectionHeading title="Admission pipeline" description="A snapshot of where inquiries stand right now." href="/leads" action="Open pipeline"/>
            <div className="mt-6 flex h-3 overflow-hidden rounded-full bg-slate-100">
              {pipeline.map((item) => <div key={item.label} className={`${item.color} transition-all duration-500`} style={{ width: `${summary.total_leads ? item.count / summary.total_leads * 100 : 0}%` }} title={`${item.label}: ${item.count}`}/>)}
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {pipeline.map((item) => {
                const percent = summary.total_leads ? Math.round(item.count / summary.total_leads * 100) : 0;
                return <div key={item.label} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 transition-colors hover:border-blue-100 hover:bg-blue-50/30">
                  <div className="flex min-w-0 items-center gap-3"><span className={`size-2.5 shrink-0 rounded-full ${item.color}`}/><div className="min-w-0"><p className="truncate text-[11px] font-semibold text-slate-700">{item.label}</p><p className="mt-1 text-[9px] text-slate-400">{percent}% of all inquiries</p></div></div>
                  <span className="text-xl font-bold tracking-tight text-[#252747] tabular-nums">{item.count}</span>
                </div>;
              })}
            </div>
          </div>

          <div className="surface p-5 sm:p-6">
            <SectionHeading title="Inquiry sources" description="Where your prospective students find you." href="/analytics" action="View analytics"/>
            {sources.length ? <div className="mt-6 space-y-4">{sources.slice(0, 6).map((item, index) => <div key={item.source}>
              <div className="mb-2 flex items-center justify-between gap-3 text-[11px]"><span className="flex min-w-0 items-center gap-2 font-medium capitalize text-slate-600"><span className={`size-2 rounded-full ${sourceTones[index % sourceTones.length]}`}/><span className="truncate">{item.source}</span></span><span className="font-bold tabular-nums text-slate-800">{item.count}</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${sourceTones[index % sourceTones.length]} transition-all duration-500`} style={{ width: `${item.count / maxSource * 100}%` }}/></div>
            </div>)}</div> : <div className="mt-6 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center"><BellRing className="mx-auto text-slate-300" size={22}/><p className="mt-2 text-[11px] font-semibold text-slate-700">No source data yet</p><p className="mt-1 text-[10px] text-slate-400">Record an inquiry source when adding a lead.</p><Link href="/leads" className="mt-3 inline-flex items-center gap-1 text-[10px] font-bold text-blue-700">Add an inquiry <ArrowRight size={12}/></Link></div>}
          </div>
        </section>

        <section className="grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
          <div className="surface overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-4 sm:px-6"><SectionHeading title="Recent inquiries" description="The latest prospective students added." href="/leads" action="View all leads"/></div>
            {leads.length ? <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-xs"><thead className="bg-slate-50/80 text-[9px] uppercase tracking-[.12em] text-slate-400"><tr><th className="px-5 py-3 font-bold">Prospective student</th><th className="px-3 py-3 font-bold">Source</th><th className="px-3 py-3 font-bold">Status</th><th className="px-5 py-3 font-bold">Added</th></tr></thead><tbody>{leads.map((lead) => <tr key={lead.id} className="table-row transition-colors hover:bg-blue-50/30"><td className="px-5 py-3.5"><div className="flex items-center gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-blue-100 to-sky-100 text-[9px] font-bold text-blue-700">{initials(lead.full_name)}</span><div className="min-w-0"><p className="truncate font-bold text-slate-800">{lead.full_name}</p><p className="mt-1 max-w-[190px] truncate text-[10px] text-slate-400">{lead.email || lead.phone || "No contact details"}</p></div></div></td><td className="px-3 py-3.5 capitalize text-slate-500">{lead.source || "—"}</td><td className="px-3 py-3.5"><span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[9px] font-bold ring-1 ring-inset ${statusColors[lead.status] ?? statusColors.new}`}>{statusLabels[lead.status] ?? lead.status}</span></td><td className="whitespace-nowrap px-5 py-3.5 text-[10px] text-slate-400">{formatDate(lead.created_at)}</td></tr>)}</tbody></table></div> : <div className="px-6 py-10 text-center"><span className="mx-auto grid size-11 place-items-center rounded-2xl bg-blue-50 text-blue-500"><Users size={20}/></span><p className="mt-3 text-[12px] font-bold text-slate-800">Your first inquiry starts here</p><p className="mt-1 text-[10px] text-slate-400">Add a prospective student and keep their admission journey organized.</p><Link href="/leads" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2.5 text-[10px] font-bold text-white transition-colors hover:bg-blue-700"><Plus size={13}/> Add first lead</Link></div>}
          </div>

          <div className="surface overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-4 sm:px-6"><SectionHeading title="Follow-up reminders" description="The next conversations your team needs to have." href="/followups" action="Manage"/></div>
            {followups.length ? <div className="divide-y divide-slate-100">{followups.map((item) => {
              const isOverdue = new Date(item.due_at) < new Date();
              return <div key={item.id} className="flex items-start gap-3 px-5 py-4 transition-colors hover:bg-slate-50/70 sm:px-6"><span className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl ${isOverdue ? "bg-amber-50 text-amber-600" : "bg-blue-50 text-blue-600"}`}>{isOverdue ? <CircleAlert size={16}/> : <CalendarClock size={16}/>}</span><div className="min-w-0 flex-1"><p className="truncate text-[11px] font-bold text-slate-800">{item.title}</p><p className="mt-1 text-[10px] text-slate-400">{formatDate(item.due_at)}</p></div><span className={`shrink-0 rounded-full px-2 py-1 text-[8px] font-bold ${isOverdue ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>{isOverdue ? "Overdue" : "Upcoming"}</span></div>;
            })}</div> : <div className="px-6 py-10 text-center"><span className="mx-auto grid size-11 place-items-center rounded-2xl bg-emerald-50 text-emerald-600"><CheckCircle2 size={21}/></span><p className="mt-3 text-[12px] font-bold text-slate-800">Nothing waiting on you</p><p className="mt-1 text-[10px] text-slate-400">Scheduled follow-ups will appear here.</p><Link href="/followups" className="mt-4 inline-flex items-center gap-1 text-[10px] font-bold text-blue-700">Schedule a follow-up <ArrowRight size={12}/></Link></div>}
            {followups.length > 0 && <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-3 sm:px-6"><span className="text-[9px] text-slate-400">{overdueCount} overdue · {followups.length - overdueCount} upcoming in this list</span><Link href="/followups" className="text-[9px] font-bold text-blue-700">See schedule</Link></div>}
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-3">
          <Link href="/leads" className="group flex items-center gap-3 rounded-xl border border-blue-100 bg-gradient-to-r from-blue-50 to-white p-4 transition-all hover:-translate-y-0.5 hover:shadow-md hover:shadow-blue-900/5"><span className="grid size-9 place-items-center rounded-xl bg-blue-100 text-blue-700"><UserRoundPlus size={17}/></span><span className="min-w-0 flex-1"><span className="block text-[11px] font-bold text-slate-800">Capture an inquiry</span><span className="mt-1 block text-[9px] text-slate-400">Add a prospective student</span></span><ArrowRight size={14} className="text-blue-400 transition-transform group-hover:translate-x-1"/></Link>
          <Link href="/courses" className="group flex items-center gap-3 rounded-xl border border-sky-100 bg-gradient-to-r from-sky-50 to-white p-4 transition-all hover:-translate-y-0.5 hover:shadow-md hover:shadow-sky-900/5"><span className="grid size-9 place-items-center rounded-xl bg-sky-100 text-sky-700"><BookOpen size={17}/></span><span className="min-w-0 flex-1"><span className="block text-[11px] font-bold text-slate-800">Manage courses</span><span className="mt-1 block text-[9px] text-slate-400">Keep your offerings current</span></span><ArrowRight size={14} className="text-sky-400 transition-transform group-hover:translate-x-1"/></Link>
          <Link href="/analytics" className="group flex items-center gap-3 rounded-xl border border-emerald-100 bg-gradient-to-r from-emerald-50 to-white p-4 transition-all hover:-translate-y-0.5 hover:shadow-md hover:shadow-emerald-900/5"><span className="grid size-9 place-items-center rounded-xl bg-emerald-100 text-emerald-700"><GraduationCap size={17}/></span><span className="min-w-0 flex-1"><span className="block text-[11px] font-bold text-slate-800">Explore performance</span><span className="mt-1 block text-[9px] text-slate-400">Understand your conversion</span></span><ArrowRight size={14} className="text-emerald-400 transition-transform group-hover:translate-x-1"/></Link>
        </section>
      </> : !error ? <div className="surface p-10 text-center text-[11px] text-slate-500">Dashboard data is not available yet.</div> : null}
    </div>
  );
}
