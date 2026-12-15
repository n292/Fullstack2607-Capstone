# ReviewHub
A community review site for movies, books, products, and places.
- Frontend: https://fullstack2607-capstone.netlify.app 
- Backend: https://fullstack2607-capstone.onrender.com

# Overview
ReviewHub helps people explore movies, books, products, and places through  reviews.

**Problem:** Reviews are spread across different platforms, making items difficult to compare.

**Goal:** Provide one place to browse items, check ratings, and  share reviews.

## Features
| # | Feature | What it does |
|---|---|---|
| 1 | Browse items | Public, paginated catalog showing each item's category, average rating, and review count.  |
| 2 | Item details | Public item page with the description, who added it, the average rating, and paginated reviews with author names. |
| 3 | Account access | Register, log in, and log out. Pages that need an account redirects  guests to login and bring them back afterwards. |
| 4 | Add an item | Signed-in users submit a title, category, and description. Duplicates  are rejected with a link to the existing item. |
| 5 | Create a review | One written review and one  rating from 1 to 5 per user per item. |
| 6 | My reviews | A paginated list of your own reviews with links to the items and Edit and Delete actions. |
| 7 | Edit a review | Only the author can change the rating and text. Edited reviews are marked edited. |
| 8 | Delete a review | Only the author can delete, after a confirmation dialog. Averages and counts update. |

## Tech Stack
| Layer | Technologies |
|---|---|
| Frontend | React 19, React Router 7, Vite 7, plain CSS |
| Backend | Node.js 22, Express 5 |
| Database | PostgreSQL (`pg` driver) |
| Auth | bcrypt password hashing ,  JWT bearer tokens  |
| Hosting | Netlify ,  Render  |
| Tools | npm, Git and GitHub, pgAdmin |


## Architecture overview
### System design

```mermaid
flowchart LR
    U["Browser<br/>React app on Netlify"] <-->|"HTTPS and JSON<br/>JWT token in header"| A["Express API<br/>on Render"]
    A <-->|"SQL queries"| D[("PostgreSQL<br/>on Render")]
```

- The frontend and API are separate deployments in one repository. In development, Vite forwards `/api` requests to the API.
- Login returns a signed token. A middleware verifies it on protected routes and sets the current user, and handlers take the author from the token, never from the request body.
- The database enforces the important rules: unique usernames, emails, and per-category item titles, one review per user per item, and valid ratings and text lengths. Averages and counts are calculated in queries, not stored.
- Every API error uses one shape (`{ error: { code, message, fields? } }`), which the forms use to show messages beside the right inputs.

### Data model
| Table | Purpose |
|---|---|
| `users` | Username, email, hashed password |
| `categories` | Movies, Books, Products, Places |
| `items` | Title and description, linked to its category and the user who added it |
| `reviews` | Rating and text, linked to one user and one item (unique together) |

### API

| Area | Routes |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Categories | `GET /api/categories` |
| Items | `GET` and `POST /api/items`, `GET /api/items/:id` |
| Reviews | `GET` and `POST /api/items/:id/reviews`, `GET`, `PATCH`, and `DELETE /api/reviews/:id` |
| Users | `GET /api/users/me/reviews` |


### Folder structure

```text
.
├── index.html
├── package.json
├── vite.config.js
├── .env.example
├── public/_redirects        # Netlify single-page-app fallback
├── server/
│   ├── index.js             # App setup, CORS, routers, error handler
│   ├── db.js                # PostgreSQL connection pool
│   ├── auth.js              # Token signing and auth middleware
│   ├── utils.js             # Error, pagination, and id helpers
│   ├── database.sql         # Schema and seed data
│   ├── setup.js             # Runs database.sql (db:setup, db:reset)
│   └── routes/              # auth, categories, items, reviews, users
└── src/
    ├── main.jsx
    ├── App.jsx              # Header and routes
    ├── api.js               # Fetch helper and token storage
    ├── auth/                # Login state and route guards
    ├── hooks/               # Data-fetching hook
    ├── components/          # Reusable pieces (forms, cards, dialog, pagination)
    └── pages/               # One file per screen
```

## Getting  started and how to run locally 
**Prerequisites:** Node.js 22.12+ and PostgreSQL.

```bash
git clone https://github.com/n292/Fullstack2607-Capstone.git
cd Fullstack2607-Capstone
npm install
createdb reviewhub ## or create database manually using pgadmin.
cp .env.example .env     
```
Edit `.env` with your `DATABASE_URL` and a   `JWT_SECRET` (32+ characters).
To generate JWT_SECRET use 

```bash
node -p "require('crypto').randomBytes(32).toString('hex')"
```
Then run 

```bash
npm run db:setup         
npm run dev              
```

`npm run db:reset` resets database  and starts fresh. `npm run build` followed by `npm start` serves the built site and API together on one port.
## Future improvements
- **Images:** pictures on items, using external storage.
- **Profile customization:** display name, bio, public profile pages, and password change.
- Search and filters by name and category.

## Author
Nikhil Kulkarni, Fullstack2607 capstone project.
