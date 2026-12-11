import { useState } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import FormField from "./FormField.jsx";

const RATING_OPTIONS = [
  { value: "5", label: "5 – Excellent" },
  { value: "4", label: "4 – Good" },
  { value: "3", label: "3 – Okay" },
  { value: "2", label: "2 – Poor" },
  { value: "1", label: "1 – Terrible" },
];

const charCount = (value) => [...value].length;

function validate({ rating, body }) {
  const errors = {};
  const text = body.trim();

  if (!["1", "2", "3", "4", "5"].includes(rating)) {
    errors.rating = "Choose a rating from 1 to 5.";
  }

  if (charCount(text) < 10) {
    errors.body = "Use at least 10 characters.";
  } else if (charCount(text) > 2000) {
    errors.body = "Use 2000 characters or fewer.";
  }

  return errors;
}


export default function ReviewForm({
  initialValues,
  submitLabel,
  submittingLabel,
  cancelTo,
  onSubmit,
}) {
  const { logout } = useAuth();

  const [form, setForm] = useState({
    rating: initialValues?.rating ? String(initialValues.rating) : "",
    body: initialValues?.body ?? "",
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [existingReviewId, setExistingReviewId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  function update(field) {
    return (event) =>
      setForm((current) => ({ ...current, [field]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");
    setExistingReviewId(null);

    const nextErrors = validate(form);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);

    try {
      await onSubmit({ rating: Number(form.rating), body: form.body.trim() });
    } catch (error) {
      if (error instanceof ApiError) {
        
        if (error.status === 401) {
          logout();
          return;
        }

        setErrors(error.fields);
        setFormError(error.message);
        setExistingReviewId(error.existingReviewId ?? null);
      } else {
        setFormError("We couldn't reach the server. Please try again.");
      }

      
      setSubmitting(false);
    }
  }

  return (
    <>
      {formError && (
        <p className="form-error" role="alert">
          {formError}
          {existingReviewId && (
            <>
              {" "}
              <Link to={`/reviews/${existingReviewId}/edit`}>
                Edit your existing review
              </Link>
            </>
          )}
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <FormField
          as="select"
          id="rating"
          label="Rating"
          value={form.rating}
          onChange={update("rating")}
          error={errors.rating}
        >
          <option value="">Choose a rating</option>
          {RATING_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </FormField>

        <FormField
          as="textarea"
          id="body"
          label="Your review"
          rows={6}
          hint={`${charCount(form.body.trim())}/2000 characters (minimum 10).`}
          value={form.body}
          onChange={update("body")}
          error={errors.body}
        />

        <div className="form-actions">
          <button type="submit" disabled={submitting}>
            {submitting ? submittingLabel : submitLabel}
          </button>

          <Link className="button-link secondary" to={cancelTo}>
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}