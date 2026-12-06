import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router";
import api from "../api/axiosInstance";
import { loginSucceeded } from "../features/auth/authSlice";
import GoogleSignInButton from "../components/GoogleSignInButton";

function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setFeedback(null);
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const email = formData.get("email");
    const password = formData.get("password");

    try {
      const response = await api.post("/api/auth/login", {
        email,
        password,
      });

      dispatch(loginSucceeded(response.data.user));

      setFeedback({
        type: "success",
        message: "You’re logged in. Opening JobTrack…",
      });

      window.setTimeout(() => {
        navigate("/dashboard", { replace: true });
      }, 800);
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error.response?.data?.error ||
          error.response?.data?.message ||
          "Unable to log in right now. Please try again.",
      });

      setIsSubmitting(false);
    }
  }

  return (
    <section
      className="my-auto w-full max-w-xl py-20"
      aria-labelledby="login-title"
    >
      <p className="mb-3 text-sm font-medium uppercase tracking-[0.16em] text-app-muted">
        Welcome back
      </p>

      <h1
        id="login-title"
        className="text-4xl font-semibold tracking-tight sm:text-5xl"
      >
        Log in to JobTrack
      </h1>

      <p className="mt-4 leading-7 text-app-muted">
        Sign in to continue managing your job search.
      </p>

      <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="email" className="mb-2 block text-sm font-medium">
            Email address
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            disabled={isSubmitting}
            className="w-full rounded-xl border border-app-muted/30 bg-app-surface px-4 py-3 text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green disabled:opacity-60"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-2 block text-sm font-medium">
            Password
          </label>

          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              disabled={isSubmitting}
              className="w-full rounded-xl border border-app-muted/30 bg-app-surface py-3 pl-4 pr-12 text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green disabled:opacity-60"
            />

            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              disabled={isSubmitting}
              className="absolute inset-y-0 right-0 flex items-center px-4 text-app-muted hover:text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green disabled:opacity-60"
            >
              {showPassword ? (
                <EyeOff size={20} aria-hidden="true" />
              ) : (
                <Eye size={20} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {feedback && (
          <p
            role={feedback.type === "error" ? "alert" : "status"}
            aria-live="polite"
            className={
              feedback.type === "error"
                ? "text-sm text-red-700 dark:text-red-300"
                : "text-sm text-app-muted"
            }
          >
            {feedback.message}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-full bg-lime-green px-6 py-3 text-sm font-semibold text-midnight-black transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green disabled:cursor-wait disabled:opacity-60"
        >
          {isSubmitting ? "Signing in…" : "Log in"}
        </button>
      </form>

      <GoogleSignInButton />

      <p className="mt-8 text-sm text-app-muted">
        New to JobTrack?{" "}
        <Link
          to="/register"
          className="font-semibold text-app-text underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green"
        >
          Create an account
        </Link>
      </p>
    </section>
  );
}

export default LoginPage;
