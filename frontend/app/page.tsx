"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { AuthModal } from "@/components/AuthModal";
import { SignOutButton } from "@/components/SignOutButton";

const features = [
  {
    icon: "waveform",
    eyebrow: "Capture",
    title: "Smart transcription",
    description: "Turn every lecture into a searchable, easy-to-read transcript in minutes.",
    tone: "emerald",
  },
  {
    icon: "sparkles",
    eyebrow: "Understand",
    title: "Gemini summaries",
    description: "Get the key ideas, concepts, and takeaways without replaying the whole lecture.",
    tone: "teal",
  },
  {
    icon: "quiz",
    eyebrow: "Practice",
    title: "Practice quizzes",
    description: "Test your understanding with questions built from the material you just learned.",
    tone: "lime",
  },
  {
    icon: "cards",
    eyebrow: "Remember",
    title: "Study flashcards",
    description: "Review important topics with focused, topic-wise flashcards that stick.",
    tone: "mint",
  },
  {
    icon: "chart",
    eyebrow: "Improve",
    title: "Learning analytics",
    description: "See where you are strong and discover the topics that need more attention.",
    tone: "green",
  },
];

const steps = [
  { number: "01", title: "Upload your lecture", description: "Drop in an audio file or share a YouTube lecture." },
  { number: "02", title: "Let AI do the work", description: "We transform your lecture into focused study materials." },
  { number: "03", title: "Learn with clarity", description: "Review, practice, and improve with a plan made for you." },
];

function LogoMark() {
  return (
    <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 shadow-[0_6px_18px_rgba(16,185,129,0.24)]">
      <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M5 5.5h8.5a3.5 3.5 0 0 1 3.5 3.5v9.5H8.5A3.5 3.5 0 0 1 5 15V5.5Z" />
        <path d="M19 6.5v11.2a1.8 1.8 0 0 1-1.8 1.8H8.5M9 10h5M9 13h3.5" />
      </svg>
    </span>
  );
}

