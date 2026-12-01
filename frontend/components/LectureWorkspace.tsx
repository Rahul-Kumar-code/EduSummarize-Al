"use client";

import Link from "next/link";
import { FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { SignOutButton } from "@/components/SignOutButton";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const STORAGE_KEY = "edusummarize-recent-lectures";

type Segment = { start: number; end: number; text: string };
type Summary = { title?: string; overview?: string; key_points?: string[]; keywords?: string[] };
type Question = { question: string; options: string[]; correct_answer: string; explanation: string; topic?: string; difficulty?: string };
type Flashcard = { question: string; answer: string; topic?: string; difficulty?: string };
type Analytics = { percentage: number; correct_answers: number; total_questions: number; strong_topics: string[]; topics_needing_revision: string[] };
type Lecture = { id?: string; title?: string; source?: string; date?: string };
type Tab = "overview" | "transcript" | "quiz" | "flashcards" | "analytics";
type Action = "quiz" | "flashcards" | "analytics" | "export" | null;

async function fetchJson(path: string, init?: RequestInit) {
  const response = await fetch(`${API_URL}${path}`, init);
  if (!response.ok) {
    let message = "Unable to load this lecture.";
    try {
      const body = await response.json();
      if (typeof body.detail === "string") message = body.detail;
    } catch { /* The status still provides a useful error state. */ }
    throw new Error(message);
  }
  return response.json();
}

async function loadOptional<T>(path: string) {
  try {
    return await fetchJson(path) as T;
  } catch {
    return null;
  }
}

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${Math.floor(seconds % 60).toString().padStart(2, "0")}`;
}

function EmptyState({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/60 p-8 text-center text-sm text-slate-400">{children}</div>;
}

export function LectureWorkspace({ lectureId }: { lectureId: string }) {
  const [lecture, setLecture] = useState<Lecture>({});
  const [transcript, setTranscript] = useState<{ duration?: number; segments?: Segment[]; text?: string }>({});
  const [summary, setSummary] = useState<Summary>({});
  const [questions, setQuestions] = useState<Question[]>([]);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [tab, setTab] = useState<Tab>("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [answers, setAnswers] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [quizMessage, setQuizMessage] = useState("");
  const [action, setAction] = useState<Action>(null);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [transcriptSearch, setTranscriptSearch] = useState("");
  const [activeSegment, setActiveSegment] = useState<number | null>(null);
  const [mediaError, setMediaError] = useState("");
  const mediaRef = useRef<HTMLMediaElement>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]") as Lecture[];
        const savedLecture = saved.find((item) => item.id === lectureId);
        const [transcriptData, summaryData] = await Promise.all([
          fetchJson(`/lectures/${lectureId}/transcript`),
          fetchJson(`/lectures/${lectureId}/gemini-summary`),
        ]);
        const [quizData, flashcardData, analyticsData] = await Promise.all([
          loadOptional<{ questions?: Question[] }>(`/lectures/${lectureId}/quiz`),
          loadOptional<{ flashcards?: Flashcard[] }>(`/lectures/${lectureId}/flashcards`),
          loadOptional<Analytics>(`/lectures/${lectureId}/analytics`),
        ]);
        if (!active) return;
        setLecture({ ...savedLecture, title: summaryData.title ?? savedLecture?.title });
        setTranscript(transcriptData.transcription ?? {});
        setSummary(summaryData);
        setQuestions(quizData?.questions ?? []);
        setFlashcards(flashcardData?.flashcards ?? []);
        setAnalytics(analyticsData);
        setAnswers(new Array((quizData?.questions ?? []).length).fill(""));
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Unable to load this lecture.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [lectureId]);

  const title = summary.title ?? lecture.title ?? "Untitled lecture";
  const filteredSegments = useMemo(() => {
    const query = transcriptSearch.trim().toLowerCase();
    return (transcript.segments ?? [])
      .map((segment, index) => ({ segment, index }))
      .filter(({ segment }) => !query || segment.text.toLowerCase().includes(query));
  }, [transcript.segments, transcriptSearch]);
  const segments = transcript.segments ?? [];
  const status = summary.title ? "Completed" : "Processing";
  const completion = useMemo(() => [Boolean(transcript.text), Boolean(summary.overview), questions.length > 0, flashcards.length > 0].filter(Boolean).length, [transcript.text, summary.overview, questions.length, flashcards.length]);

  async function generateQuiz() {
      setAction("quiz");
      setActionError("");
      setActionMessage("");
      try {
        const data = await fetchJson(`/lectures/${lectureId}/quiz`, { method: "POST" }) as { questions?: Question[] };
        setQuestions(data.questions ?? []);
        setAnswers(new Array((data.questions ?? []).length).fill(""));
        setTab("quiz");
        setActionMessage("Quiz generated successfully.");
      } catch (generationError) {
        setActionError(generationError instanceof Error ? generationError.message : "Unable to generate the quiz.");
      } finally {
        setAction(null);
      }
  }

  async function generateFlashcards() {
      setAction("flashcards");
      setActionError("");
      setActionMessage("");
      try {
        const data = await fetchJson(`/lectures/${lectureId}/flashcards`, { method: "POST" }) as { flashcards?: Flashcard[] };
        setFlashcards(data.flashcards ?? []);
        setTab("flashcards");
        setActionMessage("Flashcards generated successfully.");
      } catch (generationError) {
        setActionError(generationError instanceof Error ? generationError.message : "Unable to generate flashcards.");
      } finally {
        setAction(null);
      }
  }

  async function viewAnalytics() {
      setAction("analytics");
      setActionError("");
      setActionMessage("");
      try {
        setAnalytics(await fetchJson(`/lectures/${lectureId}/analytics`) as Analytics);
        setTab("analytics");
        setActionMessage("Analytics refreshed.");
      } catch (analyticsError) {
        setActionError(analyticsError instanceof Error ? analyticsError.message : "Analytics are not available yet.");
      } finally {
        setAction(null);
      }
  }

  async function exportPdf() {
      setAction("export");
      setActionError("");
      setActionMessage("");
      try {
        const response = await fetch(`${API_URL}/lectures/${lectureId}/export-pdf`);
        if (!response.ok) {
          let message = "Unable to export the PDF.";
          try {
            const body = await response.json();
            if (typeof body.detail === "string") message = body.detail;
          } catch { /* Preserve the clear fallback message for non-JSON errors. */ }
          throw new Error(message);
        }
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${lectureId}_lecture_export.pdf`;
        link.click();
        URL.revokeObjectURL(url);
        setActionMessage("PDF export downloaded.");
      } catch (exportError) {
        setActionError(exportError instanceof Error ? exportError.message : "Unable to export the PDF.");
      } finally {
        setAction(null);
      }
  }

  async function submitQuiz(event: FormEvent) {
    event.preventDefault();
    if (answers.some((answer) => !answer)) {
      setQuizMessage("Answer every question before submitting.");
      return;
    }

    setSubmitting(true);
    setQuizMessage("");
    try {
      const response = await fetch(`${API_URL}/lectures/${lectureId}/quiz/submit`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers }) });
      if (!response.ok) throw new Error("Quiz submission failed.");
      setAnalytics(await fetchJson(`/lectures/${lectureId}/analytics`));
      setQuizMessage("Quiz submitted. Your analytics are updated.");
      setTab("analytics");
    } catch (submitError) {
      setQuizMessage(submitError instanceof Error ? submitError.message : "Quiz submission failed.");
    } finally { setSubmitting(false); }
  }

  function selectTimestamp(segment: Segment, index: number) {
    const media = mediaRef.current;
    setActiveSegment(index);
    if (!media) return;
    media.currentTime = segment.start;
    void media.play().catch(() => {
      setMediaError("Playback is ready at this timestamp. Press play if your browser blocks autoplay.");
    });
  }

  function highlightText(text: string) {
    const query = transcriptSearch.trim();
    if (!query) return text;
    const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi"));
    return parts.map((part, index) => part.toLowerCase() === query.toLowerCase()
      ? <mark key={`${part}-${index}`} className="rounded bg-emerald-300 px-0.5 text-emerald-950">{part}</mark>
      : part);
  }

  if (loading) return <main className="min-h-screen bg-[#0b1220] px-6 py-16 text-slate-100"><div className="mx-auto max-w-7xl animate-pulse"><div className="h-4 w-32 rounded bg-slate-800" /><div className="mt-5 h-12 w-2/3 rounded bg-slate-800" /><div className="mt-10 h-64 rounded-3xl bg-slate-900" /></div></main>;
  if (error) return <main className="min-h-screen bg-[#0b1220] px-6 py-16 text-slate-100"><div className="mx-auto max-w-xl rounded-3xl border border-rose-400/30 bg-slate-900 p-8 text-center shadow-xl"><h1 className="text-xl font-bold">Lecture unavailable</h1><p className="mt-3 text-sm text-slate-400">{error}</p><Link href="/dashboard" className="mt-6 inline-flex rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-3 text-sm font-bold text-white transition hover:from-emerald-400 hover:to-teal-400">Back to dashboard</Link></div></main>;

  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "transcript", label: "Transcript" },
    { id: "quiz", label: "Quiz" },
    { id: "flashcards", label: "Flashcards" },
    { id: "analytics", label: "Analytics" },
  ];
  return <main className="min-h-screen bg-[#0b1220] text-slate-100">
    <header className="border-b border-slate-800/80 bg-[#0b1220]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-6 lg:px-8">
        <Link href="/dashboard" className="flex items-center gap-3 text-[17px] font-bold tracking-tight text-slate-100"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-lg text-white">✦</span>EduSummarize<span className="text-emerald-400"> AI</span></Link>
        <div className="flex items-center gap-3"><Link href="/dashboard" className="rounded-lg border border-slate-700 px-3 py-2 text-sm font-semibold text-slate-300 transition hover:border-emerald-400 hover:text-emerald-300">← Dashboard</Link><SignOutButton /></div>
      </div>
    </header>
    <div className="mx-auto max-w-7xl px-6 py-9 lg:px-8">
      <header className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-400">Lecture workspace</p><h1 className="mt-3 max-w-3xl bg-gradient-to-r from-emerald-300 via-teal-300 to-lime-300 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-5xl">{title}</h1><p className="mt-4 text-sm text-slate-400">{lecture.source ?? "Audio/video"} · {lecture.date ? new Date(lecture.date).toLocaleString() : "Recently processed"} · <span className="font-semibold text-emerald-400">{status}</span></p></div>
        <button type="button" onClick={exportPdf} disabled={action !== null} className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-3 text-center text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:from-emerald-400 hover:to-teal-400 disabled:cursor-wait disabled:opacity-60">{action === "export" ? "Exporting…" : "Export PDF"}</button>
      </header>
      <div className="mt-10 flex gap-1 overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/70 p-1">{tabs.map((item) => <button key={item.id} type="button" onClick={() => setTab(item.id)} className={`whitespace-nowrap rounded-xl px-4 py-3 text-sm font-semibold transition ${tab === item.id ? "bg-emerald-500 text-white shadow-sm" : "text-slate-400 hover:bg-slate-800 hover:text-slate-100"}`}>{item.label}</button>)}</div>
      <section className="mt-6 rounded-3xl border border-slate-800 bg-slate-900 p-5 shadow-sm sm:p-6" aria-label="Study material actions">
        <div className="flex flex-wrap items-center gap-3">
          {!questions.length && <button type="button" onClick={generateQuiz} disabled={action !== null} className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2.5 text-sm font-bold text-white transition hover:from-emerald-400 hover:to-teal-400 disabled:cursor-wait disabled:opacity-60">{action === "quiz" ? "Generating quiz…" : "Generate Quiz"}</button>}
          {!flashcards.length && <button type="button" onClick={generateFlashcards} disabled={action !== null} className="rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-2.5 text-sm font-bold text-slate-200 transition hover:border-emerald-400 hover:bg-slate-800 disabled:cursor-wait disabled:opacity-60">{action === "flashcards" ? "Generating flashcards…" : "Generate Flashcards"}</button>}
          <button type="button" onClick={viewAnalytics} disabled={action !== null} className="rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-2.5 text-sm font-bold text-slate-200 transition hover:border-emerald-400 hover:bg-slate-800 disabled:cursor-wait disabled:opacity-60">{action === "analytics" ? "Loading analytics…" : "View Analytics"}</button>
          <button type="button" onClick={exportPdf} disabled={action !== null} className="rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-2.5 text-sm font-bold text-slate-200 transition hover:border-emerald-400 hover:bg-slate-800 disabled:cursor-wait disabled:opacity-60">{action === "export" ? "Exporting…" : "Export PDF"}</button>
        </div>
        {actionMessage && <p className="mt-3 text-sm font-medium text-emerald-300" role="status">{actionMessage}</p>}
        {actionError && <p className="mt-3 rounded-xl border border-rose-400/30 bg-rose-950/40 px-3 py-2 text-sm text-rose-300" role="alert">{actionError}</p>}
      </section>
      <div className="mt-6">
        {tab === "overview" && <div className="grid gap-6 lg:grid-cols-[1.4fr_0.8fr]"><section className="rounded-3xl border border-slate-800 bg-slate-900 p-6 text-slate-100 shadow-sm sm:p-8"><p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-400">Gemini summary</p><h2 className="mt-3 text-2xl font-bold">{title}</h2>{summary.overview ? <p className="mt-4 leading-7 text-slate-400">{summary.overview}</p> : <EmptyState>Summary is not available yet.</EmptyState>}<h3 className="mt-8 text-lg font-bold">Key points</h3>{summary.key_points?.length ? <ul className="mt-4 space-y-3">{summary.key_points.map((point) => <li key={point} className="flex gap-3 text-sm leading-6 text-slate-400"><span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />{point}</li>)}</ul> : <div className="mt-4"><EmptyState>No key points found.</EmptyState></div>}</section><aside className="rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-sm"><p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-400">Study snapshot</p><div className="mt-5 grid grid-cols-2 gap-3">{[["Duration", transcript.duration ? `${Math.round(transcript.duration / 60)} min` : "—"], ["Sections", String(segments.length)], ["Materials", `${completion}/4`], ["Score", analytics ? `${analytics.percentage}%` : "—"]].map(([label, value]) => <div key={label} className="rounded-2xl border border-slate-800 bg-slate-950/50 p-4"><p className="text-xs text-slate-500">{label}</p><p className="mt-2 text-xl font-bold">{value}</p></div>)}</div><h3 className="mt-8 text-lg font-bold">Keywords</h3><div className="mt-4 flex flex-wrap gap-2">{summary.keywords?.length ? summary.keywords.map((keyword) => <span key={keyword} className="rounded-full bg-emerald-400/15 px-3 py-1.5 text-xs font-semibold text-emerald-300">{keyword}</span>) : <p className="text-sm text-slate-500">No keywords available.</p>}</div></aside></div>}
        {tab === "transcript" && <section className="rounded-3xl border border-slate-800 bg-slate-900 p-6 text-slate-100 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-400">Timestamped transcript</p><h2 className="mt-2 text-2xl font-bold">Lecture transcript</h2></div>
            <span className="text-sm text-slate-400">{transcript.duration ? formatTime(transcript.duration) : "Duration unavailable"}</span>
          </div>
          <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-950/50 p-4">
            <label htmlFor="transcript-search" className="text-sm font-bold text-slate-200">Search transcript</label>
            <input id="transcript-search" type="search" value={transcriptSearch} onChange={(event) => setTranscriptSearch(event.target.value)} placeholder="Find a phrase or topic..." className="mt-2 h-11 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20" />
            {transcriptSearch && <p className="mt-2 text-xs text-slate-500">{filteredSegments.length} matching segment{filteredSegments.length === 1 ? "" : "s"}</p>}
          </div>
          <div className="mt-5 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/50">
            <audio ref={(element) => { mediaRef.current = element; }} controls className="w-full" src={`${API_URL}/lectures/${lectureId}/media`} onError={() => setMediaError("Lecture media is not available. Timestamps can still be selected for reference.")} />
          </div>
          {mediaError && <p className="mt-3 text-sm text-amber-300" role="status">{mediaError}</p>}
          {segments.length ? filteredSegments.length ? <div className="mt-5 divide-y divide-slate-800">{filteredSegments.map(({ segment, index }) => <div key={`${segment.start}-${index}`} className={`flex gap-3 py-4 sm:gap-4 ${activeSegment === index ? "rounded-xl bg-emerald-400/10 px-3" : ""}`}><button type="button" onClick={() => selectTimestamp(segment, index)} className="w-14 shrink-0 self-start rounded-lg px-1 py-1 text-left font-mono text-xs font-bold text-emerald-400 transition hover:bg-emerald-400/10 focus:outline-none focus:ring-2 focus:ring-emerald-400" aria-label={`Play from ${formatTime(segment.start)}`}>{formatTime(segment.start)}</button><p className="text-sm leading-6 text-slate-400">{highlightText(segment.text)}</p></div>)}</div> : <div className="mt-5"><EmptyState>No transcript segments match “{transcriptSearch}”. Try a different search.</EmptyState></div> : <div className="mt-5"><EmptyState>{transcript.text ? "This transcript has no timestamp segments." : "Transcript is not available yet."}</EmptyState></div>}
        </section>}
        {tab === "quiz" && <section className="rounded-3xl border border-slate-800 bg-slate-900 p-6 text-slate-100 shadow-sm sm:p-8"><p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-400">Practice quiz</p><h2 className="mt-2 text-2xl font-bold">Check your understanding</h2>{questions.length ? <form onSubmit={submitQuiz} className="mt-6 space-y-6">{questions.map((question, index) => <fieldset key={question.question} className="rounded-2xl border border-slate-800 p-5"><legend className="px-2 text-sm font-bold">{index + 1}. {question.question}</legend><div className="mt-3 grid gap-2">{question.options.map((option) => <label key={option} className="flex cursor-pointer gap-3 rounded-xl border border-slate-800 p-3 text-sm text-slate-400 has-[:checked]:border-emerald-400 has-[:checked]:bg-emerald-400/10"><input type="radio" name={`question-${index}`} checked={answers[index] === option} onChange={() => setAnswers((current) => current.map((answer, answerIndex) => answerIndex === index ? option : answer))} />{option}</label>)}</div></fieldset>)}<button disabled={submitting} className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-3 text-sm font-bold text-white transition hover:from-emerald-400 hover:to-teal-400 disabled:opacity-60">{submitting ? "Submitting…" : "Submit quiz"}</button>{quizMessage && <p className="text-sm text-emerald-300" role="status">{quizMessage}</p>}</form> : <EmptyState>Quiz is not available yet.</EmptyState>}</section>}
        {tab === "flashcards" && <section className="rounded-3xl border border-slate-800 bg-slate-900 p-6 text-slate-100 shadow-sm sm:p-8"><p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-400">Review cards</p><h2 className="mt-2 text-2xl font-bold">Flashcards</h2>{flashcards.length ? <div className="mt-6 grid gap-4 md:grid-cols-2">{flashcards.map((card, index) => <article key={`${card.question}-${index}`} className="rounded-2xl border border-slate-800 bg-slate-950/50 p-5 transition hover:-translate-y-0.5 hover:border-emerald-400/60"><span className="text-xs font-bold text-emerald-400">CARD {index + 1} · {card.difficulty ?? "review"}</span><h3 className="mt-4 font-bold">{card.question}</h3><p className="mt-3 text-sm leading-6 text-slate-400">{card.answer}</p>{card.topic && <p className="mt-4 text-xs text-slate-500">{card.topic}</p>}</article>)}</div> : <EmptyState>Flashcards are not available yet.</EmptyState>}</section>}
        {tab === "analytics" && <section className="rounded-3xl border border-slate-800 bg-slate-900 p-6 text-slate-100 shadow-sm sm:p-8"><p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-400">Learning analytics</p><h2 className="mt-2 text-2xl font-bold">Your progress</h2>{analytics ? <><div className="mt-6 grid gap-4 sm:grid-cols-3">{[["Score", `${analytics.percentage}%`], ["Correct", `${analytics.correct_answers}/${analytics.total_questions}`], ["Topics mastered", String(analytics.strong_topics.length)]].map(([label, value]) => <div key={label} className="rounded-2xl border border-slate-800 bg-slate-950/50 p-5"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-bold text-emerald-400">{value}</p></div>)}</div><div className="mt-8 grid gap-6 sm:grid-cols-2"><div><h3 className="font-bold">Strong topics</h3><p className="mt-3 text-sm text-slate-400">{analytics.strong_topics.join(", ") || "No strong topics yet."}</p></div><div><h3 className="font-bold">Review next</h3><p className="mt-3 text-sm text-slate-400">{analytics.topics_needing_revision.join(", ") || "Nothing flagged for review."}</p></div></div></> : <div className="mt-6"><EmptyState>Complete and submit the quiz to unlock analytics.</EmptyState></div>}</section>}
      </div>
    </div>
  </main>;
}
