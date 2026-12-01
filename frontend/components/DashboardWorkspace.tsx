"use client";

import { DragEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type LectureRecord = {
  id: string;
  title: string;
  source: "Audio/video" | "YouTube";
  date: string;
  processing: "Completed" | "Failed";
  summary: "Completed" | "Pending";
  quiz: "Ready" | "Pending";
  score: number | null;
};

type Stage = "uploading" | "transcribing" | "summarizing" | "preparing" | "complete";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";
const STORAGE_KEY = "edusummarize-recent-lectures";
const allowedTypes = [".mp3", ".wav", ".mp4", ".m4a", ".webm"];

function isYouTubeUrl(value: string) {
  try {
    const url = new URL(value);
    return ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"].includes(url.hostname) &&
      (url.hostname === "youtu.be" ? url.pathname.length > 1 : Boolean(url.searchParams.get("v")) || url.pathname.startsWith("/shorts/"));
  } catch {
    return false;
  }
}

async function readError(response: Response) {
  try {
    const body = await response.json();
    return typeof body.detail === "string"
      ? body.detail
      : `Request failed with status ${response.status}.`;
  } catch {
    return `Request failed with status ${response.status}.`;
  }
}

export function DashboardWorkspace() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [mode, setMode] = useState<"file" | "youtube">("file");
  const [lectures, setLectures] = useState<LectureRecord[]>([]);
  const [stage, setStage] = useState<Stage | null>(null);
  const [processedLectureId, setProcessedLectureId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setLectures(parsed as LectureRecord[]);
        }
      }
    } catch {
      setLectures([]);
    }
  }, []);

  const persist = (next: LectureRecord[]) => {
    setLectures(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const chooseFile = (selected: File | undefined) => {
    if (!selected) return;
    const extension = `.${selected.name.split(".").pop()?.toLowerCase()}`;
    if (!allowedTypes.includes(extension)) {
      setError("Choose an MP3, WAV, MP4, M4A, or WEBM file.");
      return;
    }
    setError("");
    setFile(selected);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    chooseFile(event.dataTransfer.files[0]);
  };

  const request = async (path: string, init?: RequestInit) => {
    const url = `${API_URL}${path}`;
    try {
      const response = await fetch(url, init);
      if (!response.ok) {
        const message = await readError(response);
        console.error("[EduSummarize] Backend request failed", {
          url,
          status: response.status,
          response: message,
        });
        throw new Error(`${message} (${url})`);
      }
      return response.json();
    } catch (requestError) {
      if (requestError instanceof Error && requestError.message.includes(url)) {
        throw requestError;
      }
      console.error("[EduSummarize] Request could not reach the backend", {
        url,
        error: requestError,
      });
      throw new Error(`Could not connect to the backend at ${url}. Confirm FastAPI is running.`);
    }
  };

  const startProcessing = async () => {
    setError("");
    setProcessedLectureId(null);
    if (mode === "file" && !file) {
      setError("Select a lecture file before uploading.");
      return;
    }
    if (mode === "youtube" && !isYouTubeUrl(youtubeUrl)) {
      setError("Enter a valid public YouTube URL.");
      return;
    }

    let lectureId = "";
    let title = mode === "file" ? file?.name ?? "Uploaded lecture" : "YouTube lecture";
    try {
      setStage("uploading");
      if (mode === "file" && file) {
        const formData = new FormData();
        formData.append("file", file);
        const uploaded = await request("/lectures/upload", { method: "POST", body: formData });
        lectureId = uploaded.lecture_id;
        title = uploaded.filename ?? title;
      } else {
        const uploaded = await request("/lectures/youtube", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: youtubeUrl.trim() }),
        });
        lectureId = uploaded.lecture_id;
        title = uploaded.filename ?? title;
      }

      setStage("transcribing");
      await request(`/lectures/${lectureId}/transcribe`, { method: "POST" });
      setStage("summarizing");
      await request(`/lectures/${lectureId}/gemini-summary`, { method: "POST" });

      const record: LectureRecord = {
        id: lectureId,
        title,
        source: mode === "file" ? "Audio/video" : "YouTube",
        date: new Date().toISOString(),
        processing: "Completed",
        summary: "Completed",
        quiz: "Pending",
        score: null,
      };
      persist([record, ...lectures.filter((lecture) => lecture.id !== lectureId)].slice(0, 10));
      setProcessedLectureId(lectureId);
      setStage("complete");
      setFile(null);
      setYoutubeUrl("");
      if (fileInput.current) fileInput.current.value = "";
      router.push(`/lecture/${lectureId}`);
    } catch (requestError) {
      setStage(null);
      const message = requestError instanceof Error ? requestError.message : "Processing failed. Please try again.";
      console.error("[EduSummarize] Lecture processing failed", {
        lectureId,
        mode,
        error: requestError,
      });
      setError(message);
      if (lectureId) {
        const failedRecord: LectureRecord = {
          id: lectureId,
          title,
          source: mode === "file" ? "Audio/video" : "YouTube",
          date: new Date().toISOString(),
          processing: "Failed",
          summary: "Pending",
          quiz: "Pending",
          score: null,
        };
        persist([failedRecord, ...lectures].slice(0, 10));
      }
    }
  };

  const stats = useMemo(() => ({
    total: lectures.length,
    summaries: lectures.filter((lecture) => lecture.summary === "Completed").length,
    quizzes: lectures.filter((lecture) => lecture.quiz === "Ready").length,
    average: lectures.filter((lecture) => lecture.score !== null).length
      ? Math.round(lectures.filter((lecture) => lecture.score !== null).reduce((sum, lecture) => sum + (lecture.score ?? 0), 0) / lectures.filter((lecture) => lecture.score !== null).length)
      : 0,
  }), [lectures]);

  const stageLabel = stage === "uploading"
    ? mode === "youtube" ? "Downloading YouTube lecture…" : "Uploading lecture…"
    : stage === "transcribing" ? "Transcribing lecture audio…"
      : stage === "summarizing" ? "Creating Gemini summary…"
        : stage === "preparing" ? "Preparing study materials…"
          : stage === "complete" ? "Lecture workspace ready."
            : "";
  const isProcessing = stage !== null && stage !== "complete";
  const openFilePicker = () => {
    setMode("file");
    fileInput.current?.click();
  };

  return (
    <div className="mt-6 space-y-8">
      <div className={`processing-wrapper ${isProcessing ? "processing-wrapper-active" : ""}`}>
        {isProcessing && <div className="processing-border-layer" aria-hidden="true" />}
        <section className="processing-card rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-white">Create new study material</p><h2 className="mt-2 text-2xl font-bold tracking-tight bg-gradient-to-r from-blue-400 via-green-400 to-blue-300 bg-clip-text text-transparent">Turn a lecture into your study plan.</h2><p className="mt-2 text-sm leading-6 text-slate-500">Upload audio or video, or bring in a public YouTube lecture.</p></div>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700"><span className="text-emerald-500">✦ </span>AI-powered workflow</span>
        </div>
        <div className="mt-6 flex gap-2 rounded-xl bg-slate-100 p-1 text-sm font-semibold">
          <button type="button" onClick={() => { setMode("file"); setError(""); }} className={`flex-1 rounded-lg px-4 py-2.5 transition ${mode === "file" ? "bg-white text-emerald-400 shadow-sm" : "text-black"}`}>Upload file</button>
          <button type="button" onClick={() => { setMode("youtube"); setError(""); }} className={`flex-1 rounded-lg px-4 py-2.5 transition ${mode === "youtube" ? "bg-white text-emerald-400 shadow-sm" : "text-black"}`}>YouTube URL</button>
        </div>
        {mode === "file" ? (
          <div
            role="button"
            tabIndex={0}
            aria-label={file ? `Selected lecture: ${file.name}. Choose another file` : "Choose a lecture file"}
            onClick={() => fileInput.current?.click()}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                fileInput.current?.click();
              }
            }}
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`mt-5 cursor-pointer rounded-2xl border-1 border-dashed p-6 text-center transition focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 ${dragging || file ? "border-blue-400 bg-blue-200" : "border-slate-200 bg-slate-100 hover:border-blue-300 hover:bg-blue-50"}`}
          >
            <input ref={fileInput} type="file" accept={allowedTypes.join(",")} className="hidden" onChange={(event) => chooseFile(event.target.files?.[0])} />
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-xl text-blue-700">↑</div>
            <p className="mt-3 text-sm font-semibold text-black">{file ? file.name : "Drop your lecture here"}</p>
            <p className="mt-1 text-xs text-black">MP3, WAV, MP4, M4A, or WEBM</p>
            <button type="button" onClick={(event) => { event.stopPropagation(); fileInput.current?.click(); }} className="mt-4 cursor-pointer rounded-lg border border-blue-200 bg-white px-4 py-2 text-sm font-semibold text-blue-400 transition hover:bg-blue-50">{file ? "Choose another file" : "Browse files"}</button>
          </div>
        ) : (
          <div className="mt-5"><label htmlFor="youtube-url" className="text-sm font-semibold text-slate-700">Public YouTube URL</label><input id="youtube-url" value={youtubeUrl} onChange={(event) => setYoutubeUrl(event.target.value)} placeholder="https://www.youtube.com/watch?v=..." className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-black outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100" /></div>
        )}
        {error && <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600" role="alert">{error}</p>}
        {stage && <div className="mt-4 flex flex-col gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700 sm:flex-row sm:items-center sm:justify-between"><div>{stageLabel}</div>{stage === "complete" && processedLectureId && <Link href={`/lecture/${processedLectureId}`} className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 focus:ring-offset-emerald-50">Open Workspace<span aria-hidden="true" className="ml-1">→</span></Link>}</div>}
        <div className="mt-5 flex justify-end"><button type="button" onClick={startProcessing} disabled={Boolean(stage)} className="rounded-xl bg-gradient-to-r from-emerald-500 to-blue-500 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:from-emerald-400 hover:to-blue-400 disabled:cursor-wait disabled:opacity-60 cursor-pointer">{stage ? "Processing…" : "Upload and create materials"}</button></div>
        </section>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[["Total lectures", stats.total], ["Completed summaries", stats.summaries], ["Quizzes ready", stats.quizzes], ["Average score", `${stats.average}%`]].map(([label, value]) => <div key={label} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-bold text-slate-950">{value}</p><div className="mt-4 h-1 rounded-full bg-slate-100"><div className="h-full w-2/3 rounded-full bg-gradient-to-r from-emerald-400 to-teal-400" /></div></div>)}
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button type="button" onClick={openFilePicker} className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">↑</span><span className="text-sm font-bold text-slate-700">Upload Lecture</span></button>
        <button type="button" onClick={() => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" })} className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">▤</span><span className="text-sm font-bold text-slate-700">View Summaries</span></button>
        <button type="button" onClick={() => lectures[0] && window.open(`${API_URL}/lectures/${lectures[0].id}/analytics`, "_blank")} className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">✓</span><span className="text-sm font-bold text-slate-700">Practice Quiz</span></button>
        <Link href={lectures[0] ? `/lecture/${lectures[0].id}` : "#"} className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">▣</span><span className="text-sm font-bold text-slate-700">Flashcards</span></Link>
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm"><div className="flex items-center justify-between border-b border-slate-200/70 px-5 py-4 sm:px-6"><div><h2 className="text-lg font-bold text-slate-950">Recent lectures</h2><p className="mt-1 text-sm text-slate-500">Your latest generated study materials.</p></div></div>{lectures.length === 0 ? <div className="px-6 py-12 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-xl text-emerald-700">✦</div><h3 className="mt-4 text-base font-bold text-slate-900">Your study library is empty</h3><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">Upload your first lecture above and we’ll create a transcript, summary, quiz, and flashcards for you.</p><button type="button" onClick={openFilePicker} className="mt-5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:from-emerald-400 hover:to-teal-400 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2">Upload your first lecture</button></div> : <div className="divide-y divide-slate-200/70">{lectures.map((lecture) => <div key={lecture.id} className="grid gap-4 px-5 py-5 sm:grid-cols-[1.4fr_0.7fr_0.8fr_0.8fr_auto] sm:items-center sm:px-6"><div><p className="truncate text-sm font-bold text-slate-900">{lecture.title}</p><p className="mt-1 text-xs text-slate-400">{lecture.source} · {new Date(lecture.date).toLocaleDateString()}</p></div><span className="text-xs font-semibold text-emerald-600">{lecture.processing}</span><span className="text-xs text-slate-500">Summary: {lecture.summary}</span><span className="text-xs text-slate-500">Quiz: {lecture.quiz}</span><Link href={`/lecture/${lecture.id}`} aria-label={`View lecture workspace for ${lecture.title}`} className="rounded-lg border border-emerald-200 px-3 py-2 text-center text-xs font-bold text-emerald-700 transition hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2">Open Workspace</Link></div>)}</div>}</section>
    </div>
  );
}
