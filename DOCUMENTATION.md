# SS Pharma — B2B Ordering Platform Documentation

> **⚠️ Current Deployment Notice (Temporary Local Tunnel Mode):**
> - **Frontend UI:** Hosted live on Netlify at **https://ss-pharma-b2b.netlify.app**
> - **Backend API & MySQL Database (`medical-application`):** Currently running **locally on the host PC** and exposed temporarily via a free **Cloudflare Quick Tunnel** (`https://search-tell-relate-supplements.trycloudflare.com/api`).
> - **Important:** This live demo works **only while the host PC, XAMPP MySQL, Laravel server (`127.0.0.1:8000`), and `cloudflared.exe` remain running**. Once the backend is deployed to **MilesWeb** (or another PHP/MySQL server) and `VITE_API_URL` is updated in Netlify, the platform will run **24×7 independently**.

---

## 1. System Overview & Architecture

**SS Pharma** is a managed tripartite B2B pharmaceutical ordering platform connecting **Buyers (Retailers & Semi-Wholesalers)**, **Sellers (Independent Distributors)**, and **SS Pharma Admin** under one unified procurement and consolidated GST billing system.

- **Backend (`backend/`):** Laravel 9 REST API (PHP 8.0.30, Laravel Sanctum token authentication, strict RBAC middleware).
- **Frontend (`frontend/`):** React 19 + Vite + Tailwind CSS v3 + Recharts + Lucide Icons (mobile-responsive web app).
- **Database:** MySQL (`medical-application`) with 18 tables (14 core business tables + 4 Laravel system tables).

---

## 2. Demo Login Accounts

| Role | Name / Firm | Email | Password |
| :--- | :--- | :--- | :--- |
| **Buyer (Retailer)** | Sushant Mishra · Gupta Medical Store | `sushantmishra@gmail.com` | `Sushant@1234` |
| **Seller (Distributor)** | Abhishek Anand · Apex Medico Distributors | `abhishekanand@gmail.com` | `Abhishek@1234` |
| **SS Pharma Admin** | Abhishek Anand · Central Control Hub | `admin.abhishekanand@gmail.com` | `Abhishek@1234` |

**Additional Seeded Accounts (Password: `password`):**
- Buyers: `arogya@sspharma.in` (Semi-Wholesaler, UP), `metro@sspharma.in` (Retailer, Jaipur RJ — tests Inter-State IGST)
- Sellers: `medlife@sspharma.in`, `globalpharma@sspharma.in`
- Pending Seller (Approval Demo): `pending.seller@sspharma.in` (blocked until Admin approves)

---

## 3. End-to-End Platform Workflow

### Step 1: Seller Adds & Manages Inventory (`Seller Portal`)
1. Login as Seller (`abhishekanand@gmail.com`).
2. Go to **My Inventory** (`/seller/inventory`).
3. Click **+ Add Medicine** to list medicines with Company, Category, Composition/Salt, HSN Code, Pack Size, Batch Number, Expiry Date, MRP, PTR, GST Rate (`0%`, `5%`, `12%`, `18%`, `28%`), Stock Qty, MOQ, and optional **Product Image** (JPG/PNG/WebP, max 2MB).
4. Sellers can update stock quantities inline and filter by **Low Stock**, **Expiring ≤ 90d**, or **Out of Stock**.
5. **Data Isolation:** Each seller can view and modify **only** their own inventory.

### Step 2: Buyer Browses & Places Unified Order (`Buyer Portal`)
1. Login as Buyer (`sushantmishra@gmail.com`).
2. Go to **Medicine Catalog** (`/buyer/catalog`).
   - Search by medicine name, composition/salt, or HSN; filter by Company, Category, Stock availability; sort by Name, PTR, or Margin %.
   - Changing the quantity updates the live **`PTR Rate (Qty × Unit PTR)`** total on the card.
   - Buyer **never** sees which distributor supplies the item.
3. Add medicines from multiple companies into **one Unified Cart** (`/buyer/cart`).
4. Select **Payment Method** — **Cash on Delivery (COD)** *(default)*, **UPI on Invoice**, **NEFT / RTGS**, or **15-Day B2B Credit** — confirm delivery address, and click **Place Unified Order**.

### Step 3: Automated Routing Engine (Backend System Rule)
On checkout, `OrderRoutingService` runs atomically inside a database transaction:
1. Validates stock and MOQ for every cart item.
2. Creates a single master **Order** (`SSP-YYYY-XXXX`) for the Buyer.
3. Automatically splits line items **distributor-wise** into isolated **Sub-Orders** (`SSP-YYYY-XXXX-S1`, `-S2`, etc.).
4. Deducts stock and triggers **Low Stock Alerts** if remaining stock crosses threshold.
5. Dispatches omni-channel notifications (`in_app`, `whatsapp`, `sms`, `email`) to Buyer, each routed Seller, and Admin.

