import React, { useEffect, useState } from "react";
import type { NextPage } from "next";
import Head from "next/head";
import { useRouter } from "next/router";
import { supabase } from "@/integrations/supabase/client";

const AuthCallbackPage: NextPage = () => {
  const router = useRouter();
  const [status, setStatus] = useState<string>("Completing sign in...");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleCallback = async () => {
      try {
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
          setStatus("Exchanging authorization code...");

          const {
            data: exchangeData,
            error: exchangeError,
          } = await supabase.auth.exchangeCodeForSession(code);

          if (exchangeError) {
            console.error("exchangeCodeForSession error:", exchangeError);
            setError(exchangeError.message);
            return;
          }

          if (exchangeData.session) {
            setStatus("Success! Redirecting...");
            router.replace("/today");
            return;
          }
        }

        // Check for existing session
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) {
          console.error("Session error:", sessionError);
          setError("Failed to establish session. Please try signing in again.");
          return;
        }

        if (session) {
          setStatus("Success! Redirecting...");
          router.replace("/today");
          return;
        }

        // No session found
        setError(
          "Unable to establish session. Your browser's privacy settings may be blocking authentication. Please try logging in with email and password."
        );
      } catch (err) {
        console.error("Unexpected error in callback:", err);
        setError("An unexpected error occurred. Please try again.");
      }
    };

    if (router.isReady) {
      void handleCallback();
    }
  }, [router.isReady, router.query, router]);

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
 