"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Plus, Search, Trash2, LoaderCircle, Users, Pencil, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import type { Course, Lead, LeadStatus, Member } from "@/lib/types";

const statuses: LeadStatus[] = ["new", "contacted", "interested", "follow_up", "registered", "lost"];
const labels: Record<LeadStatus, string> = { new: "New inquiry", contacted: "Contacted", interested: "Interested", follow_up: "Follow-up", registered: "Registered", lost: "Lost" };
const statusClass: Record<LeadStatus, string> = { new: "bg-blue-50 text-blue-700", contacted: "bg-cyan-50 text-cyan-700", interested: "bg-blue-50 text-blue-700", follow_up: "bg-amber-50 text-amber-700", registered: "bg-emerald-50 text-emerald-700", lost: "bg-slate-100 text-slate-600" };

export default function LeadsPage() {
  const { institute } = useAuth();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [editForm, setEditForm] = useState({ full_name: "", email: "", phone: "", course_id: "", source: "", assigned_to_id: "", status: "new" as LeadStatus, notes: "" });
  const [form, setForm] = useState({ full_name: "", email: "", phone: "", course_id: "", source: "", assigned_to_id: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ limit: "100" });
      if (search.trim()) query.set("search", search.trim());
      if (status) query.set("status", status);
      const nextLeads = await apiFetch<Lead[]>(`/leads?${query.toString()}`);
      setLeads(nextLeads);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load leads.");
    } finally { setLoading(false); }
  }, [search, status]);

  useEffect(() => { void load(); }, [load, institute?.institute_id]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiFetch<Course[]>("/courses?active_only=true"),
      apiFetch<Member[]>("/institutes/current/members"),
    ]).then(([nextCourses, nextMembers]) => {
      if (!cancelled) {
        setCourses(nextCourses);
        setMembers(nextMembers);
      }
    }).catch((err) => {
      if (!cancelled) setError(err instanceof Error ? err.message : "Unable to load workspace options.");
    });
    return () => { cancelled = true; };
  }, [institute?.institute_id]);

  async function createLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError("");
    try {
      await apiFetch<Lead>("/leads", { method: "POST", body: JSON.stringify({
        full_name: form.full_name, email: form.email || null, phone: form.phone || null,
        course_id: form.course_id || null, source: form.source || null,
        assigned_to_id: form.assigned_to_id || null,
      }) });
      setForm({ full_name: "", email: "", phone: "", course_id: "", source: "", assigned_to_id: "" });
      setShowForm(false);
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to create lead."); }
    finally { setSaving(false); }
  }

  function startEdit(lead: Lead) {
    setEditingLead(lead);
    setEditForm({
      full_name: lead.full_name, email: lead.email || "", phone: lead.phone || "",
      course_id: lead.course_id || "", source: lead.source || "",
      assigned_to_id: lead.assigned_to_id || "", status: lead.status, notes: lead.notes || "",
    });
    setShowForm(false);
  }

  async function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingLead) return;
    setSaving(true); setError("");
    try {
      await apiFetch<Lead>(`/leads/${editingLead.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          full_name: editForm.full_name, email: editForm.email || null,
          phone: editForm.phone || null, course_id: editForm.course_id || null,
          source: editForm.source || null, assigned_to_id: editForm.assigned_to_id || null,
          status: editForm.status, notes: editForm.notes || null,
        }),
      });
      setEditingLead(null);
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to update lead."); }
    finally { setSaving(false); }
  }

  async function changeStatus(leadId: string, nextStatus: LeadStatus) {
    try {
      await apiFetch<Lead>(`/leads/${leadId}`, { method: "PATCH", body: JSON.stringify({ status: nextStatus }) });
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to update lead."); }
  }

  async function deleteLead(leadId: string) {
    if (!window.confirm("Delete this lead? This cannot be undone.")) return;
    try { await apiFetch<void>(`/leads/${leadId}`, { method: "DELETE" }); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : "Unable to delete lead."); }
  }

  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.14em] text-blue-600">Admission pipeline</p><h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">Leads</h1><p className="mt-1 text-sm text-slate-500">Track every prospective student from inquiry to enrollment.</p></div><button className="btn-primary" onClick={() => setShowForm((value) => !value)}><Plus size={16}/>{showForm ? "Close form" : "Add lead"}</button></div>
    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    {showForm && <form onSubmit={createLead} className="surface grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3"><div className="md:col-span-2 xl:col-span-3"><h2 className="font-semibold text-slate-900">New admission inquiry</h2><p className="mt-1 text-xs text-slate-500">Add the details your team needs to follow up.</p></div>
      <label className="text-xs font-semibold text-slate-600">Student name<input className="field mt-2" required minLength={2} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Full name"/></label>
      <label className="text-xs font-semibold text-slate-600">Email<input className="field mt-2" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="student@example.com"/></label>
      <label className="text-xs font-semibold text-slate-600">Phone<input className="field mt-2" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1 555 0100"/></label>
      <label className="text-xs font-semibold text-slate-600">Interested course<select className="field mt-2" value={form.course_id} onChange={(e) => setForm({ ...form, course_id: e.target.value })}><option value="">Not selected</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}</select></label>
      <label className="text-xs font-semibold text-slate-600">Inquiry source<input className="field mt-2" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} placeholder="Instagram, WhatsApp, website…"/></label>
      <label className="text-xs font-semibold text-slate-600">Assign to<select className="field mt-2" value={form.assigned_to_id} onChange={(e) => setForm({ ...form, assigned_to_id: e.target.value })}><option value="">Unassigned</option>{members.map((member) => <option key={member.user_id} value={member.user_id}>{member.full_name}</option>)}</select></label>
      <div className="flex justify-end gap-2 md:col-span-2 xl:col-span-3"><button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="btn-primary" disabled={saving}>{saving && <LoaderCircle size={15} className="animate-spin"/>}Save lead</button></div>
    </form>}
    {editingLead && <form onSubmit={saveEdit} className="surface grid gap-4 border border-blue-100 p-5 shadow-sm md:grid-cols-2 xl:grid-cols-3">
      <div className="flex items-start justify-between md:col-span-2 xl:col-span-3"><div><h2 className="font-semibold text-slate-900">Edit lead</h2><p className="mt-1 text-xs text-slate-500">Update the inquiry details and save your changes.</p></div><button type="button" aria-label="Close edit form" onClick={() => setEditingLead(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={16}/></button></div>
      <label className="text-xs font-semibold text-slate-600">Student name<input className="field mt-2" required minLength={2} value={editForm.full_name} onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}/></label>
      <label className="text-xs font-semibold text-slate-600">Email<input className="field mt-2" type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}/></label>
      <label className="text-xs font-semibold text-slate-600">Phone<input className="field mt-2" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}/></label>
      <label className="text-xs font-semibold text-slate-600">Interested course<select className="field mt-2" value={editForm.course_id} onChange={(e) => setEditForm({ ...editForm, course_id: e.target.value })}><option value="">Not selected</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}</select></label>
      <label className="text-xs font-semibold text-slate-600">Inquiry source<input className="field mt-2" value={editForm.source} onChange={(e) => setEditForm({ ...editForm, source: e.target.value })}/></label>
      <label className="text-xs font-semibold text-slate-600">Assigned to<select className="field mt-2" value={editForm.assigned_to_id} onChange={(e) => setEditForm({ ...editForm, assigned_to_id: e.target.value })}><option value="">Unassigned</option>{members.map((member) => <option key={member.user_id} value={member.user_id}>{member.full_name}</option>)}</select></label>
      <label className="text-xs font-semibold text-slate-600">Status<select className="field mt-2" value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as LeadStatus })}>{statuses.map((value) => <option key={value} value={value}>{labels[value]}</option>)}</select></label>
      <label className="text-xs font-semibold text-slate-600 md:col-span-2">Notes<textarea className="field mt-2 min-h-20" value={editForm.notes} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} placeholder="Add context for your next conversation…"/></label>
      <div className="flex justify-end gap-2 md:col-span-2 xl:col-span-3"><button type="button" className="btn-secondary" onClick={() => setEditingLead(null)}>Cancel</button><button type="submit" className="btn-primary" disabled={saving}>{saving && <LoaderCircle size={15} className="animate-spin"/>}Save changes</button></div>
    </form>}
    <div className="surface overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center"><div className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input className="field pl-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, email or phone"/></div><select className="field sm:w-48" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{statuses.map((value) => <option key={value} value={value}>{labels[value]}</option>)}</select><button className="btn-secondary" onClick={() => void load()}>Refresh</button></div>
      {loading ? <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500"><LoaderCircle size={17} className="animate-spin"/>Loading leads…</div> : leads.length ? <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-400"><tr><th className="px-5 py-3">Prospective student</th><th className="px-3 py-3">Course</th><th className="px-3 py-3">Source</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Created</th><th className="px-5 py-3 text-right">Actions</th></tr></thead><tbody>{leads.map((lead) => <tr key={lead.id} className="table-row"><td className="px-5 py-3"><p className="font-semibold text-slate-800">{lead.full_name}</p><p className="mt-1 text-[11px] text-slate-400">{lead.email || lead.phone || "No contact details"}</p></td><td className="px-3 py-3 text-slate-600">{courses.find((course) => course.id === lead.course_id)?.name || "—"}</td><td className="px-3 py-3 capitalize text-slate-500">{lead.source || "—"}</td><td className="px-3 py-3"><select aria-label={`Status for ${lead.full_name}`} className={`rounded-full border-0 px-2 py-1 text-[10px] font-semibold outline-none ${statusClass[lead.status]}`} value={lead.status} onChange={(e) => void changeStatus(lead.id, e.target.value as LeadStatus)}>{statuses.map((value) => <option key={value} value={value}>{labels[value]}</option>)}</select></td><td className="px-3 py-3 text-slate-500">{new Date(lead.created_at).toLocaleDateString()}</td><td className="px-5 py-3"><div className="flex justify-end gap-1"><button aria-label={`Edit ${lead.full_name}`} title="Edit lead" onClick={() => startEdit(lead)} className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-700"><Pencil size={15}/></button><button aria-label={`Delete ${lead.full_name}`} title="Delete lead" onClick={() => void deleteLead(lead.id)} className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"><Trash2 size={15}/></button></div></td></tr>)}</tbody></table></div> : <div className="p-12 text-center"><Users size={28} className="mx-auto text-slate-300"/><p className="mt-3 text-sm font-semibold text-slate-800">No leads found</p><p className="mt-1 text-xs text-slate-500">Try another search or add your first inquiry.</p></div>}
      <div className="border-t border-slate-100 px-5 py-3 text-[11px] text-slate-400">Showing up to 100 leads. Use search and filters to narrow the list.</div>
    </div>
  </div>;
}
