"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, GraduationCap, LoaderCircle } from "lucide-react";
import { useAuth } from "@/components/auth-provider";

export default function LoginPage() {
  const { login, user, loading: sessionLoading } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!sessionLoading && user) router.replace("/dashboard");
  }, [sessionLoading, user, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email, password);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_.95fr]">
      <section className="relative hidden overflow-hidden bg-[#172554] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3"><div className="grid size-11 place-items-center rounded-2xl bg-blue-600"><GraduationCap size={25}/></div><span className="text-lg font-bold tracking-tight">Your workspace</span></div>
        <div className="relative z-10 max-w-lg pb-12">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[.2em] text-blue-200">Admissions, organized</p>
          <h1 className="text-5xl font-semibold leading-[1.12] tracking-tight">Every inquiry deserves a follow-up.</h1>
          <p className="mt-6 max-w-md text-base leading-7 text-slate-300">Bring your academy's leads, admission team and follow-ups into one clear workspace.</p>
        </div>
        <p className="text-xs text-slate-400">A calmer way to manage admissions.</p>
        <div className="absolute -right-24 -top-20 size-96 rounded-full border border-white/10"/>
        <div className="absolute -bottom-40 -left-20 size-[28rem] rounded-full bg-blue-600/20 blur-3xl"/>
      </section>
      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-[410px]">
          <div className="mb-10 flex items-center gap-3 lg:hidden"><div className="grid size-10 place-items-center rounded-xl bg-blue-600 text-white"><GraduationCap/></div><span className="font-bold">Your workspace</span></div>
          <p className="text-sm font-semibold text-blue-600">WELCOME BACK</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">Sign in to your workspace</h2>
          <p className="mt-2 text-sm text-slate-500">Manage your inquiries and keep admissions moving.</p>
          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <label className="block text-sm font-medium text-slate-700">Email address<input className="field mt-2" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@academy.com"/></label>
            <label className="block text-sm font-medium text-slate-700">Password<input className="field mt-2" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password"/></label>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <button className="btn-primary w-full" type="submit" disabled={submitting}>{submitting ? <LoaderCircle className="animate-spin" size={17}/> : null}Sign in<ArrowRight size={17}/></button>
          </form>
          <p className="mt-7 text-center text-sm text-slate-500">New to Your workspace? <Link className="font-semibold text-blue-600 hover:text-blue-700" href="/register">Create an account</Link></p>
        </div>
      </section>
    </main>
  );
}
