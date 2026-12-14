import { useState } from "react";
import { ApiError, api } from "../api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import ConfirmDialog from "./ConfirmDialog.jsx";

export default function DeleteReviewButton({ reviewId, itemTitle, onDeleted }) {
  const { logout } = useAuth();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function close() {
    setConfirming(false);
    setError("");
  }

  async function handleConfirm() {
    setBusy(true);
    setError("");

    try {
      await api(`/api/reviews/${reviewId}`, { method: "DELETE" });
    } catch (requestError) {
      
      if (requestError instanceof ApiError && requestError.status === 401) {
        logout();
        return;
      }

      
      const alreadyGone =
        requestError instanceof ApiError && requestError.status === 404;

      if (!alreadyGone) {
        setError(
          requestError instanceof ApiError
            ? requestError.message
            : "We couldn't reach the server. Please try again."
        );
        setBusy(false);
        return;
      }
    }

    setBusy(false);
    setConfirming(false);
    onDeleted();
  }

  return (
    <>
      <button
        type="button"
        className="danger-outline"
        aria-label={`Delete your review of ${itemTitle}`}
        onClick={() => setConfirming(true)}
      >
        Delete
      </button>

      {confirming && (
        <ConfirmDialog
          title="Delete this review?"
          confirmLabel="Delete review"
          busyLabel="Deleting…"
          busy={busy}
          error={error}
          onConfirm={handleConfirm}
          onCancel={close}
        >
          <p>
            Your review of <strong>{itemTitle}</strong> will be removed for
            everyone. This can't be undone.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}