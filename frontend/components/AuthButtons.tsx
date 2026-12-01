"use client";

import { signIn } from "next-auth/react";

export function GoogleSignInButton({ className = "" }: { className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => signIn("google", { callbackUrl: "/dashboard" })}
    >
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs font-bold text-emerald-600 shadow-sm">
        G
      </span>
      Sign in with Google
    </button>
  );
}
