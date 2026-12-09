import { Link, NavLink, Route, Routes } from "react-router-dom";
import Browse from "./pages/Browse.jsx";
import ItemDetail from "./pages/ItemDetail.jsx";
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

export default function App() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to catalog
      </a>

      <header className="site-header">
        <div className="container header-content">
          <Link className="brand" to="/">
            ReviewHub
          </Link>

          <nav aria-label="Main navigation">
            <NavLink to="/" end>
              Browse
            </NavLink>
          </nav>
        </div>
      </header>

      <Routes>
          <Route path="/" element={<Browse />} />
          <Route path="/items/:itemId" element={<ItemDetail />} />
          <Route path="*" element={<NotFound />} />
      </Routes>

      <footer className="container site-footer">
        ReviewHub · Movies, books, products, and places
      </footer>
    </>
  );
}