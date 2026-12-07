"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, CalendarClock, CheckCircle2, CircleAlert, Users, UserPlus, GraduationCap, LoaderCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { DashboardSummary, FollowUp, Lead, LeadSource } from "@/lib/types";

const statusLabels: Record<string, string> = {
  new: "New inquiry", contacted: "Contacted", interested: "Interested",
  follow_up: "Follow-up", registered: "Registered", lost: "Lost",
};
const statusColors: Record<string, string> = {
  new: "bg-blue-50 text-blue-700", contacted: "bg-cyan-50 text-cyan-700",
  interested: "bg-violet-50 text-violet-700", follow_up: "bg-amber-50 text-amber-700",
  registered: "bg-emerald-50 text-emerald-700", lost: "bg-slate-100 text-slate-600",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(value));
}

function StatCard({ label, value, detail, icon: Icon, tone }: { label: string; value: string | number; detail: string; icon: typeof Users; tone: string }) {
  return <div className="surface p-4 sm:p-5"><div className="flex items-start justify-between"><div><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{value}</p></div><div className={`grid size-10 place-items-center rounded-xl ${tone}`}><Icon size={19}/></div></div><p className="mt-3 text-[11px] text-slate-400">{detail}</p></div>;
}

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [followups, setFollowups] = useState<FollowUp[]>([]);
  const [sources, setSources] = useState<LeadSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<DashboardSummary>("/analytics/summary"),
      apiFetch<Lead[]>("/leads?limit=6"),
      apiFetch<FollowUp[]>("/followups?completed=false&limit=5"),
      apiFetch<LeadSource[]>("/analytics/lead-sources"),
    ]).then(([nextSummary, nextLeads, nextFollowups, nextSources]) => {
      if (!active) return;
      setSummary(nextSummary);
      setLeads(nextLeads);
      setFollowups(nextFollowups);
      setSources(nextSources);
    }).catch((err: unknown) => {
      if (active) setError(err instanceof Error ? err.message : "Unable to load dashboard data.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const pipeline = summary ? [
    ["New", summary.new_leads, "bg-blue-500"],
    ["In progress", summary.active_leads - summary.new_leads, "bg-violet-500"],
    ["Registered", summary.registered_leads, "bg-emerald-500"],
    ["Lost", summary.lost_leads, "bg-slate-400"],
  ] as const : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-xs font-semibold uppercase tracking-[.14em] text-blue-600">Workspace overview</p><h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">Good to see you.</h1><p className="mt-1 text-sm text-slate-500">Here's what's happening with your admissions.</p></div>
        <Link href="/leads" className="btn-primary">Add a lead <UserPlus size={16}/></Link>
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {loading && <div className="surface flex items-center gap-2 p-4 text-sm text-slate-500"><LoaderCircle size={16} className="animate-spin"/>Loading dashboard data…</div>}

      {summary && <>
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total inquiries" value={summary.total_leads} detail="All prospective students in your workspace" icon={Users} tone="bg-blue-50 text-blue-600"/>
          <StatCard label="New inquiries" value={summary.new_leads} detail="Waiting for the first contact" icon={UserPlus} tone="bg-violet-50 text-violet-600"/>
          <StatCard label="Registered students" value={summary.registered_leads} detail={`${summary.conversion_rate}% inquiry-to-registration rate`} icon={GraduationCap} tone="bg-emerald-50 text-emerald-600"/>
          <StatCard label="Overdue follow-ups" value={summary.overdue_followups} detail={`${summary.upcoming_followups} follow-ups due in the next 7 days`} icon={CalendarClock} tone="bg-amber-50 text-amber-600"/>
        </section>

        <section className="grid gap-5 xl:grid-cols-[1.25fr_.75fr]">
          <div className="surface p-5">
            <div className="flex items-center justify-between"><div><h2 className="font-semibold text-slate-900">Admission pipeline</h2><p className="mt-1 text-xs text-slate-500">See where prospective students are in the process.</p></div><Link href="/leads" className="text-xs font-semibold text-blue-600">View leads <ArrowRight className="ml-1 inline" size={13}/></Link></div>
            <div className="mt-6 space-y-4">
              {pipeline.map(([label, count, color]) => {
                const percent = summary.total_leads ? Math.round((count / summary.total_leads) * 100) : 0;
                return <div key={label}><div className="mb-2 flex items-center justify-between text-xs"><span className="font-medium text-slate-700">{label}</span><span className="tabular-nums text-slate-500">{count} <span className="text-slate-400">({percent}%)</span></span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${color}`} style={{ width: `${percent}%` }}/></div></div>;
              })}
            </div>
          </div>
          <div className="surface p-5">
            <h2 className="font-semibold text-slate-900">Where inquiries come from</h2><p className="mt-1 text-xs text-slate-500">Lead sources recorded by your team.</p>
            {sources.length ? <div className="mt-5 space-y-3">{sources.slice(0,6).map((item) => { const max = Math.max(...sources.map((source) => source.count), 1); return <div key={item.source}><div className="mb-1.5 flex justify-between text-xs"><span className="capitalize text-slate-600">{item.source}</span><span className="font-semibold tabular-nums text-slate-800">{item.count}</span></div><div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-blue-500" style={{ width: `${item.count / max * 100}%` }}/></div></div>; })}</div> : <div className="mt-6 rounded-lg bg-slate-50 p-4 text-xs text-slate-500">Source information will appear here as your team adds leads.</div>}
          </div>
        </section>

        <section className="grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
          <div className="surface overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="font-semibold text-slate-900">Recent inquiries</h2><p className="mt-1 text-xs text-slate-500">The latest prospective students added.</p></div><Link href="/leads" className="text-xs font-semibold text-blue-600">View all <ArrowRight className="ml-1 inline" size={13}/></Link></div>
            {leads.length ? <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-xs"><thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-400"><tr><th className="px-5 py-3 font-semibold">Student</th><th className="px-3 py-3 font-semibold">Source</th><th className="px-3 py-3 font-semibold">Status</th><th className="px-5 py-3 font-semibold">Added</th></tr></thead><tbody>{leads.map((lead) => <tr key={lead.id} className="table-row"><td className="px-5 py-3"><div className="font-semibold text-slate-800">{lead.full_name}</div><div className="mt-1 text-[11px] text-slate-400">{lead.email || lead.phone || "No contact details"}</div></td><td className="px-3 py-3 capitalize text-slate-500">{lead.source || "—"}</td><td className="px-3 py-3"><span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${statusColors[lead.status]}`}>{statusLabels[lead.status]}</span></td><td className="px-5 py-3 text-slate-500">{formatDate(lead.created_at)}</td></tr>)}</tbody></table></div> : <div className="p-8 text-center"><UserPlus className="mx-auto text-slate-300" size={25}/><p className="mt-2 text-sm font-medium text-slate-700">No inquiries yet</p><p className="mt-1 text-xs text-slate-500">Add your first prospective student to get started.</p><Link href="/leads" className="mt-4 inline-flex text-xs font-semibold text-blue-600">Add your first lead →</Link></div>}
          </div>
          <div className="surface overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-semibold text-slate-900">Upcoming follow-ups</h2><p className="mt-1 text-xs text-slate-500">Keep the next conversation on track.</p></div>
            {followups.length ? <div className="divide-y divide-slate-100">{followups.map((item) => <div key={item.id} className="flex gap-3 px-5 py-4"><div className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg ${new Date(item.due_at) < new Date() ? "bg-amber-50 text-amber-600" : "bg-blue-50 text-blue-600"}`}>{new Date(item.due_at) < new Date() ? <CircleAlert size={16}/> : <CalendarClock size={16}/>}</div><div className="min-w-0"><p className="truncate text-xs font-semibold text-slate-800">{item.title}</p><p className="mt-1 text-[11px] text-slate-500">{formatDate(item.due_at)}</p></div></div>)}</div> : <div className="p-8 text-center"><CheckCircle2 className="mx-auto text-slate-300" size={25}/><p className="mt-2 text-sm font-medium text-slate-700">You're all caught up</p><p className="mt-1 text-xs text-slate-500">Scheduled follow-ups will appear here.</p></div>}
            <Link href="/followups" className="block border-t border-slate-100 px-5 py-3 text-center text-xs font-semibold text-blue-600 hover:bg-slate-50">Manage follow-ups <ArrowRight className="ml-1 inline" size={13}/></Link>
          </div>
        </section>
      </>}
    </div>
  );
}
