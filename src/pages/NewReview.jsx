import { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import ReviewForm from "../components/ReviewForm.jsx";
import useFetch from "../hooks/useFetch.js";

function NewReviewContent({ itemId }) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const itemState = useFetch(`/api/items/${itemId}`);
  const mineState = useFetch(`/api/items/${itemId}/reviews/mine`);

  
  useEffect(() => {
    if (mineState.error?.status === 401) logout();
  }, [mineState.error, logout]);

  if (itemState.error?.status === 404) {
    return (
      <main id="main" className="container">
        <section className="intro">
          <h1>Item not found</h1>
          <p>This item doesn't exist or was removed.</p>
          <p>
            <Link to="/">Back to Browse</Link>
          </p>
        </section>
      </main>
    );
  }

  const error = itemState.error || mineState.error;

  if (error) {
    return (
      <main id="main" className="container">
        <div className="message">
          <p role="alert">{error.message}</p>
          <button
            type="button"
            onClick={() => {
              itemState.retry();
              mineState.retry();
            }}
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  if (!itemState.data || !mineState.data) {
    return (
      <main id="main" className="container">
        <p className="message" role="status">
          Loading…
        </p>
      </main>
    );
  }

  const item = itemState.data.item;
  const existing = mineState.data.review;

  
  if (existing) {
    return (
      <main id="main" className="container">
        <section className="auth-card form-card">
          <h1>You've already reviewed this item</h1>
          <p>
            You can write one review per item. You can edit your review
            instead.
          </p>
          <div className="form-actions">
            <Link className="button-link" to={`/reviews/${existing.id}/edit`}>
              Edit your review
            </Link>
            <Link className="button-link secondary" to={`/items/${itemId}`}>
              Back to item
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main id="main" className="container">
      <section
        className="auth-card form-card"
        aria-labelledby="new-review-heading"
      >
        <h1 id="new-review-heading">Write a review</h1>

        <p className="item-context">
          <strong>{item.title}</strong>
          <br />
          <span>{item.category}</span>
        </p>

        <ReviewForm
          submitLabel="Publish"
          submittingLabel="Publishing…"
          cancelTo={`/items/${itemId}`}
          onSubmit={async (values) => {
            await api(`/api/items/${itemId}/reviews`, {
              method: "POST",
              body: values,
            });
            
            navigate(`/items/${itemId}`, { replace: true });
          }}
        />
      </section>
    </main>
  );
}

export default function NewReview() {
  const { itemId } = useParams();
  return <NewReviewContent key={itemId} itemId={itemId} />;
}