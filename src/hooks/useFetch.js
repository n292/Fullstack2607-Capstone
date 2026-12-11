import { useEffect, useState } from "react";
import { api } from "../api.js";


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

    api(url, { signal: controller.signal })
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