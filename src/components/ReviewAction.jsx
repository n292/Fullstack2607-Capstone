import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import useFetch from "../hooks/useFetch.js";

function MemberAction({ itemId }) {
  const { data, error } = useFetch(`/api/items/${itemId}/reviews/mine`);

  // Hide the button while loading or if the check fails.
  if (error || !data) return null;

  if (data.review) {
    return (
      <Link
        className="button-link secondary"
        to={`/reviews/${data.review.id}/edit`}
      >
        Edit your review
      </Link>
    );
  }

  return (
    <Link className="button-link" to={`/items/${itemId}/reviews/new`}>
      Write a review
    </Link>
  );
}

export default function ReviewAction({ itemId }) {
  const { user, loading } = useAuth();

  if (loading) return null;

  return (
    <div className="review-action">
      {user ? (
        <MemberAction itemId={itemId} />
      ) : (
        <Link className="button-link" to={`/items/${itemId}/reviews/new`}>
          Log in to write a review
        </Link>
      )}
    </div>
  );
}