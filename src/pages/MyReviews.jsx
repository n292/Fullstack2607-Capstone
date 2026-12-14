import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import MyReviewCard from "../components/MyReviewCard.jsx";
import Pagination from "../components/Pagination.jsx";
import useFetch from "../hooks/useFetch.js";
import { readPage } from "../utils.js";

const REVIEWS_PER_PAGE = 10;

export default function MyReviews() {
  const { logout } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = readPage(searchParams.get("page"));
  const [notice, setNotice] = useState("");

  const { data, loading, error, retry } = useFetch(
    `/api/users/me/reviews?page=${page}&limit=${REVIEWS_PER_PAGE}`
  );

  
  useEffect(() => {
    if (error?.status === 401) logout();
  }, [error, logout]);

  function goToPage(nextPage) {
    setNotice("");
    setSearchParams(nextPage === 1 ? {} : { page: String(nextPage) });
    window.scrollTo({ top: 0 });
  }

  const reviews = data?.reviews ?? [];
  const pagination = data?.pagination;

  function handleDeleted() {
    if (reviews.length === 1 && page > 1) {
      setSearchParams(page - 1 === 1 ? {} : { page: String(page - 1) });
    } else {
      retry();
    }

    setNotice("Review deleted.");
  }

  return (
    <main id="main" className="container">
      <section className="intro" aria-labelledby="my-reviews-heading">
        <h1 id="my-reviews-heading">My reviews</h1>
        {pagination && pagination.total > 0 && (
          <p>
            You've written {pagination.total}{" "}
            {pagination.total === 1 ? "review" : "reviews"}.
          </p>
        )}
      </section>

      <div role="status">
        {notice && <p className="notice">{notice}</p>}
      </div>

      <section aria-label="Your reviews" aria-busy={loading}>
        
        {loading && !data && !error && (
          <p className="message" role="status">
            Loading your reviews…
          </p>
        )}

        {!loading && error && (
          <div className="message">
            <p role="alert">{error.message}</p>
            <button type="button" onClick={retry}>
              Try again
            </button>
          </div>
        )}

        {!loading && !error && data && reviews.length === 0 && (
          <div className="message" role="status">
            <h2>
              {pagination.total === 0
                ? "You haven't written any reviews yet"
                : "No reviews on this page"}
            </h2>

            {pagination.total === 0 ? (
              <p>
                <Link to="/">Browse items</Link> to find something to review.
              </p>
            ) : (
              <button type="button" onClick={() => goToPage(1)}>
                Back to first page
              </button>
            )}
          </div>
        )}

        {!error && reviews.length > 0 && (
          <ul className={`review-list${loading ? " is-loading" : ""}`}>
            {reviews.map((review) => (
              <MyReviewCard
                key={review.id}
                review={review}
                onDeleted={handleDeleted}
              />
            ))}
          </ul>
        )}

        {!error && (
          <Pagination
            label="Your review pages"
            page={page}
            totalPages={pagination?.totalPages}
            loading={loading}
            onChange={goToPage}
          />
        )}
      </section>
    </main>
  );
}