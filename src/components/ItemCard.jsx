import { Link } from "react-router-dom";
import Rating from "./Rating.jsx";

export default function ItemCard({ item }) {
  return (
    <article className="item-card">
      <span className="category">{item.category}</span>

      <h2>
        <Link to={`/items/${item.id}`}>{item.title}</Link>
      </h2>

      <p className="description">{item.description}</p>

      <div className="rating">
        <Rating
          averageRating={item.averageRating}
          reviewCount={item.reviewCount}
        />
      </div>
    </article>
  );
}