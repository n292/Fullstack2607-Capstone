export default function Rating({ averageRating, reviewCount }) {
  if (reviewCount === 0) {
    return <span className="review-count">No reviews yet</span>;
  }

  return (
    <>
      <span className="rating-score">
        <span aria-hidden="true">★ </span>
        <span aria-hidden="true">{averageRating.toFixed(1)}</span>
        <span className="rating-scale" aria-hidden="true">
          {" / 5"}
        </span>
        <span className="sr-only">
          {averageRating.toFixed(1)} out of 5 stars
        </span>
      </span>

      <span className="review-count">
        {reviewCount} {reviewCount === 1 ? "review" : "reviews"}
      </span>
    </>
  );
}