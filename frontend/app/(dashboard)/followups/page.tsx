"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { CalendarClock, CheckCircle2, CircleAlert, LoaderCircle, Plus } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import type { FollowUp, Lead, Member } from "@/lib/types";

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default function FollowUpsPage() {
  const { institute } = useAuth();
  const [items, setItems] = useState<FollowUp[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ lead_id: "", assigned_to_id: "", title: "", due_at: "", description: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [nextItems, nextLeads, nextMembers] = await Promise.all([
        apiFetch<FollowUp[]>("/followups?limit=100"),
        apiFetch<Lead[]>("/leads?limit=100"),
        apiFetch<Member[]>("/institutes/current/members"),
      ]);
      setItems(nextItems); setLeads(nextLeads); setMembers(nextMembers);
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to load follow-ups."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load, institute?.institute_id]);

  async function createFollowUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      await apiFetch<FollowUp>("/followups", { method: "POST", body: JSON.stringify({
        ...form, description: form.description || null, due_at: new Date(form.due_at).toISOString(),
      }) });
      setForm({ lead_id: "", assigned_to_id: "", title: "", due_at: "", description: "" });
      setShowForm(false); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to create follow-up."); }
    finally { setSaving(false); }
  }

  async function complete(item: FollowUp) {
    try { await apiFetch<FollowUp>(`/followups/${item.id}`, { method: "PATCH", body: JSON.stringify({ is_completed: true }) }); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : "Unable to complete follow-up."); }
  }

  const pending = items.filter((item) => !item.is_completed);
  const completed = items.filter((item) => item.is_completed);
  const overdue = pending.filter((item) => new Date(item.due_at) < new Date());

  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.14em] text-blue-600">Never miss the next step</p><h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">Follow-ups</h1><p className="mt-1 text-sm text-slate-500">Schedule and track every conversation with a prospective student.</p></div><button className="btn-primary" onClick={() => setShowForm((value) => !value)}><Plus size={16}/>{showForm ? "Close form" : "Schedule follow-up"}</button></div>
    <div className="grid gap-3 sm:grid-cols-3"><div className="surface p-4"><p className="text-xs text-slate-500">Pending</p><p className="mt-2 text-2xl font-semibold text-slate-900">{pending.length}</p></div><div className="surface p-4"><p className="text-xs text-slate-500">Overdue</p><p className="mt-2 text-2xl font-semibold text-amber-600">{overdue.length}</p></div><div className="surface p-4"><p className="text-xs text-slate-500">Completed</p><p className="mt-2 text-2xl font-semibold text-emerald-600">{completed.length}</p></div></div>
    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    {showForm && <form onSubmit={createFollowUp} className="surface grid gap-4 p-5 md:grid-cols-2"><div className="md:col-span-2"><h2 className="font-semibold text-slate-900">Schedule a follow-up</h2><p className="mt-1 text-xs text-slate-500">Choose the inquiry, responsible employee and due date.</p></div>
      <label className="text-xs font-semibold text-slate-600">Prospective student<select className="field mt-2" required value={form.lead_id} onChange={(e) => setForm({ ...form, lead_id: e.target.value })}><option value="">Select a lead</option>{leads.map((lead) => <option key={lead.id} value={lead.id}>{lead.full_name}</option>)}</select></label>
      <label className="text-xs font-semibold text-slate-600">Assign to<select className="field mt-2" required value={form.assigned_to_id} onChange={(e) => setForm({ ...form, assigned_to_id: e.target.value })}><option value="">Select a team member</option>{members.map((member) => <option key={member.user_id} value={member.user_id}>{member.full_name}</option>)}</select></label>
      <label className="text-xs font-semibold text-slate-600">Follow-up title<input className="field mt-2" required minLength={2} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Call about course fees"/></label>
      <label className="text-xs font-semibold text-slate-600">Due date and time<input className="field mt-2" type="datetime-local" required value={form.due_at} onChange={(e) => setForm({ ...form, due_at: e.target.value })}/></label>
      <label className="text-xs font-semibold text-slate-600 md:col-span-2">Notes<textarea className="field mt-2 min-h-20" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What should the employee discuss?"/></label>
      <div className="flex justify-end gap-2 md:col-span-2"><button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="btn-primary" disabled={saving || leads.length === 0 || members.length === 0}>{saving && <LoaderCircle size={15} className="animate-spin"/>}Save follow-up</button></div>
    </form>}
    {loading ? <div className="surface flex items-center justify-center gap-2 p-12 text-sm text-slate-500"><LoaderCircle size={17} className="animate-spin"/>Loading follow-ups…</div> : <div className="grid gap-5 xl:grid-cols-2">
      <section className="surface overflow-hidden"><div className="border-b border-slate-100 px-5 py-4"><h2 className="font-semibold text-slate-900">To do</h2><p className="mt-1 text-xs text-slate-500">Open follow-ups that still need action.</p></div>{pending.length ? <div className="divide-y divide-slate-100">{pending.map((item) => { const isOverdue = new Date(item.due_at) < new Date(); return <div key={item.id} className="flex items-start gap-3 px-5 py-4"><div className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl ${isOverdue ? "bg-amber-50 text-amber-600" : "bg-blue-50 text-blue-600"}`}>{isOverdue ? <CircleAlert size={17}/> : <CalendarClock size={17}/>}</div><div className="min-w-0 flex-1"><p className="text-xs font-semibold text-slate-800">{item.title}</p><p className="mt-1 text-[11px] text-slate-500">{leads.find((lead) => lead.id === item.lead_id)?.full_name || "Lead"} · {members.find((member) => member.user_id === item.assigned_to_id)?.full_name || "Team member"}</p><p className={`mt-1 text-[11px] font-medium ${isOverdue ? "text-amber-700" : "text-slate-400"}`}>{isOverdue ? "Overdue · " : ""}{formatDate(item.due_at)}</p></div><button onClick={() => void complete(item)} className="rounded-lg border border-emerald-200 px-2.5 py-2 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-50">Complete</button></div>; })}</div> : <div className="p-10 text-center text-xs text-slate-500">No pending follow-ups. You're all caught up.</div>}</section>
      <section className="surface overflow-hidden"><div className="border-b border-slate-100 px-5 py-4"><h2 className="font-semibold text-slate-900">Completed</h2><p className="mt-1 text-xs text-slate-500">Follow-ups your team has finished.</p></div>{completed.length ? <div className="divide-y divide-slate-100">{completed.map((item) => <div key={item.id} className="flex items-start gap-3 px-5 py-4"><div className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600"><CheckCircle2 size={17}/></div><div className="min-w-0"><p className="text-xs font-semibold text-slate-800">{item.title}</p><p className="mt-1 text-[11px] text-slate-500">{leads.find((lead) => lead.id === item.lead_id)?.full_name || "Lead"}</p><p className="mt-1 text-[11px] text-slate-400">Due {formatDate(item.due_at)}</p></div></div>)}</div> : <div className="p-10 text-center text-xs text-slate-500">Completed follow-ups will appear here.</div>}</section>
    </div>}
  </div>;
}
