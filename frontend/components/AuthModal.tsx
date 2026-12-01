"use client";

import { useEffect, useState } from "react";
import { signIn, useSession } from "next-auth/react";

type AuthModalProps = {
  open: boolean;
  onClose: () => void;
};

export function AuthModal({ open, onClose }: AuthModalProps) {
  const { status } = useSession();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [loading, onClose, open]);

  useEffect(() => {
    if (status === "authenticated" && open) onClose();
  }, [onClose, open, status]);

  if (!open || status === "authenticated") return null;

  const closeModal = () => {
    if (loading) return;
    setLoading(false);
    setError("");
    onClose();
  };

  const continueWithGoogle = async () => {
    setLoading(true);
    setError("");

    try {
      const result = await signIn("google", {
        callbackUrl: "/dashboard",
        redirect: false,
      });

      if (!result || result.error || !result.url) {
        setError(
          result?.error === "Configuration" || result?.error === "CallbackRouteError"
            ? "Google sign-in is not configured. Add AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET to frontend/.env.local."
            : "We couldn’t start Google sign-in. Please try again.",
        );
        setLoading(false);
        return;
      }

      window.location.assign(result.url);
    } catch {
      setError("Something went wrong. Please try again in a moment.");
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeModal();
      }}
    >
      <section
        className="relative w-full max-w-md animate-[modal-in_180ms_ease-out] rounded-3xl border border-white/80 bg-white p-7 shadow-[0_24px_90px_rgba(15,23,42,0.25)] sm:p-9"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          onClick={closeModal}
          disabled={loading}
          aria-label="Close sign-in dialog"
        >
          ×
        </button>
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-lg text-white shadow-[0_6px_18px_rgba(16,185,129,0.24)]">✦</span>
          <span className="text-sm font-bold text-slate-900">EduSummarize<span className="text-emerald-600"> AI</span></span>
        </div>
        <div className="mt-9">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-600">Welcome back</p>
          <h2 id="auth-modal-title" className="mt-3 text-3xl font-bold tracking-tight text-slate-950">Continue your learning journey.</h2>
          <p className="mt-4 leading-7 text-slate-500">Sign in securely to access your study space, progress, and personalized lecture tools.</p>
          <button
            type="button"
            className="mt-8 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-6 text-sm font-semibold text-slate-700 shadow-sm transition-colors duration-200 ease-out hover:border-emerald-200 hover:bg-emerald-50 disabled:cursor-wait disabled:opacity-70"
            onClick={continueWithGoogle}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" aria-hidden="true" />
                Connecting to Google…
              </>
            ) : (
              <>
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs font-bold text-emerald-600 shadow-sm">G</span>
                Continue with Google
              </>
            )}
          </button>
          {error && <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-center text-sm text-rose-600" role="alert">{error}</p>}
          <p className="mt-5 text-center text-xs leading-5 text-slate-400">Your OAuth credentials stay securely on the server.</p>
        </div>
      </section>
    </div>
  );
}
