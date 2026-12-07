"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, GraduationCap, LoaderCircle } from "lucide-react";
import { useAuth } from "@/components/auth-provider";

export default function RegisterPage() {
  const { register, user, loading: sessionLoading } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ full_name: "", email: "", password: "", institute_name: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!sessionLoading && user) router.replace("/dashboard");
  }, [sessionLoading, user, router]);

  function update(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await register(form);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create your account.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_.95fr]">
      <section className="relative hidden overflow-hidden bg-[#172554] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3"><div className="grid size-11 place-items-center rounded-2xl bg-blue-600"><GraduationCap size={25}/></div><span className="text-lg font-bold tracking-tight">Your workspace</span></div>
        <div className="relative z-10 max-w-lg pb-12">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[.2em] text-blue-200">Built for education teams</p>
          <h1 className="text-5xl font-semibold leading-[1.12] tracking-tight">Turn more inquiries into enrollments.</h1>
          <p className="mt-6 max-w-md text-base leading-7 text-slate-300">Start with one organized place for every prospective student and every next step.</p>
        </div>
        <p className="text-xs text-slate-400">Your admission workflow, in one place.</p>
        <div className="absolute -right-24 -top-20 size-96 rounded-full border border-white/10"/>
        <div className="absolute -bottom-40 -left-20 size-[28rem] rounded-full bg-blue-600/20 blur-3xl"/>
      </section>
      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-[430px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden"><div className="grid size-10 place-items-center rounded-xl bg-blue-600 text-white"><GraduationCap/></div><span className="font-bold">Your workspace</span></div>
          <p className="text-sm font-semibold text-blue-600">GET STARTED</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">Create your academy workspace</h2>
          <p className="mt-2 text-sm text-slate-500">Set up your account. You can invite your team later.</p>
          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <label className="block text-sm font-medium text-slate-700">Your full name<input className="field mt-2" required minLength={2} value={form.full_name} onChange={(e) => update("full_name", e.target.value)} placeholder="Alex Morgan"/></label>
            <label className="block text-sm font-medium text-slate-700">Academy name<input className="field mt-2" required minLength={2} value={form.institute_name} onChange={(e) => update("institute_name", e.target.value)} placeholder="Bright Future Academy"/></label>
            <label className="block text-sm font-medium text-slate-700">Work email<input className="field mt-2" type="email" required value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="you@academy.com"/></label>
            <label className="block text-sm font-medium text-slate-700">Password<input className="field mt-2" type="password" required minLength={8} maxLength={128} value={form.password} onChange={(e) => update("password", e.target.value)} placeholder="At least 8 characters"/></label>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <button className="btn-primary w-full" type="submit" disabled={submitting}>{submitting ? <LoaderCircle className="animate-spin" size={17}/> : null}Create workspace<ArrowRight size={17}/></button>
          </form>
          <p className="mt-6 text-center text-sm text-slate-500">Already have an account? <Link className="font-semibold text-blue-600" href="/login">Sign in</Link></p>
        </div>
      </section>
    </main>
  );
}
