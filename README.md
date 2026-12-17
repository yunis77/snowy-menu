# SNOWY

SNOWY is a responsive restaurant menu, ordering, and table-management app. The Express backend uses Node.js's built-in SQLite driver; it creates and seeds a persistent local database automatically. Uploaded menu photos are stored on the server filesystem.

## Requirements

- Node.js 22.13 or newer and npm

## Install and run

```powershell
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). The first start creates `database/snowy.sqlite`, initializes the schema, adds 108 sample dishes across 12 categories and Tables 01–20, and creates the first administrator. No database server, SQL commands, or external credentials are needed.

The generated first-admin email and password are saved once to `database/admin-credentials.txt`. Sign in at `/login.html` and save the password securely; the file and database are excluded from Git. The app generates and persists a private JWT secret automatically. An optional `.env` can override `PORT`, `DATABASE_FILE`, `UPLOAD_DIR`, `APP_ORIGIN`, and `JWT_SECRET`; `.env.example` lists supported settings.

Run `npm run dev` for automatic restart during development. Check `/api/health` for database status. Browse the menu at `/menu.html`, order at `/cart.html`, and manage the restaurant at `/login.html`.

## Deploy on Render

The root `render.yaml` configures SNOWY as a Node web service with a persistent disk for SQLite data, uploads, and a generated administrator password. The persistent disk requires a paid Render instance.

1. Push this project to a Git repository and connect it to Render using **New > Blueprint**.
2. Select the repository and deploy the `render.yaml` Blueprint.
3. Open the generated service URL. Sign in at `/login.html` with `owner@snowy.local` and the value of `SNOWY_ADMIN_PASSWORD` from the service's environment settings.
4. Change the administrator password after signing in and keep the service URL for sharing.

The app also uses Render's `RENDER_EXTERNAL_URL` automatically when generating menu QR links. To use a different admin email, change `SNOWY_ADMIN_EMAIL` in `render.yaml` before deployment.

## Data and backups

- SQLite data is stored in `database/snowy.sqlite` by default and survives application restarts.
- Uploaded images are stored in `uploads/`; back up this directory along with the SQLite database.
- Menu prices are editable sample prices in IQD, not verified prices from an actual restaurant. Menu image URLs in the sample catalog use unique Pexels photographs.
- The database is seeded additively: existing category/name pairs are not duplicated or overwritten.
- Historical orders from a previously configured database are not imported automatically.

## API overview

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Check SQLite status |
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