function FeatureIcon({ name }: { name: string }) {
  const common = {
    className: "h-5 w-5",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (name === "waveform") return <svg viewBox="0 0 24 24" {...common}><path d="M4 12h2l2-6 4 12 3-9 2 3h3" /></svg>;
  if (name === "sparkles") return <svg viewBox="0 0 24 24" {...common}><path d="m12 3 1.3 4.7L18 9l-4.7 1.3L12 15l-1.3-4.7L6 9l4.7-1.3L12 3ZM19 15l.7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15Z" /></svg>;
  if (name === "quiz") return <svg viewBox="0 0 24 24" {...common}><rect x="4" y="3" width="16" height="18" rx="3" /><path d="M8 8h8M8 12h2M14 12h2M8 16h2M14 16h2" /></svg>;
  if (name === "cards") return <svg viewBox="0 0 24 24" {...common}><rect x="5" y="4" width="14" height="16" rx="2" /><path d="M8 8h8M8 12h5M8 16h3" /></svg>;
  return <svg viewBox="0 0 24 24" {...common}><path d="M4 19V5M4 19h17" /><path d="m7 15 3-4 3 2 5-6" /><path d="M16 7h2v2" /></svg>;
}

function ArrowIcon() {
  return <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>;
}

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const { data: session, status } = useSession();
  const router = useRouter();

  const closeMenu = () => setMenuOpen(false);
  const openAuthOrDashboard = () => {
    if (status === "authenticated") {
      router.push("/dashboard");
      return;
    }
    setAuthOpen(true);
  };

  return (
    <main className="bg-[#f8faff] text-slate-900">
      <section className="hero-section hero-fullscreen relative pt-[72px]">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_8%_0%,rgba(186,230,253,0.35),transparent_30%),radial-gradient(circle_at_92%_0%,rgba(221,214,254,0.42),transparent_33%)]" />
        <nav className="fixed inset-x-0 top-0 z-50 border-b border-slate-200/60 bg-[#f8faff]/85 backdrop-blur-xl" aria-label="Main navigation">
          <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-6 lg:px-8">
            <a href="#" className="flex items-center gap-3" aria-label="EduSummarize AI home" onClick={closeMenu}>
              <LogoMark />
              <span className="text-[17px] font-bold tracking-tight text-slate-900">EduSummarize<span className="text-emerald-600"> AI</span></span>
            </a>
            <div className="hidden items-center gap-8 text-sm font-medium text-slate-500 md:flex">
              <a href="#features" className="nav-link">Features</a>
              <a href="#how-it-works" className="nav-link">How it works</a>
              <a href="#benefits" className="nav-link">Benefits</a>
              <a href="#testimonials" className="nav-link">Stories</a>
            </div>
            <div className="hidden items-center gap-3 md:flex">
              {session?.user ? <span className="max-w-32 truncate text-sm font-semibold text-slate-600">{session.user.name ?? "Learner"}</span> : <button type="button" onClick={openAuthOrDashboard} className="cursor-pointer px-3 py-2 text-sm font-semibold text-slate-600 transition hover:text-emerald-400">Sign in</button>}
              {session?.user ? <SignOutButton /> : <button type="button" onClick={openAuthOrDashboard} className="cursor-pointer rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-emerald-400 hover:to-teal-400">Get started</button>}
            </div>
            <button type="button" className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 md:hidden" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen}>
              <span className="flex flex-col gap-1.5"><span className={`block h-0.5 w-5 bg-current transition ${menuOpen ? "translate-y-2 rotate-45" : ""}`} /><span className={`block h-0.5 w-5 bg-current transition ${menuOpen ? "opacity-0" : ""}`} /><span className={`block h-0.5 w-5 bg-current transition ${menuOpen ? "-translate-y-2 -rotate-45" : ""}`} /></span>
            </button>
          </div>
          {menuOpen && (
            <div className="border-t border-slate-200/70 bg-white px-6 py-5 md:hidden">
              <div className="flex flex-col gap-1 text-sm font-semibold text-slate-600">
                <a href="#features" onClick={closeMenu} className="rounded-lg px-3 py-3 hover:bg-emerald-50 hover:text-emerald-700">Features</a>
                <a href="#how-it-works" onClick={closeMenu} className="rounded-lg px-3 py-3 hover:bg-emerald-50 hover:text-emerald-700">How it works</a>
                <a href="#benefits" onClick={closeMenu} className="rounded-lg px-3 py-3 hover:bg-emerald-50 hover:text-emerald-700">Benefits</a>
                <a href="#testimonials" onClick={closeMenu} className="rounded-lg px-3 py-3 hover:bg-emerald-50 hover:text-emerald-700">Stories</a>
                <button type="button" onClick={() => { closeMenu(); openAuthOrDashboard(); }} className="mt-2 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 px-3 py-3 text-center text-white">{session?.user ? "Open dashboard" : "Get started"}</button>
              </div>
            </div>
          )}
        </nav>

        <div className="hero-content mx-auto grid w-full max-w-7xl items-center gap-12 px-6 py-14 sm:py-16 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/80 px-3.5 py-2 text-xs font-semibold text-emerald-700 shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Your smarter way to study
            </div>
            <h1 className="text-5xl font-bold leading-[1.08] tracking-[-0.045em] text-slate-950 sm:text-6xl lg:text-[4.35rem]">Learn more.<span className="block bg-gradient-to-r from-emerald-400 via-teal-400 to-lime-300 bg-clip-text text-transparent">Remember better.</span></h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-slate-600 sm:text-xl">EduSummarize AI turns long lectures into clear summaries, smart quizzes, and personalized study tools—so you can focus on understanding, not taking notes.</p>
            <div id="get-started" className="mt-9 flex flex-col gap-3 sm:flex-row">
              <a href="#features" className="group inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-6 text-sm font-semibold text-white shadow-[0_10px_25px_rgba(16,185,129,0.2)] transition hover:-translate-y-0.5 hover:from-emerald-400 hover:to-teal-400">Get started free <ArrowIcon /></a>
              <button type="button" onClick={openAuthOrDashboard} className="inline-flex h-12 items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-6 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-emerald-200 hover:bg-emerald-50  cursor-pointer"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs font-bold text-emerald-600 shadow-sm">G</span> {session?.user ? "Open dashboard" : "Sign in with Google"}</button>
            </div>
            <p className="mt-4 text-xs text-slate-400">No credit card required · Built for curious learners</p>
          </div>

          <div className="relative mx-auto w-full max-w-[530px] lg:mt-4">
            <div className="absolute -left-8 top-8 h-40 w-40 rounded-full bg-teal-200/40 blur-3xl" />
            <div className="absolute -right-7 bottom-4 h-48 w-48 rounded-full bg-emerald-200/40 blur-3xl" />
            <div className="relative rounded-[1.7rem] border border-white/80 bg-white/85 p-2.5 shadow-[0_25px_70px_rgba(80,70,160,0.16)] backdrop-blur-sm">
              <div className="overflow-hidden rounded-[1.25rem] bg-slate-950">
                <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                  <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-rose-400" /><span className="h-2 w-2 rounded-full bg-amber-300" /><span className="h-2 w-2 rounded-full bg-emerald-400" /></div>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">My study space</span>
                </div>
                <div className="bg-gradient-to-br from-slate-950 via-emerald-950 to-teal-950 p-5 text-white sm:p-7">
                  <div className="flex items-start justify-between"><div><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-200">Today&apos;s focus</p><p className="mt-1.5 text-xl font-semibold">Biology · Cell structure</p></div><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-lg">✦</div></div>
                  <div className="mt-7 rounded-2xl border border-white/10 bg-white/[0.08] p-4"><div className="flex items-center justify-between text-xs text-emerald-100"><span>Learning progress</span><span className="font-semibold text-white">72%</span></div><div className="mt-3 h-2 rounded-full bg-white/10"><div className="h-2 w-[72%] rounded-full bg-gradient-to-r from-emerald-400 to-teal-300" /></div><div className="mt-5 grid grid-cols-3 gap-2.5 text-center"><div className="rounded-xl bg-white/[0.08] px-2 py-3"><p className="text-xl font-bold">12</p><p className="mt-1 text-[10px] text-emerald-100">Flashcards</p></div><div className="rounded-xl bg-white/[0.08] px-2 py-3"><p className="text-xl font-bold">8/10</p><p className="mt-1 text-[10px] text-emerald-100">Quiz score</p></div><div className="rounded-xl bg-white/[0.08] px-2 py-3"><p className="text-xl font-bold">4</p><p className="mt-1 text-[10px] text-emerald-100">Topics</p></div></div></div>
                  <div className="mt-4 flex items-center gap-3 rounded-2xl border border-emerald-300/10 bg-emerald-300/[0.08] p-3"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-400/20 text-emerald-300">✓</div><div><p className="text-xs font-semibold">You&apos;re on a roll</p><p className="text-[11px] text-emerald-100">Keep your 5-day learning streak going.</p></div></div>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-5 -left-8 hidden items-center gap-3 rounded-2xl border border-slate-100 bg-white p-3 shadow-xl sm:flex"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">↗</div><div><p className="text-xs font-bold text-slate-800">Strong progress</p><p className="text-[11px] text-slate-400">+18% this week</p></div></div>
          </div>
        </div>
      </section>

      <section id="features" className="border-y border-slate-200/70 bg-white px-0 py-14 sm:py-16 lg:py-20">
        <div className="mx-auto flex w-full max-w-7xl flex-col px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end"><div className="max-w-2xl"><p className="section-kicker">Everything you need to learn</p><h2 className="section-title">From lecture to learning, effortlessly.</h2></div><p className="max-w-sm text-sm leading-6 text-slate-500 md:pb-1">One calm, focused workspace for turning information into understanding.</p></div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:mt-10 lg:grid-cols-5">
            {features.map((feature) => (
              <article key={feature.title} className="group rounded-2xl border border-slate-200/80 bg-[#fcfdff] p-5 transition duration-300 hover:-translate-y-1 hover:border-violet-200 hover:bg-white hover:shadow-[0_16px_35px_rgba(79,70,229,0.09)]">
                <div className="flex items-start justify-between"><div className={`feature-icon feature-icon-${feature.tone}`}><FeatureIcon name={feature.icon} /></div><span className="feature-arrow text-slate-300 transition group-hover:translate-x-1 group-hover:text-violet-500">↗</span></div><p className="mt-5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">{feature.eyebrow}</p><h3 className="mt-2 text-[15px] font-bold text-slate-900">{feature.title}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{feature.description}</p><div className="mt-5 h-1 overflow-hidden rounded-full bg-slate-100"><div className={`feature-progress feature-progress-${feature.tone} h-full rounded-full`} /></div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="relative overflow-hidden py-14 sm:py-16 lg:py-20">
        <div className="absolute right-0 top-10 -z-10 h-72 w-72 rounded-full bg-emerald-100/40 blur-3xl" />
        <div className="mx-auto flex w-full max-w-7xl items-center px-6 lg:px-8"><div className="grid w-full gap-10 lg:grid-cols-[0.75fr_1.25fr] lg:items-center"><div><p className="section-kicker text-emerald-600">How it works</p><h2 className="section-title">Make every minute of study count.</h2><p className="mt-5 max-w-md leading-7 text-slate-600">Less busywork, more breakthroughs. EduSummarize gives you the structure to learn at your own pace.</p><div className="mt-7 flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700">3</span><span className="text-sm font-semibold text-slate-700">Simple steps from lecture to mastery</span></div></div><div className="workflow-grid grid gap-4 sm:grid-cols-3">{steps.map((step, index) => <div key={step.number} className="workflow-card relative rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-emerald-100 to-teal-100 text-sm font-bold text-emerald-700">{step.number}</span><h3 className="mt-6 text-base font-bold text-slate-900">{step.title}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{step.description}</p>{index < steps.length - 1 && <span className="workflow-connector absolute -right-3 top-1/2 z-10 hidden text-xl text-emerald-300 sm:block" aria-hidden="true">→</span>}</div>)}</div></div></div>
      </section>

      <section id="benefits" className="border-y border-slate-200/70 bg-slate-950 py-14 text-white sm:py-16 lg:py-20">
        <div className="mx-auto flex w-full max-w-7xl items-center px-6 lg:px-8"><div className="grid w-full gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-center"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-300">Built around your progress</p><h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">A better study habit, not another tab.</h2><p className="mt-5 max-w-md leading-7 text-slate-300">Stay focused with a simple learning loop that makes your effort visible and your next step obvious.</p><a href="#get-started" className="group mt-8 inline-flex items-center gap-2 text-sm font-bold text-white hover:text-sky-300">Start learning smarter <ArrowIcon /></a></div><div className="grid gap-3 sm:grid-cols-2"><div className="benefit-card rounded-2xl border border-white/10 bg-white/[0.06] p-5"><p className="text-3xl font-bold text-sky-300">1 place</p><p className="mt-2 text-sm leading-6 text-slate-300">for your transcript, notes, practice, and progress.</p><div className="mt-5 h-1 rounded-full bg-white/10"><div className="h-full w-4/5 rounded-full bg-sky-300" /></div></div><div className="benefit-card rounded-2xl border border-white/10 bg-white/[0.06] p-5"><p className="text-3xl font-bold text-violet-300">5 ways</p><p className="mt-2 text-sm leading-6 text-slate-300">to turn one lecture into meaningful study material.</p><div className="mt-5 flex gap-1"><span className="h-1.5 w-1/5 rounded-full bg-violet-300" /><span className="h-1.5 w-1/5 rounded-full bg-violet-300" /><span className="h-1.5 w-1/5 rounded-full bg-violet-300" /><span className="h-1.5 w-1/5 rounded-full bg-violet-300" /><span className="h-1.5 w-1/5 rounded-full bg-white/10" /></div></div><div className="benefit-card rounded-2xl border border-white/10 bg-white/[0.06] p-5 sm:col-span-2"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-3xl font-bold text-emerald-300">Clearer progress</p><p className="mt-2 text-sm leading-6 text-slate-300">Know what you understand, what you missed, and what to revisit next.</p></div><div className="flex items-end gap-1" aria-label="Progress trend"><span className="h-5 w-2 rounded-full bg-emerald-300/50" /><span className="h-8 w-2 rounded-full bg-emerald-300/65" /><span className="h-11 w-2 rounded-full bg-emerald-300/80" /><span className="h-14 w-2 rounded-full bg-emerald-300" /></div></div></div></div></div></div>
      </section>

      <section id="testimonials" className="border-b border-slate-200/70 bg-[#f8faff] py-14 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center"><p className="section-kicker">Made for focused learners</p><h2 className="section-title">A calmer way to keep moving forward.</h2><p className="mt-4 text-slate-500">The right structure makes it easier to turn good intentions into a study habit.</p></div>
          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {[["“I finally know what to review before an exam instead of rereading everything.”", "Maya R.", "Biology student"], ["“The workflow makes a long lecture feel like a clear, manageable study session.”", "Arjun K.", "Engineering student"], ["“Seeing my weak topics turned practice into a plan I could actually follow.”", "Sofia L.", "Medical student"]].map(([quote, name, role]) => <figure key={name} className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm"><div className="text-lime-400" aria-label="5 out of 5 stars">★★★★★</div><blockquote className="mt-4 text-sm leading-7 text-slate-600">{quote}</blockquote><figcaption className="mt-6 flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-xs font-bold text-white">{name[0]}</span><span><strong className="block text-sm text-slate-900">{name}</strong><span className="text-xs text-slate-400">{role}</span></span></figcaption></figure>)}
          </div>
        </div>
      </section>

      <section className="px-6 py-12 sm:py-14 lg:px-8 lg:py-16"><div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-8 rounded-[1.75rem] bg-gradient-to-r from-emerald-500 via-teal-600 to-green-600 px-8 py-11 text-center text-white shadow-[0_20px_60px_rgba(16,185,129,0.2)] sm:px-14 lg:flex-row lg:text-left"><div><h2 className="text-3xl font-bold tracking-tight">Your next breakthrough starts here.</h2><p className="mt-2 text-emerald-100">Turn your lectures into momentum.</p></div><a href="#get-started" className="group inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-white px-6 text-sm font-bold text-emerald-700 transition hover:bg-emerald-50">Get started free <ArrowIcon /></a></div></section>

      <footer className="border-t border-slate-200/70 bg-white"><div className="mx-auto max-w-7xl px-6 py-10 lg:px-8"><div className="grid gap-9 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]"><div><a href="#" className="flex items-center gap-3"><LogoMark /><span className="text-sm font-bold text-slate-800">EduSummarize<span className="text-violet-600"> AI</span></span></a><p className="mt-4 max-w-xs text-sm leading-6 text-slate-500">Turn every lecture into a clearer path to understanding.</p></div><div><h2 className="footer-heading">Navigate</h2><div className="mt-4 flex flex-col gap-3 text-sm text-slate-500"><a href="#features" className="footer-link">Features</a><a href="#how-it-works" className="footer-link">How it works</a><a href="#benefits" className="footer-link">Benefits</a></div></div><div><h2 className="footer-heading">Resources</h2><div className="mt-4 flex flex-col gap-3 text-sm text-slate-500"><a href="#get-started" className="footer-link">Get started</a><a href="#features" className="footer-link">Study tools</a><a href="#benefits" className="footer-link">Learning insights</a></div></div><div><h2 className="footer-heading">Follow along</h2><div className="mt-4 flex gap-3"><a href="#" aria-label="Twitter" className="social-link">𝕏</a><a href="#" aria-label="LinkedIn" className="social-link">in</a><a href="#" aria-label="Instagram" className="social-link">◎</a></div></div></div><div className="mt-9 flex flex-col gap-3 border-t border-slate-200 pt-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between"><span>© 2025 EduSummarize AI. All rights reserved.</span><span>Learn smarter, every day.</span></div></div></footer>
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </main>
  );
}
