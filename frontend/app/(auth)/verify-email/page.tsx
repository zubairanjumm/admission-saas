"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, LoaderCircle, Mail } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";

export default function VerifyEmailPage() {
  const router = useRouter();
  const { verifyEmail } = useAuth();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("email") || "";
    setEmail(value);
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await verifyEmail(email, code);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not verify this code.");
    } finally {
      setSubmitting(false);
    }
  }

  async function resendCode() {
    setError("");
    setNotice("");
    setResending(true);
    try {
      const result = await apiFetch<{ message: string }>("/auth/resend-verification", {
        method: "POST", auth: false, institute: false,
        body: JSON.stringify({ email }),
      });
      setNotice(result.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resend the code.");
    } finally {
      setResending(false);
    }
  }

  return (
    <main className="auth-page min-h-screen">
      <section className="auth-form-side" style={{ width: "100%", minHeight: "100vh" }}>
        <div className="auth-form-wrap" style={{ maxWidth: 440, margin: "auto" }}>
          <div className="auth-form-heading">
            <div className="auth-step"><Mail size={14} /> EMAIL VERIFICATION</div>
            <h2>Check your inbox</h2>
            <p>Enter the six-digit code we sent to {email || "your email address"}. It expires in 10 minutes.</p>
          </div>
          <form onSubmit={handleSubmit} className="auth-form">
            <label className="auth-label">Verification code
              <span className="auth-input-wrap">
                <input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  style={{ letterSpacing: "0.35em", fontSize: 22, textAlign: "center" }}
                />
              </span>
            </label>
            {error && <p role="alert" className="auth-error">{error}</p>}
            {notice && <p role="status" className="text-sm text-green-700">{notice}</p>}
            <button className="auth-submit" type="submit" disabled={submitting || code.length !== 6}>
              {submitting ? <LoaderCircle className="animate-spin" size={18} /> : <>Verify email <ArrowRight size={18} /></>}
            </button>
          </form>
          <button type="button" onClick={resendCode} disabled={resending || !email} className="auth-switch" style={{ background: "none", border: 0, cursor: "pointer", width: "100%" }}>
            {resending ? "Sending…" : "Didn't receive the code? Resend"}
          </button>
          <p className="auth-switch"><Link href="/register">Back to registration</Link></p>
          <div className="auth-secure-note"><CheckCircle2 size={14} /> Your email is verified once. Future sign-ins use your password.</div>
        </div>
      </section>
    </main>
  );
}
