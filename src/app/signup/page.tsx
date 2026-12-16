"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, type User } from "firebase/auth";
import { ArrowLeft, CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { RavelLogo } from "@/components/RavelLogo";
import {
  getFirebaseClientAuth,
  isFirebaseClientConfigured,
  resolveGoogleRedirectResult,
  signInWithGoogle,
} from "@/lib/firebase-client";
import {
  clearGuestWorkspace,
  getGuestActiveDocument,
  getGuestMessages,
} from "@/lib/guest-storage";

export default function SignUpPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [carryingOver, setCarryingOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [firebaseConfigured, setFirebaseConfigured] = useState(true);

  const completeSignInAndCarryOver = useCallback(
    async (user: User) => {
      setCarryingOver(true);
      setError(null);
      try {
        const guestDoc = getGuestActiveDocument();
        const guestMessages = getGuestMessages();

        if (guestDoc && guestDoc.chunks.length > 0) {
          const token = await user.getIdToken();
          const res = await fetch("/api/auth/carryover", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              title: guestDoc.title,
              pageCount: guestDoc.pageCount,
              chunks: guestDoc.chunks,
              messages: guestMessages,
            }),
          });

          if (res.ok) {
            const data = (await res.json()) as {
              document?: { id: string };
            };
            clearGuestWorkspace();
            if (typeof window !== "undefined") {
              window.sessionStorage.removeItem("ravel_guest_mode_entered");
            }
            if (data.document?.id) {
              router.replace(`/?doc=${encodeURIComponent(data.document.id)}`);
              return;
            }
          }
        }

        clearGuestWorkspace();
        router.replace("/");
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Signed in, but could not carry over your guest session."
        );
        setCarryingOver(false);
      }
    },
    [router]
  );

  useEffect(() => {
    const configured = isFirebaseClientConfigured();
    setFirebaseConfigured(configured);
    if (!configured) return;

    resolveGoogleRedirectResult().then((redirectUser) => {
      if (redirectUser) {
        completeSignInAndCarryOver(redirectUser);
      }
    });

    const auth = getFirebaseClientAuth();
    if (!auth) return;

    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) {
        completeSignInAndCarryOver(user);
      }
    });
    return () => unsub();
  }, [completeSignInAndCarryOver]);

  async function handleGoogleSignUp() {
    setLoading(true);
    setError(null);
    try {
      const user = await signInWithGoogle();
      if (user) {
        await completeSignInAndCarryOver(user);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Google Sign-In could not be completed."
      );
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh bg-[#0B0E14] text-[#F8FAFC] flex flex-col">
      <header className="w-full border-b border-[#1F2937] bg-[#0B0E14]/90 backdrop-blur">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 h-14 flex items-center justify-between">
          <RavelLogo />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Ravel
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-2xl border border-[#1F2937] bg-[#131822] p-6 sm:p-8 shadow-2xl">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#F8FAFC]">
            Create your Ravel account
          </h1>
          <p className="mt-2 text-sm text-[#94A3B8] leading-relaxed">
            Unlock <strong className="text-[#F8FAFC]">40 questions/day</strong>{" "}
            and automatically carry over any active guest PDF chat across
            devices.
          </p>

          <ul className="mt-5 space-y-2.5 text-xs sm:text-sm text-[#CBD5E1]">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#3B82F6] shrink-0" />
              40 grounded questions every day (resets at 1:30 PM IST)
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#3B82F6] shrink-0" />
              Saved PDF threads synced in Neon PostgreSQL
            </li>
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#3B82F6] shrink-0" />
              Seamless carry-over of your current guest chat
            </li>
          </ul>

          <div className="mt-7">
            <button
              type="button"
              disabled={loading || carryingOver || !firebaseConfigured}
              onClick={handleGoogleSignUp}
              className="w-full inline-flex items-center justify-center gap-3 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-60 px-5 py-3 text-sm font-semibold text-slate-900 transition-colors cursor-pointer"
            >
              {loading || carryingOver ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-slate-700" />
                  {carryingOver ? "Syncing your PDF chat..." : "Signing in..."}
                </>
              ) : (
                <>
                  <svg
                    className="w-4 h-4"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  Continue with Google
                </>
              )}
            </button>
          </div>

          {!firebaseConfigured && (
            <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-3 text-xs text-amber-200 leading-relaxed">
              Firebase client keys are not configured yet. Add{" "}
              <code>NEXT_PUBLIC_FIREBASE_API_KEY</code>,{" "}
              <code>NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN</code>, and{" "}
              <code>NEXT_PUBLIC_FIREBASE_PROJECT_ID</code> to{" "}
              <code>.env.local</code> to enable Google Sign-In.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-3 text-xs text-red-200"
            >
              {error}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
