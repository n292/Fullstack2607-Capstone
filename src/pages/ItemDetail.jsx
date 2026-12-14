import { useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import Pagination from "../components/Pagination.jsx";
import Rating from "../components/Rating.jsx";
import ReviewAction from "../components/ReviewAction.jsx";
import ReviewCard from "../components/ReviewCard.jsx";
import useFetch from "../hooks/useFetch.js";
import { formatDate, readPage } from "../utils.js";

const REVIEWS_PER_PAGE = 10;

function ItemDetailContent({ itemId }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = readPage(searchParams.get("page"));
  const reviewsRef = useRef(null);
  const [notice, setNotice] = useState("");

  const itemState = useFetch(`/api/items/${itemId}`);
  const reviewsState = useFetch(
    `/api/items/${itemId}/reviews?page=${page}&limit=${REVIEWS_PER_PAGE}`
  );

  function goToPage(nextPage) {
    setNotice("");
    setSearchParams(nextPage === 1 ? {} : { page: String(nextPage) });
    reviewsRef.current?.scrollIntoView();
  }

  // After the user deletes their review: refresh the rating, count and list.
  function handleDeleted() {
    setNotice("Your review was deleted.");
    itemState.retry();
    reviewsState.retry();
  }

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

  if (itemState.error) {
    return (
      <main id="main" className="container">
        <div className="message">
          <p role="alert">{itemState.error.message}</p>
          <button type="button" onClick={itemState.retry}>
            Try again
          </button>
        </div>
      </main>
    );
  }

  if (!itemState.data) {
    return (
      <main id="main" className="container">
        <p className="message" role="status">
          Loading item…
        </p>
      </main>
    );
  }

  const item = itemState.data.item;
  const reviews = reviewsState.data?.reviews ?? [];
  const pagination = reviewsState.data?.pagination;

  return (
    <main id="main" className="container item-detail">
      <Link className="back-link" to="/">
        ← Back to Browse
      </Link>

      <div role="status">
        {notice && <p className="notice">{notice}</p>}
      </div>

      <article className="detail-card">
        <span className="category">{item.category}</span>
        <h1>{item.title}</h1>
        <p className="meta">
          Added by {item.submittedBy} on {formatDate(item.createdAt)}
        </p>
        <p className="description">{item.description}</p>

        <div className="rating">
          <Rating
            averageRating={item.averageRating}
            reviewCount={item.reviewCount}
          />
        </div>

        <ReviewAction
          itemId={item.id}
          itemTitle={item.title}
          onDeleted={handleDeleted}
        />
      </article>

      <section
        className="reviews"
        aria-labelledby="reviews-heading"
        aria-busy={reviewsState.loading}
        ref={reviewsRef}
      >
        <h2 id="reviews-heading">Reviews</h2>

        {reviewsState.error && (
          <div className="message">
            <p role="alert">{reviewsState.error.message}</p>
            <button type="button" onClick={reviewsState.retry}>
              Try again
            </button>
          </div>
        )}

        {!reviewsState.error && !reviewsState.data && (
          <p className="message" role="status">
            Loading reviews…
          </p>
        )}

        {!reviewsState.error &&
          reviewsState.data &&
          reviews.length === 0 && (
            <div className="message" role="status">
              <h3>
                {pagination.total === 0
                  ? "No reviews yet"
                  : "No reviews on this page"}
              </h3>

              {page > 1 && (
                <button type="button" onClick={() => goToPage(1)}>
                  Back to first page
                </button>
              )}
            </div>
          )}

        {!reviewsState.error && reviews.length > 0 && (
          <ul
            className={`review-list${
              reviewsState.loading ? " is-loading" : ""
            }`}
          >
            {reviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </ul>
        )}

        {!reviewsState.error && (
          <Pagination
            label="Review pages"
            page={page}
            totalPages={pagination?.totalPages}
            loading={reviewsState.loading}
            onChange={goToPage}
          />
        )}
      </section>
    </main>
  );
}

export default function ItemDetail() {
  const { itemId } = useParams();
  return <ItemDetailContent key={itemId} itemId={itemId} />;
}