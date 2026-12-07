"use client";

import { useEffect, useState } from "react";
import { BarChart3, LoaderCircle, TrendingUp, Users, GraduationCap } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import type { CourseDemand, DashboardSummary, LeadSource } from "@/lib/types";

export default function AnalyticsPage() {
  const { institute } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [sources, setSources] = useState<LeadSource[]>([]);
  const [demand, setDemand] = useState<CourseDemand[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<DashboardSummary>("/analytics/summary"),
      apiFetch<LeadSource[]>("/analytics/lead-sources"),
      apiFetch<CourseDemand[]>("/analytics/course-demand"),
    ]).then(([s, l, c]) => { if (active) { setSummary(s); setSources(l); setDemand(c); } })
      .catch((err: unknown) => { if (active) setError(err instanceof Error ? err.message : "Unable to load analytics."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [institute?.institute_id]);

  const maxSource = Math.max(...sources.map((item) => item.count), 1);
  const maxDemand = Math.max(...demand.map((item) => item.inquiries), 1);

  return <div className="space-y-6">
    <div><p className="text-xs font-semibold uppercase tracking-[.14em] text-blue-600">Understand your admissions</p><h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">Analytics</h1><p className="mt-1 text-sm text-slate-500">See inquiry volume, enrollment conversion and course demand.</p></div>
    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    {loading ? <div className="surface flex items-center justify-center gap-2 p-12 text-sm text-slate-500"><LoaderCircle size={17} className="animate-spin"/>Loading analytics…</div> : summary && <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[[Users,"Total inquiries",summary.total_leads],[GraduationCap,"Registered",summary.registered_leads],[TrendingUp,"Conversion rate",`${summary.conversion_rate}%`],[BarChart3,"Lost inquiries",summary.lost_leads]].map(([Icon,label,value],index) => { const I = Icon as typeof Users; return <div key={String(label)} className="surface p-5"><div className="flex items-center justify-between"><span className="text-xs text-slate-500">{String(label)}</span><I size={18} className={index===2?"text-emerald-600":"text-blue-600"}/></div><p className="mt-3 text-2xl font-semibold text-slate-900">{String(value)}</p></div>; })}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="surface p-5"><h2 className="font-semibold text-slate-900">Inquiries by source</h2><p className="mt-1 text-xs text-slate-500">Which channels bring prospective students?</p>{sources.length ? <div className="mt-6 space-y-4">{sources.map((item) => <div key={item.source}><div className="mb-2 flex justify-between text-xs"><span className="capitalize text-slate-600">{item.source}</span><span className="font-semibold text-slate-800">{item.count}</span></div><div className="h-2.5 rounded-full bg-slate-100"><div className="h-2.5 rounded-full bg-blue-500" style={{ width: `${item.count / maxSource * 100}%` }}/></div></div>)}</div> : <p className="mt-6 text-xs text-slate-500">No source data yet.</p>}</section>
        <section className="surface p-5"><h2 className="font-semibold text-slate-900">Course demand</h2><p className="mt-1 text-xs text-slate-500">Inquiries linked to each course.</p>{demand.length ? <div className="mt-6 space-y-4">{demand.map((item) => <div key={item.course}><div className="mb-2 flex justify-between gap-3 text-xs"><span className="truncate text-slate-600">{item.course}</span><span className="font-semibold text-slate-800">{item.inquiries}</span></div><div className="h-2.5 rounded-full bg-slate-100"><div className="h-2.5 rounded-full bg-violet-500" style={{ width: `${item.inquiries / maxDemand * 100}%` }}/></div></div>)}</div> : <p className="mt-6 text-xs text-slate-500">Add courses and link them to leads to see demand.</p>}</section>
      </div>
      <p className="text-[11px] text-slate-400">These metrics are based on the records currently stored in this workspace. Conversion rate is registered leads divided by total leads.</p>
    </>}
  </div>;
}
