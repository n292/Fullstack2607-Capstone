import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import ReviewForm from "../components/ReviewForm.jsx";
import useFetch from "../hooks/useFetch.js";

function EditReviewContent({ reviewId }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data, error, retry } = useFetch(`/api/reviews/${reviewId}`);

  if (error?.status === 404) {
    return (
      <main id="main" className="container">
        <section className="intro">
          <h1>Review not found</h1>
          <p>This review doesn't exist or was removed.</p>
          <p>
            <Link to="/my-reviews">Back to My reviews</Link>
          </p>
        </section>
      </main>
    );
  }

  if (error) {
    return (
      <main id="main" className="container">
        <div className="message">
          <p role="alert">{error.message}</p>
          <button type="button" onClick={retry}>
            Try again
          </button>
        </div>
      </main>
    );
  }

  if (!data) {
    return (
      <main id="main" className="container">
        <p className="message" role="status">
          Loading review…
        </p>
      </main>
    );
  }

  const review = data.review;
  const itemUrl = `/items/${review.itemId}`;

  
  if (review.userId !== user?.id) {
    return (
      <main id="main" className="container">
        <section className="auth-card form-card">
          <h1>You can't edit this review</h1>
          <p>You can only edit your own reviews.</p>
          <div className="form-actions">
            <Link className="button-link" to={itemUrl}>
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
        aria-labelledby="edit-review-heading"
      >
        <h1 id="edit-review-heading">Edit your review</h1>

        {/* The item is read only */}
        <p className="item-context">
          <strong>{review.itemTitle}</strong>
          <br />
          <span>{review.category}</span>
        </p>

        <ReviewForm
          initialValues={{ rating: review.rating, body: review.body }}
          submitLabel="Save changes"
          submittingLabel="Saving…"
          cancelTo={itemUrl}
          onSubmit={async (values) => {
            const unchanged =
              values.rating === review.rating && values.body === review.body;

            
            if (!unchanged) {
              await api(`/api/reviews/${reviewId}`, {
                method: "PATCH",
                body: values,
              });
            }

            navigate(itemUrl, { replace: true });
          }}
        />
      </section>
    </main>
  );
}

export default function EditReview() {
  const { reviewId } = useParams();
  return <EditReviewContent key={reviewId} reviewId={reviewId} />;
}