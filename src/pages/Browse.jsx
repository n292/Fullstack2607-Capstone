import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import ItemCard from "../components/ItemCard.jsx";
import Pagination from "../components/Pagination.jsx";
import { readPage } from "../utils.js";

const PAGE_SIZE = 3;

export default function Browse() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const page = readPage(searchParams.get("page"));

  const [retryCount, setRetryCount] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadItems() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `/api/items?page=${page}&limit=${PAGE_SIZE}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("We couldn't load the catalog. Please try again.");
        }

        const result = await response.json();

        if (!controller.signal.aborted) {
          setData(result);
        }
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(
            requestError.message ||
              "We couldn't load the catalog. Please try again."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadItems();

    return () => controller.abort();
  }, [page, retryCount]);

  function goToPage(nextPage) {
    setSearchParams(nextPage === 1 ? {} : { page: String(nextPage) });
    window.scrollTo({ top: 0 });
  }

  const items = data?.items ?? [];
  const pagination = data?.pagination;

  return (
    <main id="main" className="container">
      <section className="intro" aria-labelledby="catalog-heading">
        <p className="eyebrow">Community catalog</p>
        <h1 id="catalog-heading">Explore what people are reviewing.</h1>
        <p>
          Browse movies, books, products, and places. This starter catalog
          uses sample reviews.
        </p>

        {/* Guests click the same link; RequireAuth sends them to log in first */}
        {!authLoading && (
          <p>
            <Link className="button-link" to="/items/new">
              {user ? "Add an item" : "Log in to add an item"}
            </Link>
          </p>
        )}
      </section>

      <section
        aria-label="Browse items"
        aria-busy={loading}
        className="catalog"
      >
        {/* Only show the loader on the very first load */}
        {loading && !data && !error && (
          <p className="message" role="status">
            Loading items…
          </p>
        )}

        {!loading && error && (
          <div className="message">
            <p role="alert">{error}</p>
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !error && data && items.length === 0 && (
          <div className="message" role="status">
            <h2>
              {pagination?.total === 0
                ? "No items yet"
                : "No items on this page"}
            </h2>

            <p>
              {pagination?.total === 0
                ? "Items will appear here once they are added."
                : "Return to the first page to browse the catalog."}
            </p>

            {page > 1 && (
              <button type="button" onClick={() => goToPage(1)}>
                Back to first page
              </button>
            )}
          </div>
        )}

        {!error && items.length > 0 && (
          <>
            <p className="results" role="status">
              Showing {(pagination.page - 1) * pagination.limit + 1}
              {"–"}
              {Math.min(
                pagination.page * pagination.limit,
                pagination.total
              )}{" "}
              of {pagination.total} items
            </p>

            {/* Old items stay visible (dimmed) while the next page loads */}
            <div className={`item-grid${loading ? " is-loading" : ""}`}>
              {items.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          </>
        )}

        {!error && (
          <Pagination
            label="Catalog pages"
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