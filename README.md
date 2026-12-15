# SpareSync - Industrial Spare Parts Discovery & Inventory

**SpareSync** is an industrial spare-parts discovery, private stock-tracking, and urgent fulfillment platform built for factories, industrial dealers, and repair shops operating across industrial zones (such as Hingna MIDC, MIHAN SEZ, and Butibori MIDC).

It helps maintenance teams quickly locate critical spares nearby during machine breakdowns, broadcast real-time **Line Down** alerts across local industrial zones, and settle reservations using digital GST bills or gate-pass pickup challans with atomic inventory deduction.

---

## Key Features

### 1. Buyer / Maintenance Team Dashboard
- **Forgiving Multi-Field Search**: Matches partial part names, OEM/model part numbers, categories, alternate aliases, supplier names, and industrial zones.
- **Distance-Ranked Catalog**: Uses Leaflet coordinates and browser geolocation (`Pick Buyer Location` / `Use GPS Distance`) to rank nearby suppliers by distance (`km`).
- **Quick Filters & Grid / List Switcher**: Filter by category (`All Categories`), `In Stock Only`, `Nearby / Fast Dispatch`, and `Verified OEM`, or switch between 3-column visual product cards and a scannable specification table.
- **Privacy-Safe Public Availability**: Reads from the `public_available_parts` SQL view, exposing boolean availability (`Available` / `Out of Stock`) and unit pricing without leaking suppliers' private internal stock counts.
- **28 Distinct Industrial Product Photos**: Maps parts by SKU, keyword, and deduplicated category pools via `partImageResolver.js` backed by local product photographs under `frontend-app/public/part-images/`.

### 2. Line Down - Urgent Requests Feed
- **1-Tap Urgent Broadcast**: Maintenance teams can broadcast critical **Line Down** or **Standard** part needs (`qty_needed`, category, part description) via `UrgentRequestModal`.
- **Live Zone Feed**: Displays active urgent broadcasts with zone filtering (`Industrial Zone` vs `Show All Industrial Zones`), distance estimates, `Commit & Share Stock`, and `Mark Fulfilled` workflows powered by Supabase Realtime (with local mock fallback).

### 3. Supplier / Factory Store Dashboard
- **Action-First Layout**:
  1. Store header with `+ Add Spare Part` modal and `Import CSV` (`papaparse` bulk import + template support)
  2. Live Urgent Requests Feed directly above the fold
  3. 2-column `Pending Hold Orders (Bill & Challan)` queue
  4. Private `Your Spare Parts Inventory` with live search, `All` / `In Stock` / `Out of Stock` chips, `+ Add Stock` quick-increment modal, `Edit`, and overflow `Delete` menu
  5. `Generated Digital Bills & Challans` history table
- **2-Column Part Drawer & Store Defaults**: Streamlined add/edit forms with collapsible store-level Leaflet map location and UPI QR defaults, plus drag-and-drop part image upload.

### 4. Transactional Billing & Challan Settlement
- **Hold & Reserve Flow**: Buyers reserve parts via `SlotDetails` and select settlement mode (`UPI`, `Challan / Pay on Pickup`, or `Online Gateway`).
- **Atomic Stock Deduction**: Approving a pending hold order executes the PostgreSQL `generate_bill_and_deduct_stock(...)` RPC (`FOR UPDATE` row lock) to verify `quantity >= qty_billed`, decrement internal stock atomically, and create the immutable bill record.

### 5. Multi-Language, Auth & Support
- Reactive global authentication (`Header.jsx` + `AuthPage.jsx`) ensuring immediate `LogOut` availability across all routes once signed in.
- Built-in multi-language selector (`LanguageSelector.jsx`), support chatbot widget (`ChatWidget.jsx`), analytics dashboard (`Analysis.jsx`), support/contact views, and an admin portal (`/admin-login`, `/admin`).

---

## Tech Stack

- **Frontend**: React (`^19.1.1`), Create React App (`react-scripts`), React Router (`^7.8.2`), Tailwind CSS, plain CSS design tokens
- **Maps & Geo**: Leaflet (`^1.9.4`), React-Leaflet (`^5.0.0`)
- **Database & Realtime**: Supabase (`@supabase/supabase-js` `^2.120.0`) / PostgreSQL with Row-Level Security (RLS) & PL/pgSQL RPCs, plus automatic local mock fallback (`mockStore.js`) when Supabase keys are omitted
- **CSV Bulk Import**: PapaParse (`^5.7.2`)
- **Backend API & Uploads**: Node.js, Express (`^5.1.0`), MongoDB / Mongoose (`^8.18.0`), JWT (`jsonwebtoken`), Bcrypt, Multer

---

## Repository Structure

