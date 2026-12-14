import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import useFetch from "../hooks/useFetch.js";
import DeleteReviewButton from "./DeleteReviewButton.jsx";

function MemberAction({ itemId, itemTitle, onDeleted }) {
  const { data, error, retry } = useFetch(
    `/api/items/${itemId}/reviews/mine`
  );

  if (error || !data) return null;

  if (data.review) {
    return (
      <>
        <Link
          className="button-link secondary"
          to={`/reviews/${data.review.id}/edit`}
        >
          Edit your review
        </Link>

        <DeleteReviewButton
          reviewId={data.review.id}
          itemTitle={itemTitle}
          onDeleted={() => {
            retry(); 
            onDeleted?.();
          }}
        />
      </>
    );
  }

  return (
    <Link className="button-link" to={`/items/${itemId}/reviews/new`}>
      Write a review
    </Link>
  );
}

export default function ReviewAction({ itemId, itemTitle, onDeleted }) {
  const { user, loading } = useAuth();

  if (loading) return null;

  return (
    <div className="review-action">
      {user ? (
        <MemberAction
          itemId={itemId}
          itemTitle={itemTitle}
          onDeleted={onDeleted}
        />
      ) : (
       
        <Link className="button-link" to={`/items/${itemId}/reviews/new`}>
          Log in to write a review
        </Link>
      )}
    </div>
  );
}