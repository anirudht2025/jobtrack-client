import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Link, useNavigate } from "react-router";
import api from "../api/axiosInstance";
import GoogleSignInButton from "../components/GoogleSignInButton";

function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setFeedback(null);
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const email = formData.get("email");
    const password = formData.get("password");

    try {
      const response = await api.post("/api/auth/register", {
        email,
        password,
      });

      setFeedback({
        type: "success",
        message: response.data.message,
      });

      window.setTimeout(() => {
        navigate("/login");
      }, 1200);
    } catch (error) {
      const message =
        error.response?.data?.error ||
        error.response?.data?.message ||
        "Registration could not be completed. Please try again.";

      setFeedback({
        type: "error",
        message,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      className="my-auto w-full max-w-xl py-20"
      aria-labelledby="register-title"
    >
      <p className="mb-3 text-sm font-medium uppercase tracking-[0.16em] text-app-muted">
        Get started
      </p>

      <h1
        id="register-title"
        className="text-4xl font-semibold tracking-tight sm:text-5xl"
      >
        Create your account
      </h1>

      <p className="mt-4 leading-7 text-app-muted">
        Create an account to organize your job search.
      </p>

      <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
        <div>
          <label
            htmlFor="register-email"
            className="mb-2 block text-sm font-medium"
          >
            Email address
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            disabled={isSubmitting}
            className="w-full rounded-xl border border-app-muted/30 bg-app-surface px-4 py-3 text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green disabled:opacity-60"
          />
        </div>

        <div>
          <label
            htmlFor="register-password"
            className="mb-2 block text-sm font-medium"
          >
            Password
          </label>

          <div className="relative">
            <input
              id="register-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              minLength={8}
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
          {isSubmitting ? "Creating account…" : "Create account"}
        </button>
      </form>

      <GoogleSignInButton />

      <p className="mt-8 text-sm text-app-muted">
        Already have an account?{" "}
        <Link
          to="/login"
          className="font-semibold text-app-text underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-green"
        >
          Log in
        </Link>
      </p>
    </section>
  );
}

export default RegisterPage;
