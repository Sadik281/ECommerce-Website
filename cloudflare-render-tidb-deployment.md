# Cloudflare Pages + Render + TiDB deployment

## Architecture

```text
Cloudflare Pages -> static client/
Render Web Service -> Express server/
TiDB Cloud Serverless -> MySQL-compatible database
```

## 1. TiDB database

1. Create a TiDB Cloud Serverless cluster.
2. Create database `ecommerce_db`.
3. Create database user/password.
4. Save host, port `4000`, database, user, password.
5. Run `server/schema.sql` against the database.
6. Run migrations:
   - `server/migrations/001_add_seller_status.sql`
   - `server/migrations/002_add_product_model_url.sql`
   - `server/migrations/003_add_wishlist.sql`
7. Use TLS. TiDB Serverless requires `DB_SSL=true`.

MySQL CLI example:

```powershell
mysql -h <tidb-host> -P 4000 -u <tidb-user> -p --ssl-mode=REQUIRED ecommerce_db < server/schema.sql
```

If `schema.sql` cannot create database because of user permissions, create `ecommerce_db` in TiDB Console and run table statements without `CREATE DATABASE/USE`.

## 2. Render backend

1. Push repository to GitHub.
2. Render Dashboard -> New -> Blueprint.
3. Select repository and `render.yaml`.
4. Set secret environment variables:
   - `DB_HOST=<tidb-host>`
   - `DB_PORT=4000`
   - `DB_USER=<tidb-user>`
   - `DB_PASSWORD=<tidb-password>`
   - `DB_NAME=ecommerce_db`
   - `DB_SSL=true`
   - `JWT_SECRET=<long-random-secret>`
   - `CORS_ORIGINS=https://<cloudflare-pages-domain>`
5. Deploy.
6. Test:

```powershell
curl https://<render-service>.onrender.com/api/health
```

Expected:

```json
{"status":"ok","database":"connected"}
```

Render free web service sleeps after inactivity. First request may take 30-60 seconds.

## 3. Cloudflare Pages frontend

1. Cloudflare Dashboard -> Workers & Pages -> Create application -> Pages -> Connect Git.
2. Select repository/branch.
3. Build command:

```bash
bash cloudflare-pages-build.sh
```

4. Build output directory:

```text
client
```

5. Environment variable:

```text
JONTRO_API_BASE=https://<render-service>.onrender.com/api
```

6. Deploy.
7. Cloudflare Pages domain:

```text
https://<project>.pages.dev
```

The build script replaces `__JONTRO_API_BASE__` in `client/js/api.js`.

## 4. Update Render CORS

Set:

```text
CORS_ORIGINS=https://<project>.pages.dev
```

If custom domain:

```text
CORS_ORIGINS=https://<project>.pages.dev,https://shop.yourdomain.com
```

Exact HTTPS origins only. No trailing slash.

## 5. Custom domain

Cloudflare Pages:

1. Pages project -> Custom domains.
2. Add `shop.yourdomain.com`.
3. Cloudflare DNS/SSL handles HTTPS.

Render:

1. Web Service -> Settings -> Custom Domains.
2. Add `api.yourdomain.com`.
3. Create DNS CNAME.
4. Render managed HTTPS.

Then set:

```text
JONTRO_API_BASE=https://api.yourdomain.com/api
CORS_ORIGINS=https://shop.yourdomain.com
```

## 6. Post-deploy test

1. Cloudflare frontend loads.
2. `/api/health` connected.
3. Catalog products load.
4. Register/login.
5. Auth cookie `HttpOnly`, `Secure`, `SameSite=None`.
6. Customer admin API -> 403.
7. Customer pay endpoint -> 403.
8. Cart/checkout/orders/wishlist.
9. 3D GLB/HDRI load.
10. Shared rendering settings URL.
11. Mobile drawer/search.
12. Bad CORS origin blocked.
13. Login 10+ attempts -> 429.