### Step 4: Seller Fulfills Routed Sub-Order (`Seller Portal`)
1. Seller opens **Routed Sub-Orders** (`/seller/orders`).
2. Sees **only** the line items routed to their distributorship, with delivery destination **`SS Pharma Central Hub`**.
3. Updates status: **Accept Order** → **Start Packing** → **Dispatch to Hub** (with Courier Name, Tracking/Challan No., and Dispatch Note).

### Step 5: Admin Consolidates & Generates Exclusively `SS Pharma` GST Bill (`Admin Panel`)
1. Login as Admin (`admin.abhishekanand@gmail.com`).
2. **Order Ops & Routing** (`/admin/orders`):
   - Inspects the master order and all routed distributor sub-orders.
   - Clicks **Mark Received at Hub** as each distributor's stock arrives.
   - Clicks **Generate SS Pharma Bill** to create a single consolidated GST Tax Invoice issued **exclusively under the name `SS Pharma`** (auto-computing **CGST + SGST** for intra-state buyers or **IGST** for inter-state buyers, HSN, batch, expiry, DL No., GSTIN, and round-off — with **zero distributor identity** on the bill).
3. **Consolidated Billing** (`/admin/invoices`): View/Print PDF invoice and **Record Pay** (`COD`, `UPI`, `NEFT/RTGS`, `CHEQUE`, etc.) for partial or full settlement.
4. **Logistics** (`/admin/logistics`): Update hub-to-buyer delivery (`Collected → Dispatched → Delivered`) with tracking number.
5. **Stock & Expiry** (`/admin/inventory`), **Users & Approvals** (`/admin/users`), **Comms Log** (`/admin/communications`), and **SS Pharma Settings** (`/admin/settings`).

---

## 4. Capability & Security Matrix

| Capability | Buyer | Seller | SS Pharma Admin |
| :--- | :---: | :---: | :---: |
| Add / Edit Medicine Inventory & Stock | ✗ | ✓ | ✗ |
| Browse Unified Catalog & Place Orders | ✓ | ✗ | ✗ |
| Automated Order Splitting & Routing | System Rule | System Rule | Oversight |
| Dispatch Routed Sub-Orders to Hub | ✗ | ✓ | Mark Received |
| Generate Final Consolidated `SS Pharma` Bill | ✗ | ✗ | ✓ |
| Platform Analytics, Approvals & Comms Log | ✗ | ✗ | ✓ |

Unauthorized cross-role API calls return **`403 Forbidden`**.

---

## 5. How to Run Locally (Windows / XAMPP)

Ensure **XAMPP MySQL** is running with database `medical-application`.

1. **Terminal 1 — Laravel API:**
   ```powershell
   cd g:\SAS-Application\backend
   C:\xampp\php\php.exe artisan serve --host=127.0.0.1 --port=8000
   ```
2. **Terminal 2 — React Frontend (for local `http://localhost:5173`):**
   ```powershell
   cd g:\SAS-Application\frontend
   npm run dev
   ```
3. **Optional Terminal 3 — Temporary Tunnel (only if connecting local backend to Netlify):**
   ```powershell
   g:\SAS-Application\cloudflared.exe tunnel --url http://127.0.0.1:8000 --no-autoupdate
   ```
   Copy the generated `https://*.trycloudflare.com` URL, append `/api`, set it as `VITE_API_URL` in Netlify, and trigger a redeploy.

---

## 6. Permanent 24×7 Production Deployment

1. **Backend (`backend/`) on MilesWeb / PHP+MySQL Hosting:**
   - Clone `https://github.com/abhishekannd/medical-sas-application.git` via cPanel Git™ Version Control.
   - Point subdomain (e.g., `https://api.yourdomain.com`) document root to `backend/public`.
   - Configure `backend/.env` with live MySQL credentials (`APP_ENV=production`, `APP_DEBUG=false`).
   - Run `composer install --no-dev --optimize-autoloader`, `php artisan key:generate`, `php artisan migrate --seed --force`, and `php artisan storage:link`.
2. **Frontend (`frontend/`) on Netlify:**
   - Already connected to `abhishekannd/medical-sas-application` (`main` branch) via `netlify.toml`.
   - Update `VITE_API_URL` in Netlify **Environment variables** to `https://api.yourdomain.com/api` and trigger **Deploy site**.
