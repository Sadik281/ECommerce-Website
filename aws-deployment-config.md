# AWS deployment configuration

This project is code/config ready for AWS App Runner + RDS MySQL + Amplify Hosting.

## Amplify Hosting

- Connect the GitHub repository.
- Set app root to repository root.
- Set build spec to `amplify.yml`.
- Set environment variable `JONTRO_API_BASE` to the App Runner HTTPS API URL ending in `/api`.
- Add custom domain in Amplify Console; Amplify manages HTTPS.
- `amplify.yml` injects `JONTRO_API_BASE` into `client/js/api.js` and adds static CSP/security headers.

## App Runner backend

- Use `server/Dockerfile` or App Runner source runtime `server/apprunner.yaml`.
- Set source directory to `server` when using source runtime.
- Set environment variables:
  - `PORT=5000`
  - `NODE_ENV=production`
  - `DB_HOST`
  - `DB_PORT`
  - `DB_USER`
  - `DB_PASSWORD`
  - `DB_NAME`
  - `JWT_SECRET`
  - `CORS_ORIGINS=https://your-amplify-domain`
- App Runner managed HTTPS is enabled by default.
- For private RDS access, configure an App Runner VPC connector and private subnet/security group.

## RDS MySQL

- Create RDS MySQL private subnet database.
- Run `server/schema.sql`.
- Run `server/migrations/001_add_seller_status.sql`.
- Run `server/migrations/002_add_product_model_url.sql`.
- Run `server/migrations/003_add_wishlist.sql`.
- Create app user with `server/create_app_user.sql`, replace placeholder password.
- Set RDS security group to allow App Runner VPC connector traffic only.

## Custom domain

- Amplify Console: add custom domain for frontend.
- Route 53: point frontend domain to Amplify.
- App Runner custom domain: optional API subdomain.
- CORS_ORIGINS must include exact frontend HTTPS origin.
