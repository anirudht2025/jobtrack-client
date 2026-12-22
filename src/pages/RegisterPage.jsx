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
      className="mx-auto my-auto w-full max-w-md"
      aria-labelledby="register-title"
    >
      <div className="rounded-xl border border-app-border bg-app-surface p-6 shadow-xs sm:p-8">
        <h1
          id="register-title"
          className="text-xl font-semibold tracking-tight sm:text-2xl"
        >
          Create your account
        </h1>

        <p className="mt-1.5 text-sm text-app-muted">
          Start organizing your job search in one place.
        </p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label
              htmlFor="register-email"
              className="mb-1.5 block text-sm font-medium"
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
              className="h-10 w-full rounded-lg border border-app-border bg-app-background px-3 text-sm text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="register-password"
              className="mb-1.5 block text-sm font-medium"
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
                className="h-10 w-full rounded-lg border border-app-border bg-app-background pl-3 pr-10 text-sm text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:opacity-60"
              />

              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                disabled={isSubmitting}
                className="absolute inset-y-0 right-0 flex cursor-pointer items-center px-3 text-app-muted hover:text-app-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:opacity-60"
              >
                {showPassword ? (
                  <EyeOff size={16} aria-hidden="true" />
                ) : (
                  <Eye size={16} aria-hidden="true" />
                )}
              </button>
            </div>

            <p className="mt-1.5 text-xs text-app-muted">
              At least 8 characters.
            </p>
          </div>

          {feedback && (
            <p
              role={feedback.type === "error" ? "alert" : "status"}
              aria-live="polite"
              className={
                feedback.type === "error"
                  ? "text-sm text-red-600 dark:text-red-400"
                  : "text-sm text-app-muted"
              }
            >
              {feedback.message}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="h-10 w-full cursor-pointer rounded-lg bg-app-accent px-4 text-sm font-medium text-app-accent-fg transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand disabled:cursor-wait disabled:opacity-60"
          >
            {isSubmitting ? "Creating account…" : "Create account"}
          </button>
        </form>

        <GoogleSignInButton />

        <p className="mt-6 text-center text-sm text-app-muted">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-medium text-app-text underline underline-offset-4 hover:text-app-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-brand"
          >
            Log in
          </Link>
        </p>
      </div>
    </section>
  );
}

export default RegisterPage;