```text
sparesync/
├── backend/                          # Express + MongoDB auth, slots/parts & upload server
│   ├── middleware/                   # JWT & admin authentication middleware
│   ├── models/                       # Mongoose schemas (User, ParkingSlot, Booking, Payment)
│   ├── routes/                       # API routes (/api/auth, /api/slots, /api/booking, /api/payment, /api/admin, /api/upload)
│   ├── utils/                        # Mongo connection, GridFS, email helpers
│   ├── server.js                     # Express entrypoint
│   └── package.json
├── frontend-app/                     # React frontend application
│   ├── public/
│   │   ├── part-images/              # 28 distinct industrial spare-part product photographs
│   │   ├── SpareSync icon.png        # App icon & navbar badge
│   │   ├── SpareSync Industrial Inventory Logo.png
│   │   └── Warehouse.png             # Home & Auth page backdrop
│   ├── src/
│   │   ├── components/
│   │   │   ├── billing/              # BillingModal, BillsHistoryView
│   │   │   ├── search-requests/      # UrgentRequestsFeed, UrgentRequestModal, SearchPartsView
│   │   │   ├── Header.jsx            # Sticky navbar with LanguageSelector & reactive LogOut
│   │   │   ├── HomePage.jsx          # Landing hero page
│   │   │   ├── AuthPage.jsx          # Login / Register & role-based dashboard router
│   │   │   ├── HostDashboard.jsx     # Supplier / Factory Store Dashboard
│   │   │   ├── UserDashboard.jsx     # Buyer / Maintenance Team Dashboard
│   │   │   ├── SlotList.jsx          # 4-tier Grid cards & specification table
│   │   │   └── SlotDetails.jsx       # Part detail view, map, urgency toggle & checkout
│   │   ├── lib/
│   │   │   └── supabaseClient.js     # Supabase client & env detection
│   │   ├── services/                 # partsService, requestsService, billingService, orgService, mockStore
│   │   ├── styles/                   # CSS stylesheets & global theme variables
│   │   ├── translations/             # Multi-language UI dictionaries
│   │   └── utils/                    # partImageResolver.js, csvImport.js
│   ├── .env.example
│   └── package.json
├── supabase/
│   ├── schema.sql                    # PostgreSQL tables, public_available_parts view, RPC & RLS policies
│   └── seed.sql                      # 5 sample organizations & 20 industrial spare parts (MIDC / MIHAN)
├── .env.example
└── README.md
```

---

## Database Setup (Supabase / PostgreSQL)

1. Open your Supabase project's **SQL Editor**.
2. Execute [`supabase/schema.sql`](supabase/schema.sql) to create:
   - `public.organizations` (`factory`, `dealer`, `repair_shop`)
   - `public.spare_parts` (private stock quantities per organization)
   - `public.urgent_requests` (`open`, `matched`, `fulfilled`, `is_line_down`)
   - `public.bills` (`upi`, `challan`, `gateway`)
   - `public.public_available_parts` view (`is_available = (quantity > 0)` without exposing raw stock quantities)
   - `public.generate_bill_and_deduct_stock(...)` transactional RPC with `FOR UPDATE` locking
   - Row-Level Security policies for all tables
3. Execute [`supabase/seed.sql`](supabase/seed.sql) to populate 5 industrial organizations and 20 seeded spare parts across Bearings, Proximity Sensors, V-Belts, Solenoid Valves, and PLC Modules.

> **Note**: If Supabase environment variables are not configured or left as placeholders, the frontend services automatically fall back to local mock/seeded state via `src/services/mockStore.js` so all workflows remain testable offline.

---

## Local Development Setup

### 1. Configure Environment Variables

Create `frontend-app/.env` (see `frontend-app/.env.example`):

```env
REACT_APP_SUPABASE_URL=https://your-project-ref.supabase.co
REACT_APP_SUPABASE_ANON_KEY=your-supabase-anon-key
REACT_APP_BACKEND_URL=http://localhost:5001
REACT_APP_ADMIN_PASSWORD=your-admin-password
```

Create `backend/.env`:

```env
PORT=5001
MONGO_URI=your-mongodb-connection-string
DB_NAME=sparesync
JWT_SECRET=your-jwt-secret
GEMINI_API_KEY=your-gemini-api-key
DATABASE_URL=your-supabase-postgres-connection-url
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 2. Install & Run Backend

```bash
cd backend
npm install
npm start
```

The Express API runs at `http://localhost:5001` (or `5000` if `PORT` is unset).

### 3. Install & Run Frontend

```bash
cd frontend-app
npm install
npm start
```

Open `http://localhost:3000` in your browser.

### 4. Production Build

```bash
cd frontend-app
npm run build
```

This outputs the optimized production bundle into `frontend-app/build/`.
