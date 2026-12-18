# Sahla — Project Documentation

Sahla is an eCommerce single-page application built as the ITI JavaScript final project.
It uses vanilla ES modules on the frontend, Parcel + Tailwind CSS v4 for building, and JSON Server as a mock backend.

## Contents

1. [Clone, Install, Run (Production)](#1-clone-install-run-production)
2. [Directory Structure](#2-directory-structure)
3. [Main Flow Diagram](#3-main-flow-diagram)
4. [Architecture](#4-architecture)
5. [Functionalities](#5-functionalities)
6. [Test Profiles](#6-test-profiles)
7. [API Endpoints](#7-api-endpoints)
8. [Author](#author)

---

## 1. Clone, Install, Run (Production)

**Prerequisites:** Git and Node.js (with npm). Parcel is a build-time tool, so it is installed by `install:all` and used during `npm start`.

### Steps

```bash
# 1. Clone the repository (SSH)
git clone git@github.com:AbdallaSamirKhalifa/JS-FP-E-Commerce.git

# Or with HTTPS
git clone https://github.com/AbdallaSamirKhalifa/JS-FP-E-Commerce.git

# 2. Enter the project root (where the main package.json is)
cd JS-FP-E-Commerce

# 3. Install dependencies in root, backend, and frontend (including dev deps for the build)
npm run install:all

# 4. Build the frontend and start the production server
npm start
```

Open **http://localhost:3000**.
The same server serves the built UI from `frontend/dist` and the API (`/users`, `/products`, `/orders`) including `backend/orders.middleware.js`.

Make sure ports **3000** (and **1234** for dev mode) are free before starting.

### What each root script does

| Script | Command | Purpose |
|---|---|---|
| `install:all` | `npm install --include=dev --prefix . && ... backend && ... frontend` | Installs root (`concurrently`), backend, and frontend dependencies including dev dependencies. |
| `build` | `npm run build --prefix frontend` | Runs `parcel build` and writes the production bundle to `frontend/dist`. |
| `start` | `npm run build --prefix frontend && npm run start:prod --prefix backend` | Builds the frontend, then starts JSON Server on port 3000 serving `frontend/dist` statically and the API. Rebuilds on every run. |
| `dev` | `concurrently ... "npm start --prefix backend" "npm run dev --prefix frontend"` | Development mode: API on 3000 (with `--watch`) and Parcel dev server on 1234 with live reload. |

Backend `start:prod` command:
`json-server db.json --port 3000 --middlewares ./orders.middleware.js --static ../frontend/dist`

Notes:
- Use `npm run dev` while editing the frontend; use `npm start` to run like a deployed app.
- `frontend/dist` is generated and gitignored; it is not committed.
- Production mode runs without `--watch`, so API/database changes are kept in `backend/db.json` until you reset it (for example `git checkout -- backend/db.json`).

---

## 2. Directory Structure

```text
final-project/
├── package.json                  Root scripts: install:all, build, start, dev
├── package-lock.json
├── .gitignore                    Ignores node_modules/, dist/, .parcel-cache/
├── backend/
│   ├── db.json                   JSON Server database: users, products, orders
│   ├── orders.middleware.js      Custom rules for GET /orders?productId= and POST /orders
│   ├── package.json              start (dev watch) and start:prod (static dist + API)
│   └── node_modules/
└── frontend/
    ├── index.html                Parcel entry: #root, local Font Awesome CSS, main.js
    ├── .postcssrc                Tailwind v4 PostCSS config
    ├── package.json              dev (parcel) and build (parcel build)
    ├── fontawsome/               Local Font Awesome assets (no CDN)
    ├── dist/                     Generated production bundle (gitignored)
    └── src/
        ├── main.js               Entry: imports styles and calls startApp()
        ├── app.js                Shell: layout, header/footer, cart drawer, nav refresh, global events
        ├── router.js             Hash router: route table, matchRoute(), startRouter()
        ├── config.js             API_URL, timeout, storage keys, categories, sort, page/stock limits
        ├── styles.css            Tailwind entry and small custom styles
        ├── controllers/          Page logic and guards (one controller per page + guards.js)
        ├── services/             Business flows, permission checks, caches, session, cart, orders
        ├── models/
        │   ├── entities/         Product, User, Order classes with validation and payload helpers
        │   └── api/              client.js (AJAX) + product.api.js, user.api.js, order.api.js
        ├── views/
        │   ├── pages/            Full page HTML templates (catalog, detail, checkout, admin, seller...)
        │   ├── layouts/          app-layout.view.js: header, footer, role-based nav links
        │   └── components/       Shared pure templates (cards, dialogs, tables, drawer, badges...)
        ├── errors/               ApiError, ValidationError, NotFoundError, UnauthorizedError, UnauthorizedActionError
        └── utils/                DOM, navigation, validation, storage, format, image, toast, dialog, auth, url helpers
```

<details>
<summary><strong>▶ Show folder roles (8 areas)</strong></summary>

| Area | Responsibility | Must not do |
|---|---|---|
| `views/` | Pure HTML-string builders; escape dynamic text with `escapeHTML`. | No fetch, no localStorage, no permission checks. |
| `controllers/` | Handle page rendering state, DOM events, and call services; call `navigation.helper.js` to navigate. | Never call `models/api` or `fetch()` directly. |
| `services/` | Multi-step flows, authorization checks, caching, cart and session logic. | Never render HTML or navigate. |
| `models/entities/` | Validate and normalize data (`Product`, `User`, `Order`). | No DOM or storage access. |
| `models/api/` | Only place that calls `fetch()`, always through `client.js`. | No business rules. |
| `utils/` | Pure/shared helpers (formatting, validation, storage wrapper, URL builders...). | No API calls or business rules. |
| `errors/` | Typed error classes branched with `instanceof`. | — |
| `backend/orders.middleware.js` | Server-side order rules: product filtering and atomic order creation with stock reduction. | — |

</details>

---

## 3. Main Flow Diagram

<details>
<summary><strong>▶ Show main flow diagrams (3)</strong></summary>

### 3.1 Application boot and request flow

```mermaid
flowchart TD
  A["Browser opens http://localhost:3000"] --> B["index.html loads Parcel JS/CSS bundle"]
  B --> C["main.js calls startApp()"]
  C --> D["Shell: layoutTemplate, header/footer, cart drawer, global event listeners"]
  C --> E["startRouter()"]
  E --> F["handleRoute() reads hash path"]
  F --> G["matchRoute(pathname)"]
  G -->|no match| H["404 message card in #app"]
  G -->|match| I{"route guard passes?"}
  I -->|no| J["Guard redirects to allowed route"]
  I -->|yes| K["Page controller show...()"]
  K --> L["Service layer: rules, permissions, cache"]
  L --> M["Entity class + API module"]
  M --> N["AJAX client: fetch, 10s timeout, ApiError"]
  N --> O["JSON Server :3000 + orders.middleware.js"]
  O --> P[("backend/db.json")]
  K --> Q["View template builds HTML string"]
  Q --> R["Rendered into #app"]
  L -. "cart" .-> S[("localStorage CART")]
  L -. "session" .-> T[("localStorage USER_SESSION")]
```

### 3.2 Shopping happy path

```mermaid
flowchart TD
  A["Guest or user opens #/ catalog"] --> B["Browse approved products: search, suggestions, category, sort, pagination"]
  B --> C["Open product detail #/products/:id"]
  C --> D["Pick quantity, then Add to cart or Buy now"]
  D --> E[("localStorage CART")]
  E --> F["Cart drawer: update quantity or remove items"]
  F --> G{"Logged in?"}
  G -->|"Guest"| H["Checkout disabled; Log in / Register save redirect /checkout"]
  H --> I["Login or Register (mock auth)"]
  I --> K
  G -->|"Active user"| K["Go to checkout #/checkout (requireCustomer)"]
  K --> L["Re-fetch cart products in one batch, sync prices and stock"]
  L --> M["Place order opens mock payment confirm dialog"]
  M --> N["POST /orders: middleware validates, snapshots title and unitPrice, computes total, lowers stock, writes db.json once"]
  N --> O["Confirmation dialog with order summary; cart cleared"]
  O --> P["#/orders: buyer sees own order history"]
```

### 3.3 Seller and admin flows

```mermaid
flowchart LR
  S1["User: Sell #/seller/products"] --> S2["Add / Edit own product (image file becomes Base64 data URL)"]
  S2 --> S3["New products are forced to pending"]
  S3 --> S4["Admin: Products section Approve or Reject"]
  S4 --> S5["Approved product appears in catalog"]
  S1 --> S6["Show orders for a product: #/seller/orders?productId=:id"]
  S1 --> S7["Delete own active product: soft delete isDeleted true"]

  A1["Admin logs in"] --> A2["#/admin standalone dashboard shell"]
  A2 --> A3["Dashboard / Users / Products / Orders tabs, lazy loaded once"]
  A3 --> A4["Approve / Reject / Delete products"]
  A3 --> A5["Ban / Unban users, Make admin / Make user (not self)"]
```

</details>

---

## 4. Architecture

**Style: layered MVC + services on the frontend, with a small middleware-enhanced mock REST backend.**

```text
View (HTML string) ← Controller (rendering state + events)
                          │
                          ▼
                      Service (rules, permissions, cache)
                      │                  │
                      ▼                  ▼
              Entity classes      API modules (product/user/order.api.js)
                                          │
                                          ▼
                                   client.js AJAX (fetch)
                                          │
                                          ▼
                          JSON Server + orders.middleware.js
                                          │
                                          ▼
                                     backend/db.json
```

Key parts:
- **Hash routing:** routes are `{ page, guard }` entries in `router.js`; dynamic route `/products/:id`; page context `{ params, query }`.
- **Route guards:** `guestOnly`, `requireAuth`, `shopOnly`, `requireCustomer`, `requireAdmin` redirect unauthorized visitors before the page controller runs.
- **Service-side permissions:** `utils/auth.helper.js` (`authorizeAdmin`, `authorizeSeller`, `authorizeUser`) plus ownership checks (`product.canManage(user)`, self checks in `user.service.js`) protect actions even if a button is tampered with.
- **Events:** delegated listeners on `document` for shell/admin actions, and page listeners registered once at module load with page-specific selectors. `app:refresh` is the single global shell refresh event (nav active link, cart count, layout mode, open cart drawer).
- **Categories of errors:** services/API throw `ValidationError`, `ApiError` (has `.status`), `NotFoundError`, `UnauthorizedError`, `UnauthorizedActionError`; controllers branch on `instanceof`.
- **HTTP client:** `AJAX` in `models/api/client.js` adds a 10-second timeout, converts network/HTTP failures to `ApiError`, handles `204`, and can return response headers (catalog pagination uses `X-Total-Count`).
- **Caching:** catalog pages/suggestions use an in-memory approved-products cache; admin sections lazy-load each list once and keep arrays in memory; own-product lookups use a seller cache.
- **Backend middleware:** `orders.middleware.js` handles the two things plain JSON Server cannot do: filtering orders by a product inside `items`, and creating a multi-item order with validation, snapshots, server-calculated total, and stock reduction in one `db.json` write.

### Route guards

| Route | Guard | Allowed |
|---|---|---|
| `#/` | `shopOnly` | Guest, active user |
| `#/products/:id` | `shopOnly` | Guest, active user |
| `#/login`, `#/register` | `guestOnly` | Guest |
| `#/checkout` | `requireCustomer` | Active non-admin user |
| `#/orders` | `requireCustomer` | Active non-admin user |
| `#/seller/products` | `requireCustomer` | Active non-admin user |
| `#/seller/orders` | `requireCustomer` | Active non-admin user |
| `#/admin` | `requireAdmin` | Admin |

Security note: this is a teaching/demo app. Guards and service checks run in the browser, passwords are not verified, and JSON Server exposes its API without authentication. Anyone with network access to port 3000 can call the API directly, so these permissions are not real server-side security.

---

## 5. Functionalities

| Area | Route | Who | What it does |
|---|---|---|---|
| Catalog | `#/` | Guest, User | Approved-only product grid; search with live in-memory suggestions, category filter, price sort, server pagination (9 per page), low-stock badge, loading/empty/error/retry states, and URL query state (`q`, `category`, `sort`, `page`). |
| Product detail | `#/products/:id` | Guest, User | Image, price, stock, low-stock/out-of-stock state, quantity stepper, Add to cart, Buy now, and suggested products; no login CTA. |
| Cart drawer | Global overlay | Guest, User | Right drawer on desktop, bottom sheet on mobile; quantity +/-, remove, subtotal and item count, empty state. Logged-in users get an active Go to checkout; guests get a disabled checkout plus Log in / Register links that save the checkout redirect. |
| Auth | `#/login`, `#/register` | Guest | Register (creates an active `user`), login (email + active check), logout, session persistence, redirect after login, and role-based navbar. |
| Checkout | `#/checkout` | User | Editable cart lines and order summary; batch re-fetch syncs prices and stock; mock-payment confirm dialog; places the order with `POST /orders`; confirmation dialog; clears the cart on success and keeps it on failure. |
| Buyer orders | `#/orders` | User | Own orders newest first with item snapshots (`title`, `unitPrice`), totals, and an Out of stock badge when an ordered product is unavailable or deleted. |
| Seller: My products | `#/seller/products` | User | Own products including soft-deleted ones; Add/Edit dialogs with image picker (Base64) and validation; status badges; new products go to `pending`; soft-delete active products with a confirm dialog; deleted products are view-only. |
| Seller: Product orders | `#/seller/orders?productId=:id` | User | Orders for one owned product with buyer name (batch lookup), quantity, and line total; loading/not-found/empty/error states; direct deep links supported. |
| Admin: Dashboard | `#/admin` | Admin | Standalone shell with stats excluding self, pending-products approval queue, overview lists, and retry on error. |
| Admin: Users | `#/admin` | Admin | All users except self; Make admin / Make user; Ban / Unban with a confirm dialog. |
| Admin: Products | `#/admin` | Admin | All products including pending, rejected, and deleted with badges; Approve, Reject, and soft Delete with confirm dialogs; deleted rows have no actions. |
| Admin: Orders | `#/admin` | Admin | Read-only list of all orders newest first with buyer names and item details. |
| Shared UI | App-wide | Guest, User, Admin | Mobile nav menu, admin bottom-sheet nav, card-based lists on small screens, body scroll lock while any overlay is open, Escape/overlay-click closing, and cart focus return. |

---

## 6. Test Profiles

| Field | Admin | User |
|---|---|---|
| Name | Admin User | Jane Doe |
| Email | `admin@example.com` | `jane@example.com` |
| Password | `admin123` | `user123` |
| Role | `admin` | `user` |
| Active | Yes | Yes |
| Id | 1 | 2 |

Note: mock auth ignores the password; only the email and active status matter. Use the Admin profile to test the `#/admin` dashboard, and the Jane profile to test the shop, cart, checkout, orders, and seller pages.

---

## 7. API Endpoints

Base URL: `http://localhost:3000` (`API_URL` in `frontend/src/config.js`). Requests time out after 10 seconds. The app never sends HTTP `DELETE`; deletes are `PATCH { isDeleted: true }`.

<details>
<summary><strong>▶ Show Products endpoints (6)</strong></summary>

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/products/:id` | Load one product (visibility checked in the service). |
| GET | `/products?id=1&id=2&...&status=approved&isDeleted=false` | Batch lookup of products (checkout sync, buyer order availability, suggestion fallback). |
| GET | `/products?status=approved&isDeleted=false&q=&category=&_sort=price&_order=asc&_page=1&_limit=9` | Paginated catalog search/filter/sort; total from `X-Total-Count` response header. |
| GET | `/products?...` (filters) | Generic filtered product search, own products (`sellerId`), admin product list, suggestions page. |
| POST | `/products` | Create a product; service forces `sellerId` to the logged-in user and `status: "pending"`. |
| PATCH | `/products/:id` | Edit own product fields; `PATCH { status }` to approve/reject (admin only); `PATCH { isDeleted: true }` for soft delete. |

</details>

<details>
<summary><strong>▶ Show Users endpoints (6)</strong></summary>

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/users` | Admin loads all users (self filtered out in service/controller). |
| GET | `/users/:id` | Load one user. |
| GET | `/users?id=2&id=3&...` | Batch user lookup for seller order buyer names. |
| GET | `/users?email=...` | Login lookup by email. |
| POST | `/users` | Register a new account; service forces `role: "user"` and `isActive: true`. |
| PATCH | `/users/:id` | Ban (`isActive: false`), unban (`isActive: true`), or change role (`admin`/`user`); self-targeting rejected in the service. |

</details>

<details>
<summary><strong>▶ Show Orders endpoints (4)</strong></summary>

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/orders` | Admin loads all orders (newest first in the UI). |
| GET | `/orders?userId=2` | Buyer order history for one user. |
| GET | `/orders?productId=1` | **Middleware:** orders whose `items` contain that product (seller product orders). |
| POST | `/orders` | **Middleware:** create an order and lower stock atomically. |

</details>

<details>
<summary><strong>▶ Show POST /orders rules</strong></summary>

- Client body: `{ "userId": 2, "items": [{ "productId": 1, "quantity": 2 }] }`.
- Validates body shape, positive whole-number quantities, unique products per order, product existence, `status === "approved"` and not `isDeleted`, and `quantity <= stock`. Any failure returns `400 { "message": "..." }` and changes nothing.
- Fills each item's `title` and `unitPrice` from the current product (ignoring client values) and calculates `totalAmount` on the server.
- Applies all stock reductions and inserts the order, then calls `db.write()` once; returns `201` with the created order `{ id, userId, items, totalAmount }`.

</details>

---

## Author

**Author:** Abdalla Samir Khalifa — GitHub: [AbdallaSamirKhalifa](https://github.com/AbdallaSamirKhalifa) · ITI JavaScript Final Project.
