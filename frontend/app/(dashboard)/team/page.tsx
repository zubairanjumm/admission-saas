"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { LoaderCircle, MailPlus, Shield, UserRound, UserX } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import type { Member } from "@/lib/types";

export default function TeamPage() {
  const { institute } = useAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"staff" | "admin">("staff");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const canManage = institute?.role === "owner" || institute?.role === "admin";

  const load = useCallback(async () => {
    setLoading(true);
    try { setMembers(await apiFetch<Member[]>("/institutes/current/members")); }
    catch (err) { setError(err instanceof Error ? err.message : "Unable to load team."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load, institute?.institute_id]);

  async function addMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      await apiFetch<Member>("/institutes/current/members", { method: "POST", body: JSON.stringify({ email, role }) });
      setEmail(""); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to add team member."); }
    finally { setSaving(false); }
  }

  async function removeMember(member: Member) {
    if (!window.confirm(`Remove ${member.full_name} from this workspace?`)) return;
    try { await apiFetch<void>(`/institutes/current/members/${member.user_id}`, { method: "DELETE" }); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : "Unable to remove team member."); }
  }

  return <div className="space-y-6">
    <div><p className="text-xs font-semibold uppercase tracking-[.14em] text-blue-600">People and permissions</p><h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">Team</h1><p className="mt-1 text-sm text-slate-500">See who works in this academy's admission workspace.</p></div>
    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    {canManage && <form onSubmit={addMember} className="surface p-5"><div className="flex items-center gap-2"><MailPlus className="text-blue-600" size={18}/><h2 className="font-semibold text-slate-900">Add a team member</h2></div><p className="mt-1 text-xs text-slate-500">The person must already have an AdmissionFlow account.</p><div className="mt-4 grid gap-3 sm:grid-cols-[1fr_180px_auto]"><input className="field" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="employee@example.com"/><select className="field" value={role} onChange={(e) => setRole(e.target.value as "staff" | "admin")}><option value="staff">Staff</option>{institute?.role === "owner" && <option value="admin">Admin</option>}</select><button className="btn-primary" disabled={saving}>{saving && <LoaderCircle size={15} className="animate-spin"/>}Add member</button></div></form>}
    <section className="surface overflow-hidden"><div className="border-b border-slate-100 px-5 py-4"><h2 className="font-semibold text-slate-900">Workspace members</h2><p className="mt-1 text-xs text-slate-500">{members.length} people have access to this workspace.</p></div>{loading ? <div className="flex justify-center p-10"><LoaderCircle className="animate-spin text-slate-400"/></div> : <div className="divide-y divide-slate-100">{members.map((member) => <div key={member.user_id} className="flex items-center justify-between gap-3 px-5 py-4"><div className="flex min-w-0 items-center gap-3"><div className="grid size-10 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-700"><UserRound size={18}/></div><div className="min-w-0"><p className="truncate text-xs font-semibold text-slate-800">{member.full_name}</p><p className="mt-1 truncate text-[11px] text-slate-400">{member.email}</p></div></div><div className="flex items-center gap-3"><span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold capitalize text-slate-600"><Shield size={11}/>{member.role}</span>{canManage && member.role !== "owner" && <button aria-label={`Remove ${member.full_name}`} onClick={() => void removeMember(member)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"><UserX size={15}/></button>}</div></div>)}</div>}</section>
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-800"><strong>Current invitation limitation:</strong> Email invitations are not implemented yet. For now, a team member needs an account before the owner can add them using their registered email address.</div>
  </div>;
}
