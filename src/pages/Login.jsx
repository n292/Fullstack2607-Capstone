import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ApiError } from "../api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import FormField from "../components/FormField.jsx";

export default function Login() {
  const { login } = useAuth();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get("returnTo");

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const registerLink = returnTo
    ? `/register?returnTo=${encodeURIComponent(returnTo)}`
    : "/register";

  function update(field) {
    return (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    const nextErrors = {};
    if (!form.email.trim()) nextErrors.email = "Enter your email.";
    if (!form.password) nextErrors.password = "Enter your password.";
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);

    try {
      // On success GuestOnly redirects to returnTo (or Browse).
      await login(form.email.trim(), form.password);
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.message
          : "We couldn't reach the server. Please try again."
      );
      setSubmitting(false);
    }
  }

  return (
    <main id="main" className="container">
      <section className="auth-card" aria-labelledby="login-heading">
        <h1 id="login-heading">Log in</h1>

        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <FormField
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={update("email")}
            error={errors.email}
          />

          <FormField
            id="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            value={form.password}
            onChange={update("password")}
            error={errors.password}
          />

          <button type="submit" disabled={submitting}>
            {submitting ? "Logging in…" : "Log in"}
          </button>
        </form>

        <p>
          New to ReviewHub? <Link to={registerLink}>Create an account</Link>
        </p>
      </section>
    </main>
  );
}