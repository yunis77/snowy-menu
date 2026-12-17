# SNOWY

SNOWY is a responsive restaurant menu, ordering, and table-management app. Local development uses Node.js's built-in SQLite driver. For a hosted deployment, set `DATABASE_URL` to use PostgreSQL; uploaded photos can be stored in Supabase Storage.

## Requirements

- Node.js 22.13 or newer and npm

## Install and run

```powershell
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). The first start creates `database/snowy.sqlite`, initializes the schema, adds 108 sample dishes across 12 categories and Tables 01–20, and creates the first administrator. Local development requires no database server or external credentials.

For local development, the generated first-admin email and password are saved once to `database/admin-credentials.txt`. Sign in at `/login.html` and save the password securely; the file and database are excluded from Git. The app generates and persists a private JWT secret locally. Hosted deployments must set `JWT_SECRET` themselves. An optional `.env` can override `PORT`, `DATABASE_FILE`, `UPLOAD_DIR`, `APP_ORIGIN`, and `JWT_SECRET`; `.env.example` lists supported settings.

Run `npm run dev` for automatic restart during development. Check `/api/health` for database status. Browse the menu at `/menu.html`, order at `/cart.html`, and manage the restaurant at `/login.html`.

## Free deployment on Vercel and Supabase

The project supports a free-tier deployment with Vercel for the Express app and Supabase Free for PostgreSQL and uploaded images. The first request initializes the hosted schema and seeds the sample menu, tables, and default restaurant settings. Local SQLite data is not uploaded; existing orders, administrator accounts, and menu edits are not transferred automatically.

1. Create a Supabase project on the Free plan and create a **public** Storage bucket named `menu-images`.
2. In Supabase, copy the PostgreSQL connection string using the connection pooler, the project URL, and the service-role key. Keep the service-role key private.
3. Import `yunis77/snowy-menu` into Vercel and keep the project root set to the repository root.
4. Add these environment variables to the Vercel project:
   - `DATABASE_URL` — the Supabase PostgreSQL connection-pooler URL.
   - `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` — used only by the backend to store images.
   - `JWT_SECRET` — a private random value at least 32 characters long.
   - `SNOWY_ADMIN_EMAIL`, `SNOWY_ADMIN_NAME`, and `SNOWY_ADMIN_PASSWORD` — the first administrator; the password must be at least 12 characters.
5. Deploy from Vercel. The app creates its schema and seeds the initial catalog on first startup. Sign in at `/login.html` with the administrator values you configured.

Local development continues to use SQLite and the local `uploads/` folder. Vercel and Supabase free tiers have usage limits; Supabase may pause a free project after a week without activity. Free hosting is suitable for a demo or small test, not guaranteed always-on production ordering. Supabase Free currently includes 500 MB of database and 1 GB of file storage.

## Paid deployment on Render

The root `render.yaml` configures SNOWY as a Node web service with a persistent disk for SQLite data, uploads, and a generated administrator password. The persistent disk requires a paid Render instance.

1. Push this project to a Git repository and connect it to Render using **New > Blueprint**.
2. Select the repository and deploy the `render.yaml` Blueprint.
3. Open the generated service URL. Sign in at `/login.html` with `owner@snowy.local` and the value of `SNOWY_ADMIN_PASSWORD` from the service's environment settings.
4. Change the administrator password after signing in and keep the service URL for sharing.

The app also uses Render's `RENDER_EXTERNAL_URL` automatically when generating menu QR links. To use a different admin email, change `SNOWY_ADMIN_EMAIL` in `render.yaml` before deployment.

## Data and backups

- Local SQLite data is stored in `database/snowy.sqlite` by default and survives application restarts.
- Local uploaded images are stored in `uploads/`; back up this directory along with the SQLite database.
- Hosted PostgreSQL data and Supabase Storage files are managed in their respective dashboards and should be backed up there.
- Menu prices are editable sample prices in IQD, not verified prices from an actual restaurant. Menu image URLs in the sample catalog use unique Pexels photographs.
- The database is seeded additively: existing category/name pairs are not duplicated or overwritten.
- Historical orders from a previously configured database are not imported automatically.

## API overview

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Check database status |
| POST | `/api/auth/login` | Public, rate-limited | Administrator sign-in |
| GET | `/api/menu` | Public | Search, filter, and sort available dishes |
| GET | `/api/menu/categories` | Public | List categories |
| GET | `/api/tables` | Public | List numbered tables and dine-in availability |
| GET/PATCH | `/api/tables` and `/api/tables/:id/status` | Admin | View active table orders and manage table status |
| POST/PATCH/DELETE | `/api/menu` and `/api/menu/:id` | Admin | Manage menu items |
| POST/PATCH/DELETE | `/api/menu/categories` and `/api/menu/categories/:id` | Admin | Manage categories |
| POST | `/api/orders` | Public, rate-limited | Create a persistent order |
| POST | `/api/orders/track` | Public | Track an order with order number and contact detail |
| GET | `/api/orders` | Admin | View recent orders and item snapshots |
| PATCH | `/api/orders/:id/status` | Admin | Update order status |
| GET/PATCH | `/api/settings` | Public/Admin | Read or update restaurant settings |
| POST | `/api/uploads` | Admin | Upload a JPEG, PNG, or WebP image (5 MB max) |
| DELETE | `/api/uploads/:filename` | Admin | Delete an unused uploaded image |
| GET | `/api/dashboard` | Admin | Dashboard counts and recent-order summary |

Admin requests use bearer tokens that expire after eight hours. Passwords are bcrypt-hashed. Admin users can also be provisioned with `npm run create-admin` by setting `SNOWY_ADMIN_EMAIL`, `SNOWY_ADMIN_NAME`, and `SNOWY_ADMIN_PASSWORD` in the process environment.

## Project layout

```text
frontend/          Static customer pages, admin/login pages, styles, and browser JavaScript
backend/
  config/          SQLite database, security, bootstrap, and upload configuration
  middleware/      Authentication, validation, and error handling
  routes/          REST endpoints
  services/        Menu and order persistence logic
  scripts/         Optional administrator provisioning
database/          SQLite schema, persistent database, and portable sample catalog
uploads/           Uploaded menu photos
```

## Ordering behavior

The browser stores only the customer's temporary cart in local storage. Checkout sends item IDs, quantities, and selected customizations to the API. The backend re-reads current prices and availability, validates priced options, reserves the selected table, and saves the order and item snapshots in a single SQLite transaction. The browser never supplies trusted prices. Completed dine-in orders move their table to **Needs cleaning**; rejected orders release it. Delivery fees are not configured, so the order total equals its menu subtotal.
