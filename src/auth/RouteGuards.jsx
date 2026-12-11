import { Navigate, Outlet, useLocation, useSearchParams } from "react-router-dom";
import { safeReturnTo } from "../utils.js";
import { useAuth } from "./AuthContext.jsx";

function CheckingSession() {
  return (
    <main id="main" className="container">
      <p className="message" role="status">
        Loading…
      </p>
    </main>
  );
}

export function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <CheckingSession />;

  if (!user) {
    const returnTo = location.pathname + location.search;
    return (
      <Navigate to={`/login?returnTo=${encodeURIComponent(returnTo)}`} replace />
    );
  }

  return <Outlet />;
}

export function GuestOnly() {
  const { user, loading } = useAuth();
  const [searchParams] = useSearchParams();

  if (loading) return <CheckingSession />;

 
  if (user) {
    return <Navigate to={safeReturnTo(searchParams.get("returnTo"))} replace />;
  }

  return <Outlet />;
}