"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, Check, LoaderCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import type { Notification } from "@/lib/types";

export default function NotificationsPage() {
  const { institute } = useAuth();
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try { setItems(await apiFetch<Notification[]>("/notifications?limit=100")); }
    catch (err) { setError(err instanceof Error ? err.message : "Unable to load notifications."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load, institute?.institute_id]);

  async function markRead(item: Notification) {
    try {
      await apiFetch<Notification>(`/notifications/${item.id}/read`, { method: "PATCH" });
      setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, is_read: true } : entry));
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to update notification."); }
  }

  return <div className="space-y-6"><div><p className="text-xs font-semibold uppercase tracking-[.14em] text-blue-600">Workspace activity</p><h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">Notifications</h1><p className="mt-1 text-sm text-slate-500">Assignments and updates that need your attention.</p></div>
    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    <section className="surface overflow-hidden"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="font-semibold text-slate-900">Your notifications</h2><p className="mt-1 text-xs text-slate-500">{items.filter((item) => !item.is_read).length} unread</p></div><button className="btn-secondary" onClick={() => void load()}>Refresh</button></div>{loading ? <div className="flex justify-center p-12"><LoaderCircle className="animate-spin text-slate-400"/></div> : items.length ? <div className="divide-y divide-slate-100">{items.map((item) => <div key={item.id} className={`flex items-start gap-3 px-5 py-4 ${item.is_read ? "" : "bg-blue-50/40"}`}><div className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600"><Bell size={17}/></div><div className="min-w-0 flex-1"><p className="text-xs font-semibold text-slate-800">{item.title}</p><p className="mt-1 text-xs leading-5 text-slate-500">{item.body}</p><p className="mt-2 text-[10px] text-slate-400">{new Date(item.created_at).toLocaleString()}</p></div>{!item.is_read && <button onClick={() => void markRead(item)} className="inline-flex items-center gap-1 rounded-lg border border-blue-200 px-2.5 py-2 text-[10px] font-semibold text-blue-700 hover:bg-blue-50"><Check size={13}/>Mark read</button>}</div>)}</div> : <div className="p-12 text-center"><Bell className="mx-auto text-slate-300" size={28}/><p className="mt-3 text-sm font-semibold text-slate-800">No notifications yet</p><p className="mt-1 text-xs text-slate-500">Assignments and updates will appear here.</p></div>}</section>
  </div>;
}
