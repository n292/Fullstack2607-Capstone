import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError, api } from "../api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import FormField from "../components/FormField.jsx";
import useFetch from "../hooks/useFetch.js";

const normalizeTitle = (value) => value.replace(/\s+/g, " ").trim();
const charCount = (value) => [...value].length;

function validate({ title, categoryId, description }) {
  const errors = {};
  const cleanTitle = normalizeTitle(title);
  const cleanDescription = description.trim();

  if (cleanTitle.length === 0) {
    errors.title = "Enter a title.";
  } else if (charCount(cleanTitle) > 120) {
    errors.title = "Use 120 characters or fewer.";
  }

  if (!categoryId) {
    errors.categoryId = "Choose a category.";
  }

  if (charCount(cleanDescription) < 10) {
    errors.description = "Use at least 10 characters.";
  } else if (charCount(cleanDescription) > 2000) {
    errors.description = "Use 2000 characters or fewer.";
  }

  return errors;
}

export default function NewItem() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const categoriesState = useFetch("/api/categories");

  const [form, setForm] = useState({
    title: "",
    categoryId: "",
    description: "",
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [existingItemId, setExistingItemId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const categories = categoriesState.data?.categories ?? [];

  function update(field) {
    return (event) =>
      setForm((current) => ({ ...current, [field]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");
    setExistingItemId(null);

    const nextErrors = validate(form);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);

    try {
      const result = await api("/api/items", {
        method: "POST",
        body: {
          title: normalizeTitle(form.title),
          categoryId: Number(form.categoryId),
          description: form.description.trim(),
        },
      });

      navigate(`/items/${result.item.id}`);
    } catch (error) {
      if (error instanceof ApiError) {
        
        if (error.status === 401) {
          logout();
          return;
        }

        setErrors(error.fields);
        setFormError(error.message);
        setExistingItemId(error.existingItemId ?? null);
      } else {
        setFormError("We couldn't reach the server. Please try again.");
      }

      
      setSubmitting(false);
    }
  }

  return (
    <main id="main" className="container">
      <section className="auth-card form-card" aria-labelledby="new-item-heading">
        <h1 id="new-item-heading">Add an item</h1>

        {categoriesState.error && (
          <div className="form-error">
            <p role="alert">We couldn't load the categories.</p>
            <button type="button" onClick={categoriesState.retry}>
              Try again
            </button>
          </div>
        )}

        {formError && (
          <p className="form-error" role="alert">
            {formError}
            {existingItemId && (
              <>
                {" "}
                <Link to={`/items/${existingItemId}`}>View the existing item</Link>
              </>
            )}
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <FormField
            id="title"
            label="Item name"
            hint="Be specific, for example include the edition or model."
            value={form.title}
            onChange={update("title")}
            error={errors.title}
          />

          <FormField
            as="select"
            id="categoryId"
            label="Category"
            value={form.categoryId}
            onChange={update("categoryId")}
            disabled={!categoriesState.data}
            error={errors.categoryId}
          >
            <option value="">
              {categoriesState.data ? "Choose a category" : "Loading categories…"}
            </option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </FormField>

          <FormField
            as="textarea"
            id="description"
            label="Description"
            rows={6}
            hint={`Describe exactly what is being reviewed. ${charCount(
              form.description.trim()
            )}/2000 characters (minimum 10).`}
            value={form.description}
            onChange={update("description")}
            error={errors.description}
          />

          <div className="form-actions">
            <button type="submit" disabled={submitting || !categoriesState.data}>
              {submitting ? "Creating…" : "Create item"}
            </button>

            <Link className="button-link secondary" to="/">
              Cancel
            </Link>
          </div>
        </form>
      </section>
    </main>
  );
}