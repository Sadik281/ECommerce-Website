# Jontro ECommerce Website

An Express and MySQL marketplace with a static, responsive frontend.

## Frontend preview

From the repository root, run:

```powershell
python -m http.server 8080 --directory client
```

Open [http://localhost:8080](http://localhost:8080). Use the HTTP address so browser modules load correctly.

### Demo mode

Open [http://localhost:8080/?mock=1](http://localhost:8080/?mock=1) to use sample products without a backend. Sign in with a customer email such as `customer@example.com` and any demo password. The demo cart starts with two items. Cart changes, stock and orders persist within the browser tab.

Open [http://localhost:8080/?mock=0](http://localhost:8080/?mock=0) to switch back to the live API. Sign out of the demo session before signing into the live backend. Closing the demo tab clears its session data.

### Live API

1. Start MySQL/MariaDB on port `3306`.
2. Create `server/.env` with:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=ecommerce_db
JWT_SECRET=replace_with_a_long_random_secret
CORS_ORIGINS=http://localhost:8000,http://localhost:8080
```

Use your own MySQL username/password if the local server uses different credentials. `DB_NAME` must match the database name used by the application.

3. Install dependencies and start the backend:

```powershell
cd server
npm ci
node index.js
```

4. Open `http://localhost:5000/api/health`. A working database connection returns:

```json
{"status":"ok","database":"connected"}
```

If the database is missing, create it by running `server/schema.sql` in MySQL Workbench, phpMyAdmin SQL, or the MySQL CLI. The schema creates `ecommerce_db`, the users table, and all application tables.

5. Run `server/schema.sql` on a clean database copy. It is safe to run again because its tables use `CREATE TABLE IF NOT EXISTS`.
   For an existing database created before seller status management, run `server/migrations/001_add_seller_status.sql` once.
   For an existing database created before 3D model URLs, run `server/migrations/002_add_product_model_url.sql` once.
6. Create a seller account with ID `1`, then run `server/seed.sql` once to load sample products. `seed.sql` expects seller ID `1` to exist.
7. Serve `client` on port 8080 as shown above and open `http://localhost:8080/?mock=0`. The frontend uses `http://localhost:5000/api` by default. Change `BASE` in `client/js/api.js` if your backend uses another address.

For production, create a limited MySQL application user with `server/create_app_user.sql`, replace the placeholder password, and set `DB_USER`/`DB_PASSWORD` to that account. Set `CORS_ORIGINS` to the exact production frontend origin(s). Live login uses an `httpOnly` authentication cookie; the frontend no longer stores the live JWT in localStorage.

For Cloudflare Pages + Render + TiDB deployment, follow `cloudflare-render-tidb-deployment.md`.

## Manual testing

| Flow | Expected result |
| --- | --- |
| Catalog | Search, choose multiple categories and change pages. The URL and product count follow the filters. |
| Cart | Sign in as a customer, add a product, change its quantity and remove it. The badge and total update. |
| Checkout | Enter shipping details and place the order. The confirmation links to the order detail. |
| Orders | Open Orders from the navigation. The detail shows items, shipping information and the status timeline. |
| Payment status | On a placed order, use “Mark as paid” to call the backend's payment-status endpoint. This does not process a real payment. |
| Empty cart | Remove all items. The cart offers a link back to the catalog. |

## Automated checks

With Node.js 22 or later installed, run:

```powershell
node --test client/tests/shop.test.mjs client/tests/catalog.test.mjs
```

The tests cover combined category filters, multi-page catalog responses, and the demo cart, checkout, order history and payment-status flow. Live checkout requires a running backend and MySQL.

## Catalog behavior

The API returns 12 products per page without a total count and accepts one exact category per request. The frontend reads the matching API pages, combines selected categories and applies local sorting and filters before displaying pages of 12. This provides an accurate count for the current filters. Large catalogs would benefit from server-side counts and sorting.
