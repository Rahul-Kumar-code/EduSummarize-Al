"use client";

import { signOut } from "next-auth/react";

export function SignOutButton() {
  return (
    <button
      type="button"
      className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-white transition hover:border-rose-200 hover:bg-rose-500 cursor-pointer"
      onClick={() => signOut({ callbackUrl: "/" })}
    >
      Logout
    </button>
  );
}
