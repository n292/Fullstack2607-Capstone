import { Link } from "react-router-dom";
import { formatDate } from "../utils.js";
import DeleteReviewButton from "./DeleteReviewButton.jsx";

export default function MyReviewCard({ review, onDeleted }) {
  const edited = review.updatedAt !== review.createdAt;

  return (
    <li className="review-card">
      <div className="review-header">
        <h2 className="review-item-title">
          <Link to={`/items/${review.itemId}`}>{review.itemTitle}</Link>
        </h2>

        <span className="review-rating">
          <span aria-hidden="true">★ {review.rating} / 5</span>
          <span className="sr-only">{review.rating} out of 5 stars</span>
        </span>
      </div>

      <p className="review-meta">{review.category}</p>

      <p className="review-body">{review.body}</p>

      <p className="review-date">
        <time dateTime={review.updatedAt}>
          {edited ? "Edited" : "Posted"} {formatDate(review.updatedAt)}
        </time>
      </p>

      <div className="review-actions">
        <Link
          className="button-link secondary"
          to={`/reviews/${review.id}/edit`}
          aria-label={`Edit your review of ${review.itemTitle}`}
        >
          Edit
        </Link>

        <DeleteReviewButton
          reviewId={review.id}
          itemTitle={review.itemTitle}
          onDeleted={onDeleted}
        />
      </div>
    </li>
  );
}