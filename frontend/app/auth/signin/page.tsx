import Link from "next/link";
import { GoogleSignInButton } from "@/components/AuthButtons";

export default function SignInPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f8faff] px-6 py-12">
      <div className="absolute inset-0 -z-0 bg-[radial-gradient(circle_at_12%_10%,rgba(186,230,253,0.4),transparent_30%),radial-gradient(circle_at_88%_90%,rgba(221,214,254,0.5),transparent_32%)]" />
      <section className="relative z-10 w-full max-w-md rounded-3xl border border-white/80 bg-white/90 p-8 shadow-[0_25px_80px_rgba(80,70,160,0.16)] backdrop-blur-xl sm:p-10">
        <Link href="/" className="flex items-center gap-3 text-sm font-bold text-slate-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-lg text-white shadow-[0_6px_18px_rgba(16,185,129,0.24)]">✦</span>
          EduSummarize<span className="text-emerald-600"> AI</span>
        </Link>
        <div className="mt-12">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-600">Welcome back</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">Continue your learning journey.</h1>
          <p className="mt-4 leading-7 text-slate-500">Sign in securely with Google to access your study space, progress, and personalized lecture tools.</p>
          <GoogleSignInButton className="mt-8 inline-flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-6 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-emerald-200 hover:bg-emerald-50" />
          <p className="mt-5 text-center text-xs leading-5 text-slate-400">By continuing, you agree to use EduSummarize AI for personal learning.</p>
        </div>
        <Link href="/" className="mt-10 block text-center text-sm font-semibold text-slate-500 transition hover:text-emerald-600">← Back to home</Link>
      </section>
    </main>
  );
}
