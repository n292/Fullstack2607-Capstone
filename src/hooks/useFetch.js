import { useEffect, useState } from "react";

// Keeps the previous data while a new request is loading.
// Errors carry `.status` so pages can tell a 404 from other failures.
export default function useFetch(url) {
  const [state, setState] = useState({
    data: null,
    loading: true,
    error: null,
  });
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    setState((current) => ({ ...current, loading: true, error: null }));

    fetch(url, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          const body = await response.json().catch(() => null);
          const error = new Error(
            body?.error?.message || "Something went wrong. Please try again."
          );
          error.status = response.status;
          throw error;
        }

        return response.json();
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          setState({ data, loading: false, error: null });
        }
      })
      .catch((error) => {
        if (controller.signal.aborted || error.name === "AbortError") return;
        setState((current) => ({ ...current, loading: false, error }));
      });

    return () => controller.abort();
  }, [url, retryCount]);

  return { ...state, retry: () => setRetryCount((count) => count + 1) };
}