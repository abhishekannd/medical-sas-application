# SS Pharma — B2B Ordering Platform

Full-stack B2B pharmaceutical ordering platform built with **Laravel 9 REST API**, **React (Vite + Tailwind CSS)**, and **MySQL (`medical-application`)**, following the 13-page **SS Pharma B2B Ordering Platform Blueprint**.

## Architecture

- **`backend/`** — Laravel 9 REST API with Laravel Sanctum authentication, strict RBAC middleware (`RoleMiddleware`), automated multi-vendor order routing (`OrderRoutingService`), GST-ready consolidated billing exclusively under **SS Pharma** (`InvoiceConsolidationService`), and omni-channel notification logging (`NotificationService`).
- **`frontend/`** — Responsive React 19 + Vite + Tailwind CSS v3 + Recharts + Lucide Icons web application with dedicated portals for **Buyers**, **Sellers (Distributors)**, and **SS Pharma Admin**.
- **Database** — MySQL `medical-application` (configured in `backend/.env`).

## Running Locally (Windows / XAMPP)

1. Ensure XAMPP MySQL is running with database `medical-application`.
2. **Start Laravel API Server** (Terminal 1):
   ```powershell
   cd g:\SAS-Application\backend
   C:\xampp\php\php.exe artisan serve --port=8000
   ```
3. **Start React Frontend** (Terminal 2):
   ```powershell
   cd g:\SAS-Application\frontend
   npm run dev
   ```
4. Open **`http://localhost:5173`** in your browser.

*(Vite automatically proxies `/api` requests to `http://127.0.0.1:8000`.)*

## Re-seed Database Anytime

```powershell
cd g:\SAS-Application\backend
C:\xampp\php\php.exe artisan migrate:fresh --seed
```

## Demo Login Accounts

Password for all demo accounts: **`password`**

| Role | Firm / Name | Email | Notes |
| --- | --- | --- | --- |
| **SS Pharma Admin** | SS Pharma HQ | `admin@sspharma.in` | Central Oversight, Routing Tree, Consolidated Billing, Analytics |
| **Buyer (Retailer)** | Gupta Medical Store | `buyer@sspharma.in` | Lucknow, UP (Intra-state CGST + SGST) |
| **Buyer (Semi-Wholesaler)** | Arogya Semi-Wholesalers | `arogya@sspharma.in` | Varanasi, UP |
| **Buyer (Inter-state)** | Metro Health Chemist | `metro@sspharma.in` | Jaipur, RJ (Inter-state IGST) |
| **Seller (Distributor)** | Apex Medico Distributors | `apex@sspharma.in` | Cipla, Sun Pharma, Abbott India |
| **Seller (Distributor)** | Medlife Wholesale Hub | `medlife@sspharma.in` | Mankind, Alkem, Lupin |
| **Seller (Distributor)** | Global Care Pharma Supply | `globalpharma@sspharma.in` | Dr. Reddy's, Zydus, Lupin, Cipla |
| **Seller (Pending)** | Shree Balaji Pharma Agencies | `pending.seller@sspharma.in` | Blocked until Admin approves in Users & Approvals |

## Blueprint Security & Compliance Highlights

- **Strict Capability Matrix (RBAC):** Buyers can only place orders; Sellers can only manage their own inventory/stock and fulfill routed sub-orders; only SS Pharma Admin can generate final consolidated invoices and view platform analytics.
- **Proprietary Data Isolation:** Buyer catalog, cart, order, and invoice responses strip `seller_id` and distributor names. Sellers only see their own medicines and routed sub-orders.
- **Exclusively SS Pharma Billing:** All consolidated GST tax invoices (HSN, Batch, Expiry, MRP, PTR, CGST/SGST or IGST, Round-Off, DL No., GSTIN) are issued exclusively under **SS Pharma**.
- **Environment Note:** PHP `8.0.30` (from XAMPP) requires Laravel 9 (`composer.json` includes `audit.block-insecure: false` and `policy.advisories.block: false`). For production deployment, upgrading to **PHP 8.2+ and Laravel 11+** is strongly recommended for active security patches.
