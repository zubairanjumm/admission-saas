"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { BookOpen, LoaderCircle, Plus, Archive } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import type { Course } from "@/lib/types";

export default function CoursesPage() {
  const { institute } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", duration: "", fee_amount: "", fee_currency: "USD" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try { setCourses(await apiFetch<Course[]>("/courses")); }
    catch (err) { setError(err instanceof Error ? err.message : "Unable to load courses."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load, institute?.institute_id]);

  async function createCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      await apiFetch<Course>("/courses", { method: "POST", body: JSON.stringify({
        name: form.name, description: form.description || null, duration: form.duration || null,
        fee_amount: form.fee_amount ? Number(form.fee_amount) : null, fee_currency: form.fee_currency,
      }) });
      setForm({ name: "", description: "", duration: "", fee_amount: "", fee_currency: "USD" });
      setShowForm(false); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to create course."); }
    finally { setSaving(false); }
  }

  async function archiveCourse(course: Course) {
    if (!window.confirm(`Archive ${course.name}?`)) return;
    try { await apiFetch<void>(`/courses/${course.id}`, { method: "DELETE" }); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : "Unable to archive course."); }
  }

  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.14em] text-blue-600">Course catalogue</p><h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">Courses</h1><p className="mt-1 text-sm text-slate-500">Keep the courses your prospective students are interested in organized.</p></div><button className="btn-primary" onClick={() => setShowForm((value) => !value)}><Plus size={16}/>{showForm ? "Close form" : "Add course"}</button></div>
    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    {showForm && <form onSubmit={createCourse} className="surface grid gap-4 p-5 md:grid-cols-2"><div className="md:col-span-2"><h2 className="font-semibold text-slate-900">Create a course</h2><p className="mt-1 text-xs text-slate-500">Add a course that can be linked to admission inquiries.</p></div>
      <label className="text-xs font-semibold text-slate-600">Course name<input className="field mt-2" required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="English Language"/></label>
      <label className="text-xs font-semibold text-slate-600">Duration<input className="field mt-2" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} placeholder="12 weeks"/></label>
      <label className="text-xs font-semibold text-slate-600">Fee amount<input className="field mt-2" type="number" min="0" step="0.01" value={form.fee_amount} onChange={(e) => setForm({ ...form, fee_amount: e.target.value })} placeholder="250"/></label>
      <label className="text-xs font-semibold text-slate-600">Currency<input className="field mt-2 uppercase" minLength={3} maxLength={3} value={form.fee_currency} onChange={(e) => setForm({ ...form, fee_currency: e.target.value.toUpperCase() })}/></label>
      <label className="text-xs font-semibold text-slate-600 md:col-span-2">Description<textarea className="field mt-2 min-h-20" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What will students learn?"/></label>
      <div className="flex justify-end gap-2 md:col-span-2"><button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="btn-primary" disabled={saving}>{saving && <LoaderCircle size={15} className="animate-spin"/>}Save course</button></div>
    </form>}
    {loading ? <div className="surface flex items-center justify-center gap-2 p-12 text-sm text-slate-500"><LoaderCircle size={17} className="animate-spin"/>Loading courses…</div> : courses.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{courses.map((course) => <article key={course.id} className="surface p-5"><div className="flex items-start justify-between"><div className="grid size-10 place-items-center rounded-xl bg-blue-50 text-blue-600"><BookOpen size={19}/></div><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${course.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{course.is_active ? "Active" : "Archived"}</span></div><h2 className="mt-4 font-semibold text-slate-900">{course.name}</h2><p className="mt-1 min-h-9 text-xs leading-5 text-slate-500">{course.description || "No course description added."}</p><div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs"><span className="text-slate-500">{course.duration || "Duration not set"}</span><span className="font-semibold text-slate-800">{course.fee_amount === null ? "Fee not set" : `${course.fee_currency} ${course.fee_amount}`}</span></div>{course.is_active && <button onClick={() => void archiveCourse(course)} className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-red-600"><Archive size={14}/>Archive course</button>}</article>)}</div> : <div className="surface p-12 text-center"><BookOpen className="mx-auto text-slate-300" size={28}/><p className="mt-3 text-sm font-semibold text-slate-800">No courses yet</p><p className="mt-1 text-xs text-slate-500">Add the courses your academy offers.</p></div>}
  </div>;
}
