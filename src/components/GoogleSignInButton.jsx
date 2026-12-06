import { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router";
import api from "../api/axiosInstance";
import { loginSucceeded } from "../features/auth/authSlice";

const GOOGLE_SCRIPT_URL = "https://accounts.google.com/gsi/client";
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

function GoogleSignInButton() {
  const buttonContainerRef = useRef(null);
  const isSigningInRef = useRef(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [error, setError] = useState(() =>
    GOOGLE_CLIENT_ID ? "" : "Google sign-in is not configured in the client.",
  );
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return undefined;

    let isActive = true;

    async function handleCredential(response) {
      if (!response.credential || isSigningInRef.current) return;

      isSigningInRef.current = true;
      setIsSigningIn(true);
      setError("");

      try {
        const result = await api.post("/api/auth/google", {
          credential: response.credential,
        });

        dispatch(loginSucceeded(result.data.user));
        navigate("/dashboard", { replace: true });
      } catch (requestError) {
        if (isActive) {
          setError(
            requestError.response?.data?.error ||
              "Unable to sign in with Google. Please try again.",
          );
        }
      } finally {
        isSigningInRef.current = false;
        if (isActive) setIsSigningIn(false);
      }
    }

    function renderGoogleButton() {
      const googleIdentity = window.google?.accounts?.id;

      if (!isActive || !googleIdentity || !buttonContainerRef.current) return;

      googleIdentity.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleCredential,
      });

      const buttonWidth = Math.min(
        400,
        Math.floor(buttonContainerRef.current.getBoundingClientRect().width),
      );

      googleIdentity.renderButton(buttonContainerRef.current, {
        type: "standard",
        theme:
          document.documentElement.dataset.theme === "dark"
            ? "filled_black"
            : "outline",
        size: "large",
        text: "continue_with",
        shape: "pill",
        logo_alignment: "left",
        width: Math.max(buttonWidth, 200),
      });
    }

    function handleScriptError() {
      if (isActive) {
        setError("Google sign-in could not load. Check your connection and retry.");
      }
    }

    let script = document.querySelector(`script[src="${GOOGLE_SCRIPT_URL}"]`);

    if (window.google?.accounts?.id) {
      renderGoogleButton();
    } else if (script) {
      script.addEventListener("load", renderGoogleButton);
      script.addEventListener("error", handleScriptError);
    } else {
      script = document.createElement("script");
      script.src = GOOGLE_SCRIPT_URL;
      script.async = true;
      script.defer = true;
      script.addEventListener("load", renderGoogleButton);
      script.addEventListener("error", handleScriptError);
      document.head.appendChild(script);
    }

    return () => {
      isActive = false;
      script?.removeEventListener("load", renderGoogleButton);
      script?.removeEventListener("error", handleScriptError);
    };
  }, [dispatch, navigate]);

  return (
    <div className="mt-7 space-y-4">
      <div className="flex items-center gap-4" aria-hidden="true">
        <span className="h-px flex-1 bg-app-muted/25" />
        <span className="text-xs font-semibold uppercase tracking-[0.14em] text-app-muted">
          or continue with
        </span>
        <span className="h-px flex-1 bg-app-muted/25" />
      </div>

      <div className="rounded-2xl border border-app-muted/25 bg-app-surface/60 p-3 shadow-sm transition-colors duration-200 hover:border-lime-green/40 sm:p-4">
        <p className="mb-3 text-center text-sm text-app-muted">
          Quick, secure sign-in with your Google account
        </p>
        <div
          ref={buttonContainerRef}
          className={`flex min-h-11 justify-center transition-opacity ${
            isSigningIn ? "pointer-events-none opacity-60" : ""
          }`}
          aria-busy={isSigningIn}
        />
      </div>

      {isSigningIn && (
        <p className="text-center text-sm text-app-muted" role="status">
          Signing in with Google…
        </p>
      )}

      {error && (
        <p className="text-sm text-red-700 dark:text-red-300" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default GoogleSignInButton;
