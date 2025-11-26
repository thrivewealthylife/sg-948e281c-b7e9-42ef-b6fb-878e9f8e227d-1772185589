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

        // 1) If a code is present, explicitly exchange it for a session (PKCE)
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
            setTimeout(() => router.push("/today"), 1000);
            return;
          }
        }

        // 2) Fallback: try to read the session (covers email links etc.)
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
              setTimeout(() => router.push("/today"), 1000);
              return;
            }
          }

          setError(sessionError.message);
          return;
        }

        if (session) {
          setStatus("Authentication successful!");
          setTimeout(() => router.push("/today"), 1000);
          return;
        }

        // 3) Existing retry logic if there is still no session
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
              setTimeout(() => router.push("/today"), 1000);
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
  }, [router, router.isReady, retryCount]);