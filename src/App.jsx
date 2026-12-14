import { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useAuth } from "./auth/AuthContext.jsx";
import { GuestOnly, RequireAuth } from "./auth/RouteGuards.jsx";
import Browse from "./pages/Browse.jsx";
import ItemDetail from "./pages/ItemDetail.jsx";
import Login from "./pages/Login.jsx";
import MyReviews from "./pages/MyReviews.jsx";
import NewItem from "./pages/NewItem.jsx";
import Register from "./pages/Register.jsx";
import NewReview from "./pages/NewReview.jsx";
import EditReview from "./pages/EditReview.jsx";
function NotFound() {
  return (
    <main id="main" className="container">
      <section className="intro">
        <h1>Page not found</h1>
        <p>
          <Link to="/">Back to Browse</Link>
        </p>
      </section>
    </main>
  );
}

function SiteHeader() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [loggingOut, setLoggingOut] = useState(false);

 
  useEffect(() => {
    if (loggingOut && location.pathname === "/") {
      logout();
      setLoggingOut(false);
    }
  }, [loggingOut, location.pathname, logout]);

  function handleLogout() {
    navigate("/");
    setLoggingOut(true);
  }

  return (
    <header className="site-header">
      <div className="container header-content">
        <Link className="brand" to="/">
          ReviewHub
        </Link>

        <nav aria-label="Main navigation">
          <NavLink to="/" end>
            Browse
          </NavLink>

          
          {!loading &&
            (user ? (
              <>
                <NavLink to="/items/new">Add item</NavLink>
                <NavLink to="/my-reviews">My reviews</NavLink>
                <span className="nav-user">{user.username}</span>
                <button
                  type="button"
                  className="link-button"
                  onClick={handleLogout}
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login">Log in</NavLink>
                <NavLink to="/register">Register</NavLink>
              </>
            ))}
        </nav>
      </div>
    </header>
  );
}

export default function App() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <SiteHeader />

      <Routes>
        <Route path="/" element={<Browse />} />
        <Route path="/items/:itemId" element={<ItemDetail />} />

        <Route element={<GuestOnly />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

       
        <Route element={<RequireAuth />}>
          <Route path="/items/new" element={<NewItem />} />
          <Route path="/items/:itemId/reviews/new" element={<NewReview />} />
          <Route path="/reviews/:reviewId/edit" element={<EditReview />} />
          <Route path="/my-reviews" element={<MyReviews />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>

      <footer className="container site-footer">
        ReviewHub · Movies, books, products, and places
      </footer>
    </>
  );
}