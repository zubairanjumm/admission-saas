"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, Sparkles } from "lucide-react";
import { useAuth } from "@/components/auth-provider";

export default function LoginPage() {
  const { login, user, loading: sessionLoading } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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
    <main className="auth-page min-h-screen">
      <section className="auth-story auth-story-login">
        <Link href="/login" className="auth-brand">
          <img src="https://imgs.search.brave.com/FdBothJwyMBhVtoiGNL4Uea-7Pw_3LOPos3e_cnm2cw/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly90My5m/dGNkbi5uZXQvanBn/LzAxLzQ0LzUwLzM2/LzM2MF9GXzE0NDUwMzY5N19lckZUZ0lX/YzhQbklvREliRTFr/UVJmZHdjdDJobTU0/Ry5qcGc" alt="Classpath logo" className="classpath-logo auth-logo" />
          <span>Classpath</span>
        </Link>
        <div className="auth-story-content">
          <div className="auth-eyebrow"><Sparkles size={14} /> YOUR ADMISSIONS, IN SYNC</div>
          <h1>Good to have<br />you back.</h1>
          <p className="auth-story-copy">Pick up right where your team left off. Every lead, next step, and enrollment in one clear view.</p>
          <div className="auth-benefits">
            {["Know who needs a follow-up", "Keep your team moving together", "See progress without the spreadsheets"].map((item) => <div key={item} className="auth-benefit"><span><Check size={14} /></span>{item}</div>)}
          </div>
        </div>
        <div className="auth-quote-card"><span>“</span><p>Less chasing details. More time helping students take their next step.</p><small>THE CLASSPATH APPROACH</small></div>
        <div className="auth-story-foot">A more thoughtful way to run admissions.</div>
        <div className="auth-orb auth-orb-one" /><div className="auth-orb auth-orb-two" />
      </section>

      <section className="auth-form-side">
        <div className="auth-mobile-brand">
          <Link href="/login" className="auth-brand auth-brand-dark">
            <img src="https://imgs.search.brave.com/FdBothJwyMBhVtoiGNL4Uea-7Pw_3LOPos3e_cnm2cw/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly90My5m/dGNkbi5uZXQvanBn/LzAxLzQ0LzUwLzM2/LzM2MF9GXzE0NDUwMzY5N19lckZUZ0lX/YzhQbklvREliRTFr/UVJmZHdjdDJobTU0/Ry5qcGc" alt="Classpath logo" className="classpath-logo auth-logo" />
            <span>Classpath</span>
          </Link>
        </div>
        <div className="auth-form-wrap">
          <div className="auth-form-heading">
            <div className="auth-step">WELCOME BACK</div>
            <h2>Sign in to your workspace</h2>
            <p>Enter your details to continue.</p>
          </div>
          <form onSubmit={handleSubmit} className="auth-form auth-login-form">
            <label className="auth-label">Email address
              <span className="auth-input-wrap"><Mail size={17} /><input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@academy.com" /></span>
            </label>
            <label className="auth-label">Password
              <span className="auth-input-wrap"><LockKeyhole size={17} /><input type={showPassword ? "text" : "password"} autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" /><button className="auth-reveal" type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span>
            </label>
            {error && <p role="alert" className="auth-error">{error}</p>}
            <button className="auth-submit" type="submit" disabled={submitting}>{submitting ? <LoaderCircle className="animate-spin" size={18} /> : <>Sign in <ArrowRight size={18} /></>}</button>
          </form>
          <div className="auth-secure-note"><span><LockKeyhole size={13} /></span> Your workspace is private and secure.</div>
          <p className="auth-switch">New here? <Link href="/register">Create an account <ArrowRight size={14} /></Link></p>
        </div>
        <div className="auth-mobile-foot">Your admissions, thoughtfully organized.</div>
      </section>
    </main>
  );
}
