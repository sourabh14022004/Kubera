# Kubera — Robotics Club Inventory Management System

Kubera is a full-stack web application built to manage the physical inventory of a university robotics club. It tracks electronic components and equipment across a physical storage system of color-coded racks and drawers, handles member checkouts and returns, maintains a full audit trail of inventory movements, and enforces role-based access control across all operations.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Core Concepts](#core-concepts)
  - [Storage System](#storage-system)
  - [Components & Assets](#components--assets)
  - [Inventory Movements & Loans](#inventory-movements--loans)
  - [Users & Roles](#users--roles)
- [Data Model](#data-model)
- [API Modules](#api-modules)
- [Frontend Pages](#frontend-pages)
- [Authentication](#authentication)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Backend Setup](#backend-setup)
  - [Frontend Setup](#frontend-setup)
- [Environment Variables](#environment-variables)
- [Role Hierarchy & Permissions](#role-hierarchy--permissions)

---

## Overview

Kubera solves a real, physical problem: tracking hundreds of electronic components (resistors, Arduinos, sensors, motor drivers, etc.) that are shared among club members. Without a system like this, items get lost, stock counts drift, and no one knows who last borrowed what.

Key capabilities:

- **Physical location tracking** — every component is mapped to a specific rack and drawer using human-readable location codes like `GREEN-R03-C01-D02`
- **Dual inventory tracking modes** — *bulk* components (e.g., resistors counted by quantity) and *individual* assets (e.g., serialized Arduino boards with asset tags)
- **Full audit trail** — every stock-in, checkout, return, adjustment, damage, or retirement is recorded as an `InventoryMovement`
- **Member loan management** — formal borrow/return cycles with due dates and write-off support
- **Role-based access control** — fine-grained permissions enforced at the API level

---

## Tech Stack

### Backend

| Layer | Technology |
|---|---|
| Runtime | Node.js (ESM) |
| Framework | Express 5 |
| Language | TypeScript 7 |
| ORM | Prisma 7 |
| Database | PostgreSQL (Neon serverless) |
| Auth | Neon Auth + JOSE (JWT) |
| Security | Helmet, CORS |
| Dev Server | `tsx watch` |

### Frontend

| Layer | Technology |
|---|---|
| Framework | React 19 |
| Language | TypeScript |
| Routing | React Router 7 |
| Styling | Tailwind CSS 4 |
| Icons | Lucide React |
| Auth | Neon Auth (`@neondatabase/auth`) |
| Build Tool | Vite 8 |

---

## Project Structure

```
Kubera/
├── backend/
│   ├── prisma/
│   │   ├── migrations/            # Database migrations
│   │   └── schema.prisma          # Full PostgreSQL schema
│   ├── src/
│   │   ├── app.ts                 # Express app & route mounting
│   │   ├── server.ts              # HTTP server entry point
│   │   ├── config/
│   │   │   └── database.ts        # Prisma client singleton
│   │   ├── middlewares/
│   │   │   ├── requireAuth.ts     # [verifyNeonAuth, resolveKuberaUser]
│   │   │   ├── requireRole.ts     # Role-based access guard
│   │   │   ├── resolveKuberaUser.ts
│   │   │   └── verifyNeonAuth.ts  # JOSE JWT + JWKS verification
│   │   ├── modules/
│   │   │   ├── auth/              # /api/auth routes
│   │   │   ├── storage/           # /api/storage routes
│   │   │   ├── components/        # /api/components & /api/components/categories routes
│   │   │   ├── assets/            # /api/assets & /api/loans routes
│   │   │   └── inventory/         # /api/inventory/bulk & /api/inventory/reports routes
│   │   └── generated/prisma/      # Generated Prisma client
│   ├── .env.example
│   ├── API.md
│   ├── package.json
│   ├── prisma7.config.ts
│   └── tsconfig.json
│
└── frontend/
    ├── public/
    ├── src/
    │   ├── App.tsx                # Route definitions & ToastProvider
    │   ├── main.tsx               # React entry point
    │   ├── index.css              # Tailwind v4 + font/grid styling
    │   ├── auth/
    │   │   ├── auth.client.ts     # Neon Auth client
    │   │   └── RequiredAuth.tsx   # Session guard + mounts AuthProvider
    │   ├── context/               # AuthContext & ToastContext
    │   ├── components/
    │   │   ├── common/            # StatCard, Modal, Badge, Pagination, EmptyState, MemberPicker
    │   │   └── layout/            # DashboardLayout, Sidebar, Topbar
    │   ├── pages/
    │   │   ├── HomePage.tsx       # Public landing page + API health status
    │   │   ├── LoginPage.tsx      # Neon Auth Google sign-in
    │   │   ├── DashboardPage.tsx  # Live overview KPIs, alerts, recent movements
    │   │   ├── InventoryPage.tsx  # Component catalog, CRUD & bulk operations
    │   │   ├── AssetsAndLoansPage.tsx # My Loans, All Club Loans & Serialized Assets
    │   │   ├── StoragePage.tsx    # Rack/drawer explorer, CRUD & Drawer Inspector
    │   │   ├── CategoriesPage.tsx # Category CRUD & activation controls
    │   │   ├── ActivityPage.tsx   # Filterable movement audit log
    │   │   ├── MembersPage.tsx    # Current user UUID & borrower snapshot
    │   │   └── SettingsPage.tsx   # Profile, RBAC capabilities & API diagnostics
    │   ├── services/              # api-client, auth, storage, categories, components, assets, loans, bulk, reports
    │   ├── types/                 # api.ts, storage.ts, inventory.ts
    │   └── utils/                 # Formatting & UUID helpers
    ├── README.md                  # Detailed frontend docs & Mermaid diagrams
    ├── package.json
    └── vite.config.ts
```

For detailed frontend architecture, component docs, and Mermaid flow/class diagrams, see [`frontend/README.md`](frontend/README.md).

---

## Core Concepts

### Storage System

The physical inventory lives in **Storage Racks**, each of which holds a fixed number of **Storage Drawers**. Racks are identified by color (`GREEN`, `BLACK`, `ORANGE`) and a rack number within that color group. This produces a human-readable **location code** for every container:

```
GREEN-R03-C01-D02
  │       │    └── Drawer 2
  │       └────── Rack 1 (in the green group, which has 3 drawers per rack)
  └────────────── Color group: GREEN
```

**Valid rack configurations:**

| Color | Drawers Per Rack |
|---|---|
| `GREEN` | 3 |
| `BLACK` | 2, 3, or 4 |
| `ORANGE` | 2 |

Racks can be **ACTIVE** or **RETIRED**. A rack cannot be retired while it still holds components, and components cannot be assigned to a retired rack's drawers.

---

### Components & Assets

Kubera supports two fundamentally different inventory tracking strategies:

#### BULK Tracking
For consumable or fungible items counted by quantity — resistors, jumper wires, capacitors.

- Has a `quantityAvailable` field
- Movements record `quantityChange` values (positive for stock-in, negative for checkout)
- An initial `STOCK_IN` movement is auto-created when the component is registered with an `initialQuantity`

#### INDIVIDUAL Tracking
For serialized, one-of-a-kind items — development boards, instruments, tools.

- `quantityAvailable` is `null` (not applicable)
- Each physical item is registered as a separate **Asset** record with a unique `assetTag` and optional `serialNumber`
- Assets carry their own lifecycle status: `AVAILABLE`, `CHECKED_OUT`, `UNDER_MAINTENANCE`, `DAMAGED`, `LOST`, or `RETIRED`

Every **Component** belongs to a **ComponentCategory** (e.g., Microcontrollers, Sensors, Resistors) and can be assigned to a specific storage drawer.

---

### Inventory Movements & Loans

**InventoryMovement** is the immutable audit log at the heart of Kubera. Every change to stock or asset status creates a movement record:

| Movement Type | Description |
|---|---|
| `STOCK_IN` | Stock added (purchase, donation, initial registration) |
| `CHECKOUT` | Item borrowed by a member |
| `RETURN` | Borrowed item returned |
| `ADJUSTMENT` | Manual correction to quantity |
| `MARK_DAMAGED` | Item flagged as damaged |
| `MARK_LOST` | Item flagged as lost |
| `RETIRE` | Item permanently retired from service |

**InventoryLoan** wraps a borrow-return cycle, tracking quantities borrowed, returned, and written off, along with who issued the loan and an optional due date.

---

### Users & Roles

Users authenticate through **Neon Auth** (OAuth / email). After authentication, their identity is linked to a Kubera `User` record via `neonAuthUserId`. Each user can hold multiple **Role** assignments, optionally with expiry dates.

Defined system roles (examples from the codebase):

- `SUPER_ADMIN` — full access
- `ADMIN` — administrative access
- `CLUB_PRESIDENT` — club leadership, can manage storage and categories
- `VICE_PRESIDENT` — can create components and assets
- `MEMBER` — can browse inventory and borrow items

Role assignments are audited: each records who granted the role and when, and can be revoked with a timestamp.

---

## Data Model

```
User ──────────────┬── UserRoleAssignment ── Role
                   ├── checkedOutAssets (Asset)
                   ├── performedInventoryMovements
                   ├── memberInventoryMovements
                   ├── receivedLoans (InventoryLoan)
                   └── issuedLoans (InventoryLoan)

StorageRack ───────── StorageDrawer ─────────── Component
                                                    ├── ComponentCategory
                                                    ├── Asset[]
                                                    ├── InventoryMovement[]
                                                    └── InventoryLoan[]

InventoryLoan ─────── InventoryMovement
Asset ─────────────── InventoryMovement
```

---

## API Modules

The backend exposes a REST API at `http://localhost:5000`. All endpoints except `/api/health` require a `Bearer` token.

| Module | Base Path | Description |
|---|---|---|
| Health | `GET /api/health` | Server liveness check |
| Auth | `GET /api/auth/me` | Fetch authenticated Kubera user profile + active roles |
| Storage | `/api/storage` | List, create, retire, restore, delete racks & inspect drawers |
| Component Categories | `/api/components/categories` | List, create, update, activate/deactivate, delete categories |
| Components | `/api/components` | Search, filter, paginate, create, update, activate/deactivate components |
| Assets | `/api/assets` | Register, search, filter, checkout, and return physical serialized assets |
| Loans | `/api/loans` | My loans, club-wide loans, summaries, loan timeline details & due-date updates |
| Bulk Inventory | `/api/inventory/bulk` | Bulk stock-in, checkout, return, stock adjustment, and stock/loan write-offs |
| Reports | `/api/inventory/reports` | Inventory overview metrics, low/out-of-stock alerts, and movement audit history |

For documented endpoints, see [`backend/API.md`](backend/API.md).

---

## Frontend Pages

| Route | Page | Auth Required | Description |
|---|---|---|---|
| `/` | `HomePage` | No | Public landing page with live `/api/health` status indicator |
| `/login` | `LoginPage` | No | Google OAuth sign-in powered by Neon Auth |
| `/dashboard` | `DashboardPage` | Yes | Live inventory overview KPIs, loan metrics, recent movements, and stock alerts |
| `/inventory` | `InventoryPage` | Yes | Search/filter components, CRUD modals, bulk operations, and quick asset registration |
| `/loans` | `AssetsAndLoansPage` | Yes | Tabbed workspace for My Loans, All Club Loans (management), and Serialized Assets |
| `/storage` | `StoragePage` | Yes | Color-coded rack/drawer browser, rack lifecycle actions, and live Drawer Inspector |
| `/categories` | `CategoriesPage` | Yes | Component category management, status filters, and component counts |
| `/activity` | `ActivityPage` | Yes | Filterable inventory movement audit log (`STOCK_IN`, `CHECKOUT`, `RETURN`, etc.) |
| `/members` | `MembersPage` | Yes | Current Kubera UUID card + borrower snapshot from loan records (pending `/api/members` API) |
| `/settings` | `SettingsPage` | Yes | Resolved Kubera profile, role capabilities matrix, and backend health diagnostics |

For full frontend documentation and Mermaid diagrams, see [`frontend/README.md`](frontend/README.md).

---

## Authentication

Kubera uses **Neon Auth** as its identity provider and **JOSE** on the backend for JWT verification:

```mermaid
flowchart LR
    Frontend["Frontend (React + Neon Auth Client)"] -->|"1. Google OAuth + Session Cookie"| NeonAuth["Neon Auth (VITE_NEON_AUTH_URL)"]
    Frontend -->|"2. GET /token (credentials include)"| NeonAuth
    NeonAuth -->|"3. Short-Lived JWT"| Frontend
    Frontend -->|"4. Authorization: Bearer JWT"| Express["Express API (VITE_API_BASE_URL)"]
    Express -->|"5. verifyNeonAuth (JWKS)"| NeonAuth
    Express -->|"6. resolveKuberaUser + requireRole"| Postgres["PostgreSQL (Neon)"]
```

1. The user signs in through Neon Auth on the frontend (`authClient.signIn.social`), storing a session cookie in the browser.
2. Before calling the backend, `authenticatedRequest()` fetches a short-lived JWT from `${VITE_NEON_AUTH_URL}/token` with `credentials: "include"`.
3. Every protected API request sends `Authorization: Bearer <token>`.
4. `verifyNeonAuth` validates the JWT signature and issuer using `NEON_AUTH_JWKS_URL` and `NEON_AUTH_BASE_URL`.
5. `resolveKuberaUser` looks up the active Kubera `User` by `neonAuthUserId` and loads active `UserRoleAssignment` records (`403` if not registered or inactive).
6. `requireRole` checks the user's roles before permitting protected write or management operations.

---

## Getting Started

### Prerequisites

- Node.js 20+
- A [Neon](https://neon.tech) PostgreSQL database (free tier is sufficient)
- Neon Auth configured for your project

### Backend Setup

```bash
cd backend
npm install

# Copy and fill in the environment file
cp .env.example .env

# Push the schema to your database and generate the Prisma client
npx prisma db push
npx prisma generate

# Start the development server (port 5000)
npm run dev
```

### Frontend Setup

```bash
cd frontend
npm install

# Configure frontend/.env.local with VITE_API_BASE_URL and VITE_NEON_AUTH_URL
# Start the Vite dev server (port 5173 by default)
npm run dev
```

---

## Environment Variables

### Backend (`backend/.env`)

Create `backend/.env` based on `backend/.env.example`:

| Variable | Description |
|---|---|
| `PORT` | Port the Express server listens on (default: `5000`) |
| `NODE_ENV` | `development` or `production` |
| `DATABASE_URL` | Neon PostgreSQL pooled connection string |
| `DATABASE_URL_UNPOOLED` | Neon PostgreSQL direct (unpooled) connection string |
| `NEON_AUTH_JWKS_URL` | Neon Auth JWKS endpoint used by `verifyNeonAuth` |
| `NEON_AUTH_BASE_URL` | Neon Auth base URL used to verify JWT `issuer` |
| `INITIAL_SUPER_ADMIN_NEON_AUTH_USER_ID` | Neon Auth user ID of the first super-admin (used for bootstrap) |
| `INITIAL_SUPER_ADMIN_AUTH_EMAIL` | Email of the initial super-admin |

### Frontend (`frontend/.env.local`)

| Variable | Description |
|---|---|
| `VITE_API_BASE_URL` | Express API base URL (e.g. `http://localhost:5000/api`) |
| `VITE_NEON_AUTH_URL` | Neon Auth endpoint matching the backend's Neon Auth project |

---

## Role Hierarchy & Permissions

| Action | SUPER_ADMIN | ADMIN | CLUB_PRESIDENT | VICE_PRESIDENT | MEMBER |
|---|:---:|:---:|:---:|:---:|:---:|
| View inventory, storage, assets, reports & own loans | ✅ | ✅ | ✅ | ✅ | ✅ |
| Create / update / activate / deactivate components | ✅ | ✅ | ✅ | ✅ | ❌ |
| Register, checkout & return serialized assets | ✅ | ✅ | ✅ | ✅ | ❌ |
| Bulk stock-in, checkout, return, adjust & write-off | ✅ | ✅ | ✅ | ✅ | ❌ |
| View all club loans & update loan due dates | ✅ | ✅ | ✅ | ✅ | ❌ |
| Create storage racks | ✅ | ✅ | ✅ | ✅ | ❌ |
| Manage categories (create, update, toggle, delete) | ✅ | ✅ | ✅ | ❌ | ❌ |
| Retire / restore / delete storage racks | ✅ | ✅ | ✅ | ❌ | ❌ |
