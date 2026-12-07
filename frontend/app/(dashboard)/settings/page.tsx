"use client";

import { FormEvent, useEffect, useState } from "react";
import { Building2, LoaderCircle, Save } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import type { Institute } from "@/lib/types";

export default function SettingsPage() {
  const { institute, selectInstitute } = useAuth();
  const [name, setName] = useState(institute?.name ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const canEdit = institute?.role === "owner" || institute?.role === "admin";

  useEffect(() => { setName(institute?.name ?? ""); }, [institute?.institute_id, institute?.name]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setMessage("");
    try {
      const updated = await apiFetch<Institute & { created_at: string }>("/institutes/current", {
        method: "PATCH", body: JSON.stringify({ name }),
      });
      selectInstitute(updated.institute_id);
      setMessage("Workspace name updated.");
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to update workspace."); }
    finally { setSaving(false); }
  }

  return <div className="space-y-6"><div><p className="text-xs font-semibold uppercase tracking-[.14em] text-blue-600">Workspace preferences</p><h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">Settings</h1><p className="mt-1 text-sm text-slate-500">Manage the basic details of your academy workspace.</p></div>
    <form onSubmit={save} className="surface max-w-2xl p-5"><div className="flex items-center gap-2"><Building2 className="text-blue-600" size={18}/><h2 className="font-semibold text-slate-900">Academy details</h2></div><p className="mt-1 text-xs text-slate-500">This name identifies your workspace to your team.</p><label className="mt-5 block text-xs font-semibold text-slate-600">Workspace name<input className="field mt-2" required minLength={2} maxLength={150} disabled={!canEdit} value={name} onChange={(e) => setName(e.target.value)}/></label><div className="mt-4"><p className="text-[11px] text-slate-400">Your role: <span className="font-semibold capitalize text-slate-600">{institute?.role}</span></p></div>{error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}{message && <p role="status" className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{message}</p>}{canEdit && <div className="mt-5 flex justify-end"><button className="btn-primary" disabled={saving}><Save size={15}/>{saving ? "Saving…" : "Save changes"}{saving && <LoaderCircle size={14} className="animate-spin"/>}</button></div>}</form>
    <div className="max-w-2xl rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-5 text-slate-500">Account security, password reset, subscription billing and email preferences will be added in later releases.</div>
  </div>;
}
