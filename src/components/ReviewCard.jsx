import { formatDate } from "../utils.js";

export default function ReviewCard({ review }) {
  const edited = review.updatedAt !== review.createdAt;

  return (
    <li className="review-card">
      <div className="review-header">
        <strong>{review.username}</strong>

        <span className="review-rating">
          <span aria-hidden="true">
            ★ {review.rating} / 5
          </span>
          <span className="sr-only">{review.rating} out of 5 stars</span>
        </span>
      </div>

      <p className="review-body">{review.body}</p>

      <p className="review-date">
        <time dateTime={review.createdAt}>{formatDate(review.createdAt)}</time>
        {edited && " · edited"}
      </p>
    </li>
  );
}