"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight, Check, Eye, EyeOff, LoaderCircle,
  LockKeyhole, Mail, Sparkles, UserRound, Building2,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";

const benefits = [
  "Keep every prospective student in one place",
  "Never lose track of the next follow-up",
  "See how inquiries become enrollments",
];

export default function RegisterPage() {
  const { register, user, loading: sessionLoading } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ full_name: "", email: "", password: "", institute_name: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (!sessionLoading && user) router.replace("/dashboard");
  }, [sessionLoading, user, router]);

  function update(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  const passwordChecks = [
    form.password.length >= 12,
    /[A-Z]/.test(form.password) && /[a-z]/.test(form.password),
    /[0-9]/.test(form.password),
  ];
  const strength = passwordChecks.filter(Boolean).length;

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
    <main className="auth-page min-h-screen">
      <section className="auth-story auth-story-register">
        <Link href="/login" className="auth-brand">
          <img src="https://imgs.search.brave.com/FdBothJwyMBhVtoiGNL4Uea-7Pw_3LOPos3e_cnm2cw/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly90My5m/dGNkbi5uZXQvanBn/LzAxLzQ0LzUwLzM2/LzM2MF9GXzE0NDUwMzY5N19lckZUZ0lX/YzhQbklvREliRTFr/UVJmZHdjdDJobTU0/Ry5qcGc" alt="Classpath logo" className="classpath-logo auth-logo" />
          <span>Classpath</span>
        </Link>

        <div className="auth-story-content">
          <div className="auth-eyebrow"><Sparkles size={14} /> BUILT FOR AMBITIOUS EDUCATION TEAMS</div>
          <h1>Make every inquiry<br />count.</h1>
          <p className="auth-story-copy">The clearer way to manage admissions, stay on top of follow-ups, and turn interest into enrollment.</p>
          <div className="auth-benefits">
            {benefits.map((benefit) => (
              <div key={benefit} className="auth-benefit"><span><Check size={14} /></span>{benefit}</div>
            ))}
          </div>
        </div>

        <div className="auth-preview" aria-label="Preview of an admissions pipeline">
          <div className="auth-preview-top"><div><span className="auth-preview-dot" /> ADMISSIONS OVERVIEW</div><span>THIS MONTH</span></div>
          <div className="auth-preview-metric"><strong>248</strong><span>New inquiries <b>↗ 18.6%</b></span></div>
          <div className="auth-preview-bars">
            {[42, 64, 48, 78, 58, 91, 70, 100, 76, 88, 61, 95].map((height, index) => <span key={index} style={{ height: height + "%" }} />)}
          </div>
          <div className="auth-preview-footer"><span><i className="preview-dot blue" /> New inquiries</span><span><i className="preview-dot mint" /> Enrollments</span><span>Live preview</span></div>
        </div>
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
        <div className="auth-form-wrap auth-form-wrap-register">
          <div className="auth-form-heading">
            <div className="auth-step">YOUR WORKSPACE <span>01 / 01</span></div>
            <h2>Create your account</h2>
            <p>Start organizing your admissions in minutes.</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            <label className="auth-label">Your name
              <span className="auth-input-wrap"><UserRound size={17} /><input autoComplete="name" required minLength={2} value={form.full_name} onChange={(e) => update("full_name", e.target.value)} placeholder="e.g. Alex Morgan" /></span>
            </label>
            <label className="auth-label">Academy or institute name
              <span className="auth-input-wrap"><Building2 size={17} /><input autoComplete="organization" required minLength={2} value={form.institute_name} onChange={(e) => update("institute_name", e.target.value)} placeholder="e.g. Bright Future Academy" /></span>
            </label>
            <label className="auth-label">Work email
              <span className="auth-input-wrap"><Mail size={17} /><input type="email" autoComplete="email" required value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="you@academy.com" /></span>
            </label>
            <label className="auth-label">Create a password
              <span className="auth-input-wrap"><LockKeyhole size={17} /><input type={showPassword ? "text" : "password"} autoComplete="new-password" required minLength={12} maxLength={128} value={form.password} onChange={(e) => update("password", e.target.value)} placeholder="At least 12 characters" /><button className="auth-reveal" type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span>
            </label>
            {form.password.length > 0 && <div className="password-strength"><div className="password-strength-bars">{[1,2,3].map((part) => <span key={part} className={strength >= part ? "filled" : ""} />)}</div><span>{strength === 3 ? "Good password" : strength === 2 ? "Getting stronger" : "Use 12+ characters, letters and a number"}</span></div>}
            {error && <p role="alert" className="auth-error">{error}</p>}
            <button className="auth-submit" type="submit" disabled={submitting}>{submitting ? <LoaderCircle className="animate-spin" size={18} /> : <>Create workspace <ArrowRight size={18} /></>}</button>
          </form>
          <div className="auth-terms">By creating an account, you agree to use this service responsibly. Your workspace starts private.</div>
          <p className="auth-switch">Already have an account? <Link href="/login">Sign in</Link></p>
        </div>
        <div className="auth-mobile-foot">Your admissions, thoughtfully organized.</div>
      </section>
    </main>
  );
}
