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

1. Configure the team's MySQL database and server environment. The database name should match `DB_NAME`.
2. In MySQL Workbench, create the users table using the team's existing setup, then run `server/schema.sql`. Run `server/seed.sql` once after a seller with ID 1 exists.
3. Start the backend from the repository root.

```powershell
cd server
npm ci
node index.js
```

4. Serve `client` on port 8080 as shown above and open `http://localhost:8080/?mock=0`. The frontend uses `http://localhost:5000/api` by default. Change `BASE` in `client/js/api.js` if your backend uses another address.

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
