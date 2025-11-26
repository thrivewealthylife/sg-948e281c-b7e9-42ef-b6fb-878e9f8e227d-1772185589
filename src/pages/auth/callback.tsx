
import React, { useEffect, useState } from "react";
import type { NextPage } from "next";
import Head from "next/head";
import { useRouter } from "next/router";
import { supabase } from "@/integrations/supabase/client";

const AuthCallbackPage: NextPage = () => {
  const router = useRouter();
  const [status, setStatus] = useState<string>("Establishing secure connection...");
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState<number>(0);

  useEffect(() => {
    const handleCallback = async () => {
      try {
        setStatus("Completing sign in...");

        const { code, error: queryError } = router.query as {
          code?: string;
          error?: string;
        };

        if (queryError) {
          setError(
            typeof queryError === "string"
              ? queryError
              : "Authentication failed. Please try again."
          );
          return;
        }

        if (code && typeof code === "string") {
          setStatus("Exchanging authorization code for session...");

          const {
            data: exchangeData,
            error: exchangeError,
          } = await supabase.auth.exchangeCodeForSession({ code });

          if (exchangeError) {
            console.error("exchangeCodeForSession error:", exchangeError);
            setError(exchangeError.message);
            return;
          }

          if (exchangeData.session) {
            setStatus("Authentication successful!");
            setTimeout(() => {
              void router.push("/today");
            }, 1000);
            return;
          }
        }

        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) {
          console.error("Session error:", sessionError);

          if (
            sessionError.message?.includes("storage") ||
            sessionError.message?.includes("localStorage")
          ) {
            setStatus("Storage access blocked - attempting recovery...");

            const {
              data: { user },
              error: userError,
            } = await supabase.auth.getUser();

            if (!userError && user) {
              setStatus("Session recovered successfully!");
              setTimeout(() => {
                void router.push("/today");
              }, 1000);
              return;
            }
          }

          setError(sessionError.message);
          return;
        }

        if (session) {
          setStatus("Authentication successful!");
          setTimeout(() => {
            void router.push("/today");
          }, 1000);
          return;
        }

        if (retryCount < 3) {
          setStatus(
            `Waiting for authentication confirmation... (${retryCount + 1}/3)`
          );
          const delay = Math.min(1000 * Math.pow(2, retryCount), 5000);

          setTimeout(async () => {
            setRetryCount((prev) => prev + 1);

            const {
              data: { session: retrySession },
              error: retryError,
            } = await supabase.auth.getSession();

            if (retryError) {
              console.error("Retry session error:", retryError);
              setError(retryError.message);
              return;
            }

            if (retrySession) {
              setStatus("Authentication successful!");
              setTimeout(() => {
                void router.push("/today");
              }, 1000);
            } else if (retryCount >= 2) {
              setError(
                "Unable to establish session. Your browser's privacy settings may be blocking authentication. Please try logging in with email and password instead."
              );
            }
          }, delay);
        } else {
          setError(
            "Unable to establish session after multiple attempts. Your browser's privacy settings (tracking prevention) may be blocking authentication. Please try logging in with email and password instead."
          );
        }
      } catch (err) {
        console.error("Unexpected error in callback:", err);
        setError("An unexpected error occurred. Please try again.");
      }
    };

    if (router.isReady) {
      void handleCallback();
    }
  }, [router.isReady, router.query, retryCount, router]);

  return (
    <>
      <Head>
        <title>Authenticating | Thrive Wealthy Life</title>
        <meta
          name="description"
          content="Securely completing your sign-in with Thrive Wealthy Life."
        />
      </Head>
      <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-900 text-slate-50">
        <div className="text-center px-6">
          <div className="mb-8 flex justify-center">
            <div className="h-12 w-12 rounded-full border-4 border-indigo-400 border-t-transparent animate-spin" />
          </div>
          <h1 className="text-2xl font-semibold mb-2">
            Establishing secure connection...
          </h1>
          <p className="text-slate-300 mb-4">{status}</p>
          {error && (
            <p className="mt-2 text-sm text-red-400 max-w-md mx-auto">
              {error}
            </p>
          )}
        </div>
      </main>
    </>
  );
};

export default AuthCallbackPage;
  