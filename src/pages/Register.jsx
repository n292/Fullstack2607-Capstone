import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ApiError } from "../api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import FormField from "../components/FormField.jsx";

function validate({ username, email, password, confirmPassword }) {
  const errors = {};

  if (!/^[A-Za-z0-9_]{3,30}$/.test(username.trim())) {
    errors.username = "Use 3–30 letters, numbers, or underscores.";
  }

  const trimmedEmail = email.trim();
  if (trimmedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = "Enter a valid email address.";
  }

  if (password.length < 8) {
    errors.password = "Use at least 8 characters.";
  } else if (new TextEncoder().encode(password).length > 72) {
    errors.password = "Password is too long (72 bytes maximum).";
  }

  if (confirmPassword !== password) {
    errors.confirmPassword = "Passwords don't match.";
  }

  return errors;
}

export default function Register() {
  const { register } = useAuth();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get("returnTo");

  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loginLink = returnTo
    ? `/login?returnTo=${encodeURIComponent(returnTo)}`
    : "/login";

  function update(field) {
    return (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    const nextErrors = validate(form);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);

    try {
      
      await register({
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
      });
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.fields);
        setFormError(error.message);
      } else {
        setFormError("We couldn't reach the server. Please try again.");
      }
      setSubmitting(false);
    }
  }

  return (
    <main id="main" className="container">
      <section className="auth-card" aria-labelledby="register-heading">
        <h1 id="register-heading">Create account</h1>

        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <FormField
            id="username"
            label="Username"
            autoComplete="username"
            hint="3–30 letters, numbers, or underscores. Shown on your reviews."
            value={form.username}
            onChange={update("username")}
            error={errors.username}
          />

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
            autoComplete="new-password"
            hint="At least 8 characters."
            value={form.password}
            onChange={update("password")}
            error={errors.password}
          />

          <FormField
            id="confirmPassword"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={update("confirmPassword")}
            error={errors.confirmPassword}
          />

          <button type="submit" disabled={submitting}>
            {submitting ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p>
          Already have an account? <Link to={loginLink}>Log in</Link>
        </p>
      </section>
    </main>
  );
}