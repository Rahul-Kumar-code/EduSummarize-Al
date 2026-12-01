import { redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { auth } from "@/auth";
import { SignOutButton } from "@/components/SignOutButton";
import { DashboardWorkspace } from "@/components/DashboardWorkspace";

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/auth/signin");
  }

  const name = session.user.name ?? "Learner";
  const firstName = name.split(" ")[0];

  return (
    <main className="min-h-screen bg-[#f8faff]">
      <header className="border-b border-slate-200/70 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3 text-[17px] font-bold tracking-tight text-slate-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-lg text-white">✦</span>
            EduSummarize<span className="text-emerald-600"> AI</span>
          </Link>
          <div className="flex items-center gap-3">
            {session.user.image ? <Image src={session.user.image} alt="" width={36} height={36} className="h-9 w-9 rounded-full border border-slate-200" /> : <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700">{name.charAt(0)}</div>}
            <span className="hidden text-sm font-semibold text-slate-700 sm:block">{name}</span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-6 py-9 lg:px-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-600">Your study space</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight bg-gradient-to-r from-emerald-400 via-lime-400 to-lime-300 bg-clip-text text-transparent">Welcome back, {firstName}.</h1>
        <p className="mt-1 max-w-xl leading-7 text-slate-500">Your dashboard is ready. Upload a lecture to start building your next focused study session.</p>
        <DashboardWorkspace />
      </div>
    </main>
  );
}
