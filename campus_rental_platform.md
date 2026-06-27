# Campus Rental Platform — Full Project Documentation

> **Project Type:** Full Stack Web Application  
> **Stack:** PERN (PostgreSQL, Express, React, Node.js)  
> **Target:** SDE1 / Final Year Portfolio Project  
> **Scope:** Single-campus, peer-to-peer short-term item rental

---

## Table of Contents

1. [Problem Statement](#1-problem-statement)
2. [Solution Overview](#2-solution-overview)
3. [Core Features](#3-core-features)
4. [System Architecture](#4-system-architecture)
5. [Database Schema](#5-database-schema)
6. [Rental State Machine](#6-rental-state-machine)
7. [API Design](#7-api-design)
8. [Layer-by-Layer Design Decisions](#8-layer-by-layer-design-decisions)
9. [Tech Stack & Hosting](#9-tech-stack--hosting)
10. [Build Order](#10-build-order)
11. [Where to Start Coding](#11-where-to-start-coding)
12. [Folder Structure](#12-folder-structure)
13. [Interview Talking Points](#13-interview-talking-points)
14. [Future Scope](#14-future-scope)

---

## 1. Problem Statement

College students frequently need everyday items — calculators, cameras, kettles, chargers, lab equipment, stationery — for short durations of 1–3 days. Buying these items is wasteful and expensive. Borrowing from friends is unreliable and socially awkward. Existing general-purpose platforms like OLX or Facebook Marketplace lack trust, are not scoped to a campus, and are designed for permanent sales, not short-term rentals.

There is no trusted, low-friction platform scoped to a single college campus where students can list items they own and rent them to verified peers for short durations, with lightweight accountability and a clear transaction flow.

**Who it's for:** Students at a single college campus — both those who want to earn from idle items (lenders) and those who need something temporarily (takers/renters).

**Core constraints that make this interesting:**
- Renter and lender are strangers, but share an institution — partial trust exists
- Items are low-value but often time-sensitive (needed tonight, returned tomorrow)
- No formal payment infrastructure for students — needs lightweight UPI or wallet model
- No physical store or intermediary — pure peer-to-peer logistics

---

## 2. Solution Overview

A web application (mobile-responsive) that:

- Verifies student identity via `.edu` college email OAuth — no sensitive student data stored
- Lets lenders list items with photos, availability windows, rent price, and declared value
- Lets takers browse, filter, and request items
- Manages the full rental lifecycle via a strict state machine
- Uses QR codes as the physical handoff and return confirmation mechanism
- Holds security deposits in escrow for high-value items, releasing them automatically after return
- Builds two-sided trust scores for both lenders and takers over time
- Scopes all data to a single `institution` — the platform can serve multiple colleges without data leakage

---

## 3. Core Features

### Authentication & Identity
- Google OAuth with `.edu` email verification
- Profile built on personal email, linked to college email as a verification signal
- `institution` extracted from `.edu` domain — used to scope all data
- Graduation year captured at signup (static, max 4 years, undergrad only for V1)
- `college_verified: true` flag stored on profile

### Item Listing (Lender Flow)
- Upload photos (min 1, stored on Supabase Storage / Cloudinary)
- Select category: Heavy Electronics, Light Electronics, Stationery, Miscellaneous
- Declare item value (drives deposit tier logic)
- Set rent price (per day or per hour)
- Set availability window (start date/time → end date/time)
- Add optional constraints ("hostel pickup only", "no overnight")

### Rental Request (Taker Flow)
- Browse by category, search by keyword
- Filter by urgency (how soon can lender hand off)
- View item details, lender trust score, availability
- Send rental request with desired duration
- Wait for lender confirmation

### Rental Lifecycle (State Machine)
Full state machine described in Section 6. Key moments:
- **Handoff:** Physical meetup. Lender scans taker's unique QR → rental timer starts, deposit charged
- **Return:** Taker initiates return. Lender scans return QR → deposit release timer starts (2-hour dispute window)
- **Completion:** Deposit auto-releases, both parties rate each other

### Trust & Safety
- Two-sided trust scores: Lender Score + Taker Score (computed separately)
- Lender score inputs: on-time handoff rate, response rate, dispute rate
- Taker score inputs: on-time return rate, damage reports, payment completion rate
- Security deposit held in escrow for Heavy Electronics and items with declared value > ₹5,000
- Penalty system for late handoffs/returns (flat fee, defined at booking time)
- Social accountability layer: college identity tied to account; policy to report severe violations to institution

### Notifications
- In-app notification bell (V1: polling every 10s)
- Key notification triggers: new request received, request confirmed/rejected, handoff reminder, return due soon, deposit released, new review received

### Search & Discovery
- Category-based browsing
- Keyword search (title + description)
- Availability filter (available from date/time)
- Urgency filter (lender's "can hand off within X hours")
- Institution-scoped (users only see listings from their campus)

---

## 4. System Architecture

```
┌─────────────────────────────────────────────────────┐
│                    CLIENT (React)                    │
│         Tailwind CSS · React Router · Axios          │
└──────────────────────┬──────────────────────────────┘
                       │ HTTPS REST API
┌──────────────────────▼──────────────────────────────┐
│              BACKEND (Node.js + Express)             │
│                                                      │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────┐  │
│  │   Auth   │ │Listings  │ │ Rentals  │ │Notifs  │  │
│  │  Module  │ │  Module  │ │  Module  │ │Module  │  │
│  └──────────┘ └──────────┘ └──────────┘ └────────┘  │
│                                                      │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐             │
│  │  Ledger  │ │ Reviews  │ │  Trust   │             │
│  │  Module  │ │  Module  │ │  Module  │             │
│  └──────────┘ └──────────┘ └──────────┘             │
└──────────┬────────────────────────┬─────────────────┘
           │                        │
┌──────────▼──────────┐  ┌──────────▼──────────┐
│   PostgreSQL (DB)   │  │  Supabase Storage   │
│   via Supabase      │  │  (Item Photos)      │
└─────────────────────┘  └─────────────────────┘
```

**Architecture style:** Modular Monolith
- One deployed backend, internally organized into clean modules (auth, listings, rentals, ledger_transactions, reviews, trust)
- Each module has its own routes, controllers, and service files
- Clean boundaries between modules so individual modules could later be extracted into microservices
- This is deliberate — it gives you the simplicity of a monolith with the structure of services

---

## 5. Database Schema

### `institutions`
```sql
id            UUID PRIMARY KEY
name          TEXT NOT NULL           -- "IIT Bombay"
email_domain  TEXT UNIQUE NOT NULL    -- "iitb.ac.in"
created_at    TIMESTAMPTZ DEFAULT NOW()
```

### `users`
```sql
id                UUID PRIMARY KEY
personal_email    TEXT UNIQUE NOT NULL
college_email     TEXT UNIQUE NOT NULL
institution_id    UUID REFERENCES institutions(id)
name              TEXT NOT NULL
avatar_url        TEXT
grad_year         INT NOT NULL        -- Static, set at signup, max current_year + 4
college_verified  BOOLEAN DEFAULT FALSE
lender_score      NUMERIC(3,2)        -- 0.00 to 5.00, computed
taker_score       NUMERIC(3,2)        -- 0.00 to 5.00, computed
is_active         BOOLEAN DEFAULT TRUE
created_at        TIMESTAMPTZ DEFAULT NOW()
```

### `listings`
```sql
id                UUID PRIMARY KEY
owner_id          UUID REFERENCES users(id)
institution_id    UUID REFERENCES institutions(id)   -- Scope key
title             TEXT NOT NULL
description       TEXT
category          ENUM('heavy_electronics', 'light_electronics', 'stationery', 'miscellaneous')
declared_value    NUMERIC(10,2) NOT NULL             -- For deposit calculation
rent_price        NUMERIC(10,2) NOT NULL
rent_unit         ENUM('per_hour', 'per_day') DEFAULT 'per_day'
availability_from TIMESTAMPTZ NOT NULL
availability_to   TIMESTAMPTZ NOT NULL
can_handoff_in    INT                                -- Hours (urgency signal)
constraints       TEXT                               -- Free text: "hostel B only"
photos            TEXT[]                             -- Array of storage URLs
status            ENUM('active', 'paused', 'rented', 'deleted') DEFAULT 'active'
created_at        TIMESTAMPTZ DEFAULT NOW()
-- Index for Full-Text Search on title and description:
-- CREATE INDEX listings_title_desc_fts_idx ON listings USING gin(to_tsvector('english', title || ' ' || coalesce(description, '')));
```

### `rentals`
```sql
id                UUID PRIMARY KEY
listing_id        UUID REFERENCES listings(id)
taker_id          UUID REFERENCES users(id)
lender_id         UUID REFERENCES users(id)
status            ENUM(
                    'requested',
                    'confirmed',
                    'handed_off',
                    'active',
                    'return_pending',
                    'completed',
                    'expired',
                    'disputed',
                    'resolved',
                    'rejected',
                    'cancelled'
                  ) DEFAULT 'requested'
requested_from    TIMESTAMPTZ NOT NULL               -- Taker's desired start
requested_to      TIMESTAMPTZ NOT NULL               -- Taker's desired end
actual_handoff    TIMESTAMPTZ                        -- Set when handoff QR scanned
actual_return     TIMESTAMPTZ                        -- Set when return QR scanned
deposit_amount    NUMERIC(10,2) DEFAULT 0
rent_amount       NUMERIC(10,2) NOT NULL
penalty_amount    NUMERIC(10,2) DEFAULT 0
handoff_qr_token  TEXT UNIQUE                        -- UUID token, encoded in QR
return_qr_token   TEXT UNIQUE
deposit_released  BOOLEAN DEFAULT FALSE
created_at        TIMESTAMPTZ DEFAULT NOW()
```

### `ledger_transactions`
```sql
id            UUID PRIMARY KEY
rental_id     UUID REFERENCES rentals(id)
payer_id      UUID REFERENCES users(id)
payee_id      UUID REFERENCES users(id)
amount        NUMERIC(10,2) NOT NULL
type          ENUM('rent', 'deposit', 'deposit_refund', 'penalty')
status        ENUM('PENDING', 'COMPLETED', 'FAILED', 'ESCROW_HELD', 'ESCROW_RELEASED') DEFAULT 'PENDING'
upi_ref       TEXT                                   -- External UPI reference if applicable
created_at    TIMESTAMPTZ DEFAULT NOW()
```

### `reviews`
```sql
id            UUID PRIMARY KEY
rental_id     UUID REFERENCES rentals(id)
reviewer_id   UUID REFERENCES users(id)
reviewee_id   UUID REFERENCES users(id)
role          ENUM('lender', 'taker')                -- Role of the REVIEWER in this rental
score         INT CHECK (score BETWEEN 1 AND 5)
comment       TEXT
created_at    TIMESTAMPTZ DEFAULT NOW()
UNIQUE (rental_id, reviewer_id)                     -- One review per person per rental
```

### `notifications`
```sql
id            UUID PRIMARY KEY
user_id       UUID REFERENCES users(id)
type          TEXT NOT NULL                          -- 'request_received', 'confirmed', etc.
payload       JSONB                                  -- Flexible: rental_id, message, etc.
is_read       BOOLEAN DEFAULT FALSE
created_at    TIMESTAMPTZ DEFAULT NOW()
```

---

## 6. Rental State Machine

This is the most important engineering artifact of the project. Memorize it.

```
                    ┌─────────┐
                    │ LISTED  │
                    └────┬────┘
                         │ Taker sends request
                    ┌────▼────┐
                    │REQUESTED│◄──────────────────────────┐
                    └────┬────┘                           │
           ┌─────────────┼──────────────┐                 │
           │ Lender      │ Lender       │ Taker cancels   │
           │ confirms    │ rejects      │ before confirm  │
      ┌────▼────┐  ┌─────▼────┐  ┌─────▼─────┐           │
      │CONFIRMED│  │REJECTED  │  │CANCELLED  │           │
      └────┬────┘  └──────────┘  └───────────┘           │
           │                                              │
           │ No show within window                        │
      ┌────▼────┐                                         │
      │ EXPIRED │                                         │
      └─────────┘                                         │
           │                                              │
           │ Lender scans taker QR at meetup              │
      ┌────▼──────┐                                       │
      │HANDED_OFF │  (deposit charged, timer starts)      │
      └────┬──────┘                                       │
           │                                              │
      ┌────▼────┐                                         │
      │ ACTIVE  │ (rental running)                        │
      └────┬────┘                                         │
           │ Taker initiates return                       │
      ┌────▼──────────┐                                   │
      │RETURN_PENDING │                                   │
      └────┬──────────┘                                   │
           │ Lender scans return QR                       │
      ┌────▼──────┐                                       │
      │COMPLETED  │ (2hr dispute window begins)           │
      └────┬──────┘                                       │
           │                                    ┌─────────▼──┐
           │ No dispute within 2hrs             │  DISPUTED  │
      ┌────▼────┐                               └─────┬──────┘
      │ CLOSED  │◄──────────────────────────────      │
      └─────────┘       Admin resolves          ┌─────▼──────┐
        (deposit                                │  RESOLVED  │
        released,                               └────────────┘
        ratings
        unlocked)
```

**Key rules:**
- `HANDED_OFF` → `ACTIVE` transition is triggered by the lender scanning the taker's unique QR code at the physical meetup
- `COMPLETED` → `CLOSED` is automatic after a 2-hour dispute window (managed by a delayed BullMQ queue job)
- Reviews are only unlocked after `CLOSED`
- Deposit is only released at `CLOSED`
- Listing status returns to `active` after `CLOSED`, `REJECTED`, `CANCELLED`, or `EXPIRED`

---

## 7. API Design

### Auth
```
POST   /api/auth/google          → Initiate Google OAuth
GET    /api/auth/google/callback → OAuth callback, issue JWT
POST   /api/auth/verify-college  → Verify .edu email OTP
GET    /api/auth/me              → Get current user profile
POST   /api/auth/logout
```

### Listings
```
GET    /api/listings             → Browse (filter: category, availability, urgency)
GET    /api/listings/:id         → Single listing detail
POST   /api/listings             → Create listing (auth required)
PUT    /api/listings/:id         → Edit listing (owner only)
DELETE /api/listings/:id         → Soft delete (owner only)
POST   /api/listings/:id/photos  → Upload photo (multipart)
```

### Rentals
```
POST   /api/rentals              → Request a rental (taker)
GET    /api/rentals              → My rentals (as lender or taker)
GET    /api/rentals/:id          → Rental detail
PATCH  /api/rentals/:id/confirm  → Lender confirms request
PATCH  /api/rentals/:id/reject   → Lender rejects request
PATCH  /api/rentals/:id/cancel   → Taker cancels before handoff
POST   /api/rentals/:id/handoff  → Scan handoff QR (lender action)
POST   /api/rentals/:id/return   → Initiate return (taker action)
POST   /api/rentals/:id/complete → Scan return QR (lender action)
POST   /api/rentals/:id/dispute  → Raise dispute within window
```

### Reviews
```
POST   /api/reviews              → Submit review (post-CLOSED only)
GET    /api/users/:id/reviews    → Get all reviews for a user
```

### Notifications
```
GET    /api/events/notifications → Server-Sent Events stream for real-time notifications
PATCH  /api/notifications/read   → Mark all as read
```

### Users
```
GET    /api/users/:id            → Public profile + scores
PUT    /api/users/me             → Update personal profile
```

---

## 8. Layer-by-Layer Design Decisions

### Layer 1 — Identity & Trust

**Authentication:**
- Google OAuth for `.edu` email verification only — used as a signal, not stored as primary identity
- Profile built on personal email; `college_email` stored as a verification field
- `institution` extracted from `.edu` domain (e.g., `iitb.ac.in` → `IIT Bombay`) and used as the primary multi-tenancy key across all queries
- JWT issued post-verification, stored in httpOnly cookie

**Graduation Year:**
- Captured at signup, static (cannot be changed)
- Maximum value: `current_year + 4`
- V1 targets undergrad only — graduate/PhD students out of scope

**Trust Scores:**
- Two separate scores: `lender_score` and `taker_score`
- Computed as weighted average of binary events from completed rentals
- Lender score = f(on-time handoff rate, response rate, dispute rate)
- Taker score = f(on-time return rate, damage reports, payment completion)
- Only updated after a rental reaches `CLOSED` state
- Displayed on public profile

**Abuse & Counterparty Risk:**
- Items tiered by category and declared value
- Deposit required for: `category == heavy_electronics` OR `declared_value > ₹5,000`
- Deposit amount = 50–70% of declared value (lender sets at listing time, within system bounds)
- Deposit held in escrow (not transferred) until `CLOSED` state
- 2-hour dispute window after return before deposit auto-releases
- Social deterrence: college identity is permanently tied to the account; policy allows institution reporting for fraud
- Penalty system: if item not returned by agreed time, flat penalty fee charged automatically

---

### Layer 2 — Listing & Availability

**Lender listing required fields:**
- Photos (minimum 1)
- Category (4 buckets)
- Declared value (drives deposit logic)
- Rent price + rent unit (per hour or per day)
- Availability window (from → to)
- `can_handoff_in` hours (urgency signal for takers)
- Optional constraints (free text)

**Double booking prevention:**
- `listing.status` set to `rented` when rental enters `HANDED_OFF`
- New rental requests blocked when status is `rented`
- For sequential bookings (A returns at 3PM, B starts at 3PM): second taker notified with "availability subject to on-time return"
- Late returns incur a flat penalty from the first taker, surfaced in their taker score

**Category model:**
```
heavy_electronics  → camera, laptop, headphones, projector
light_electronics  → calculator, digital watch, basic device
stationery         → pens, notebook, geometry box, art supplies
miscellaneous      → kettle, extension cord, anything else
```

---

### Layer 3 — The Rental Transaction

**Handoff mechanism:**
- Physical meetup only (V1)
- At meetup: lender opens their app, scans a unique QR code displayed on the taker's app
- Scanning the QR transitions rental from `CONFIRMED` → `HANDED_OFF` → `ACTIVE`
- Rental timer and deposit charge triggered at this exact moment

**Return mechanism:**
- Taker taps "Initiate Return" → rental moves to `RETURN_PENDING`
- At return meetup: lender scans the return QR on taker's app
- Transition: `RETURN_PENDING` → `COMPLETED`
- 2-hour dispute window begins; a BullMQ job is enqueued with a 2-hour delay. If no dispute is raised within 2 hours, the worker auto-transitions the rental to `CLOSED`.

**Ledger model:**
- Rent is charged upfront when taker confirms (safer for lender)
- Deposit charged at handoff QR scan (held in escrow)
- Penalty charged automatically if return is late (calculated against agreed return time)
- Deposit released at `CLOSED` (after dispute window)
- Transaction records are created in ledger_transactions at key transitions

**Full state machine:** See Section 6.

---

### Layer 4 — Discovery & Search

- All listings scoped to `institution_id` — users never see listings from other campuses
- Category browse as primary navigation (most students know what they want)
- Keyword search on title + description (Postgres `ILIKE` for V1, can upgrade to full-text search later)
- Availability filter: "available from [date]"
- Urgency filter: filter by `can_handoff_in` (lender's self-declared readiness)
- Recommendations: initially by category match to past rentals (simple frequency-based), upgradeable to collaborative filtering later

---

### Layer 5 — Real-time & Notifications

**Real-time Notifications: Server-Sent Events (SSE)**
- Client establishes a persistent HTTP connection to `GET /api/events/notifications`.
- Server sets headers: `Content-Type: text/event-stream`, `Cache-Control: no-cache`, `Connection: keep-alive`.
- Whenever a rental state changes, the backend triggers a broadcast of the event payload directly to the user's active SSE stream.
- Zero polling overhead on the database, yielding instant UI updates for the takers and lenders.

**Concurrency / Double Booking Prevention:**
- **Layer 1 (Application level):** Implement a short-lived (5-second) distributed lock using Redis (e.g., with `ioredis` or `redlock`) before writing any state changes. This prevents rapid dual-click race conditions.
- **Layer 2 (Database level):** Within the PostgreSQL transaction, execute a `SELECT ... FOR UPDATE` row-level lock on the listing row to completely prevent concurrent double-bookings.
- Be able to articulate this two-layer defense in interviews.

**What to study:**
- "Postgres row-level locking FOR UPDATE"
- "Server-Sent Events Node.js tutorial"
- "Redis distributed locks SETNX pattern"
- "Optimistic vs pessimistic locking"

---

### Layer 6 — Stack & Architecture

**Why PERN over MERN:**
The rental data is deeply relational (user → listing → rental → payment → review → trust score). MongoDB's document model makes joins painful and multi-document transactions complex. PostgreSQL gives ACID transactions, foreign key integrity, row-level locking, and clean relational queries out of the box. This is the right tool for this domain.

**Architecture: Modular Monolith**
- One deployed Node.js/Express app
- Internally organized into modules: `auth`, `listings`, `rentals`, `ledger_transactions`, `reviews`, `trust`, `notifications`
- Each module: `routes.js` → `controller.js` → `service.js` → DB queries
- Clean interfaces between modules; no cross-module direct DB calls
- Deploy as one app; extractable to microservices if scale demands it

**Hosting:**
| Layer | Service | Notes |
|---|---|---|
| Frontend | Vercel | Free tier, CI/CD from GitHub |
| Backend | Railway or Render | Free tier sufficient for MVP |
| Database | Supabase (Postgres) | Free tier, managed, built-in auth helpers |
| File Storage | Supabase Storage | Item photos; avoid storing on Railway (ephemeral FS) |

---

## 9. Tech Stack & Hosting

| Layer | Choice | Reason |
|---|---|---|
| Frontend | React + Tailwind CSS | Fast to build, you know it, mobile-responsive |
| Routing | React Router v6 | Standard |
| State | Context API + React Query | React Query for server state (API calls, caching) |
| Backend | Node.js + Express | Comfortable, fast to ship |
| Database | PostgreSQL via Supabase | Relational data, ACID, managed |
| ORM | Prisma | Type-safe queries, auto-generated client, great DX |
| Auth | Passport.js (Google OAuth) + JWT | Standard OAuth flow |
| File Storage | Supabase Storage | Free, S3-compatible API |
| QR Generation | `qrcode` npm package | Client-side QR generation from token |
| QR Scanning | `html5-qrcode` or device camera API | Browser-based scanner |
| Hosting (FE) | Vercel | Free, instant deploy from GitHub |
| Hosting (BE) | Railway | Simple Node.js deploy |
| Notifications | Polling (V1) → SSE (V2) | Start simple, upgrade cleanly |

---

## 10. Build Order

Build in this exact order. Each phase is independently demonstrable.

### Phase 1 — Foundation (Weeks 1–2)
- [ ] Initialize monorepo: `/client` (React) and `/server` (Node/Express)
- [ ] Supabase project setup: create DB, get connection string
- [ ] Prisma setup: define schema, run first migration
- [ ] Google OAuth with Passport.js
- [ ] `.edu` email verification flow
- [ ] JWT issuance + auth middleware
- [ ] `institutions` and `users` tables working
- [ ] `/api/auth/me` returns authenticated user

**Checkpoint:** A student can sign up, verify their college email, and get a profile. ✓

### Phase 2 — Listings (Week 3)
- [ ] Listings CRUD (create, read, update, delete)
- [ ] Photo upload to Supabase Storage
- [ ] Category + declared value + availability fields
- [ ] `institution_id` scoping on all list queries
- [ ] Browse + category filter UI
- [ ] Single listing detail page

**Checkpoint:** A lender can post an item. A taker can browse listings from their campus. ✓

### Phase 3 — Rental State Machine (Weeks 4–5)
- [ ] Rental request flow (taker → lender)
- [ ] Lender confirm / reject
- [ ] QR token generation (UUID stored in `handoff_qr_token` and `return_qr_token`)
- [ ] QR display on taker's app
- [ ] QR scan → state transition (handoff + return)
- [ ] Full state machine implemented in `rentals` service
- [ ] "My Rentals" dashboard (lender + taker views)

**Checkpoint:** End-to-end rental works. Request → confirm → QR handoff → return → complete. ✓

### Phase 4 — Ledger & Deposits (Week 6)
- [ ] Deposit logic: tier determination from category + declared value
- [ ] Ledger transaction records created at key transitions
- [ ] Deposit escrow: held at `HANDED_OFF` (status ESCROW_HELD), released at `CLOSED` (status ESCROW_RELEASED)
- [ ] 2-hour dispute window managed by a delayed BullMQ job (in rentals.queue.js)
- [ ] Penalty calculation for late returns
- [ ] Transaction summary visible on rental detail

**Checkpoint:** Money flow is tracked. Deposits are held and released correctly. ✓

### Phase 5 — Trust & Reviews (Week 7)
- [ ] Review form unlocked after `CLOSED`
- [ ] `lender_score` and `taker_score` recomputed after each closed rental
- [ ] Scores displayed on user profiles and listing cards
- [ ] Trust score badge UI

**Checkpoint:** Both parties can review each other. Scores update. ✓

### Phase 6 — Notifications & Polish (Week 8)
- [ ] Notification creation at each state transition
- [ ] Real-time SSE stream route and connection handling on client
- [ ] Notification bell UI connected to SSE stream with live updates
- [ ] Search by keyword
- [ ] Penalty system for late returns
- [ ] Mobile responsiveness audit
- [ ] Deploy frontend to Vercel, backend to Railway

**Checkpoint:** Deployed, usable, shareable link. ✓

---

## 11. Where to Start Coding — Right Now

Do these five things in order before writing any feature code:

### Step 1: Bootstrap the Repo
```bash
mkdir campus-rental && cd campus-rental
mkdir client server
cd server && npm init -y
npm install express cors dotenv passport passport-google-oauth20 jsonwebtoken prisma @prisma/client
npx prisma init
```

```bash
cd ../client
npx create-react-app . --template typescript
# or: npm create vite@latest . -- --template react
npm install axios react-router-dom @tanstack/react-query tailwindcss
```

### Step 2: Write the Prisma Schema First
Before any routes or controllers, write out all 7 tables in `prisma/schema.prisma` based on Section 5. Run `npx prisma migrate dev --name init`. This forces you to think through all relationships upfront.

### Step 3: Auth First
Build the entire auth flow before anything else:
- Google OAuth route
- `.edu` check on the callback (if `email.endsWith('.edu')` or your target domain)
- Extract `institution` from email domain, upsert into `institutions` table
- Create user, issue JWT, set httpOnly cookie
- `requireAuth` middleware for protected routes
- `GET /api/auth/me` working

### Step 4: One Listing, End-to-End
Build the full vertical slice for a single listing before moving on:
- `POST /api/listings` → create
- `GET /api/listings` → list (scoped to institution)
- `GET /api/listings/:id` → detail
- Corresponding React pages with Tailwind

### Step 5: The State Machine as a Service
Write `rentalService.js` with a `transitionState(rentalId, action, actorId)` function that validates the current state and applies the transition. Test every transition manually before building UI for it. This service is the heart of the application.

---

## 12. Folder Structure

```
campus-rental/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/          # Button, Input, Badge, Modal
│   │   │   ├── listings/        # ListingCard, ListingForm, ListingDetail
│   │   │   ├── rentals/         # RentalCard, RentalTimeline, QRDisplay
│   │   │   └── user/            # ProfileCard, TrustBadge
│   │   ├── pages/
│   │   │   ├── Home.jsx         # Browse + search
│   │   │   ├── ListingDetail.jsx
│   │   │   ├── CreateListing.jsx
│   │   │   ├── MyRentals.jsx    # Lender + taker view
│   │   │   ├── RentalDetail.jsx # State machine UI + QR
│   │   │   └── Profile.jsx
│   │   ├── hooks/               # useAuth, useListings, useRentals
│   │   ├── api/                 # Axios wrappers per module
│   │   └── App.jsx
│   └── tailwind.config.js
│
└── server/
    ├── prisma/
    │   └── schema.prisma
    ├── src/
    │   ├── modules/
    │   │   ├── auth/
    │   │   │   ├── auth.routes.js
    │   │   │   ├── auth.controller.js
    │   │   │   └── auth.service.js
    │   │   ├── listings/
    │   │   │   ├── listings.routes.js
    │   │   │   ├── listings.controller.js
    │   │   │   └── listings.service.js
    │   │   ├── rentals/
    │   │   │   ├── rentals.routes.js
    │   │   │   ├── rentals.controller.js
    │   │   │   ├── rentals.service.js   ← State machine lives here
    │   │   │   └── rentals.queue.js     ← BullMQ delayed closing queue
    │   │   ├── ledger_transactions/
    │   │   ├── reviews/
    │   │   ├── trust/
    │   │   ├── notifications/
    │   │   └── events/
    │   │       ├── events.routes.js
    │   │       ├── events.controller.js
    │   │       └── events.service.js   ← SSE connection manager lives here
    │   ├── middleware/
    │   │   ├── requireAuth.js
    │   │   └── errorHandler.js
    │   ├── config/
    │   │   └── passport.js
    │   └── index.js
    └── package.json
```

---

## 13. Interview Talking Points

These are the 6 questions you will be asked. Have sharp answers for all of them.

### "Walk me through your DB schema."
Draw the 7 tables (with ledger_transactions replacing payments). Point to the `institution_id` on `listings` and `users`. Explain the `rentals` table as the join of lender, taker, and listing. Mention that `reviews` has a composite unique constraint to prevent duplicate reviews.

### "How did you handle concurrent booking requests?"
"I implemented a two-layer defense. At the API level, I used a short-lived (5-second) distributed lock in Redis to guard the booking and handoff functions against rapid dual-click race conditions. Then, within the database transaction, I executed a raw `SELECT ... FOR UPDATE` row-level lock on the listing row. This prevents any other transactions from reading/writing that row until the booking completes, eliminating double-bookings."

### "Explain your state machine."
Draw the diagram from Section 6. Walk through the happy path. Then walk through one failure path (e.g., EXPIRED). Mention that state transitions are validated in a single `transitionState` service function that rejects invalid transitions.

### "How does your trust score work?"
"Two separate scores — lender and taker — computed from binary events on closed rentals. Lender score is a weighted average of on-time handoff rate, response rate, and dispute rate. Taker score is weighted by on-time return rate, damage reports, and payment completion. Scores are only updated after a rental reaches CLOSED state, so partial or disputed rentals don't affect scores mid-flow."

### "What would break at 10,000 users?"
"A few things: First, the polling-based notifications would generate a lot of DB reads — I'd move to SSE or WebSockets. Second, the Postgres row-level lock would become a bottleneck under high concurrent booking — I'd move to Redis for distributed locking. Third, I'd add a read replica for browse/search queries to offload the primary DB. Fourth, image serving from Supabase Storage might need a CDN layer."

### "Did anyone actually use it?"
Have an answer. Even 5 students using it is real traction. Talk about one thing you changed based on feedback. This is worth more than any technical feature.

---

## 14. Future Scope

These are intentionally out of scope for V1 but worth mentioning in interviews to show product thinking:

- **In-app chat** between lender and taker (WebSockets, post-confirm only)
- **Mobile app** (React Native, code-share with existing React components)
- **Multi-campus expansion** (institution system already supports this — just allow new `.edu` domains)
- **Item insurance** integration for high-value rentals
- **Automated damage assessment** (photo comparison at handoff vs return, AI-assisted)
- **Subscription lenders** — power users who rent frequently get a "verified lender" badge
- **Waitlist for unavailable items** — get notified when a rented item is returned
- **Analytics dashboard** for lenders — earnings, rental frequency, popular time slots
- **UPI auto-collect** — instead of manual payment confirmation, use Razorpay or similar for automated collection

---

*Document version: 1.0 | Built for SDE1 portfolio | Stack: PERN + Supabase + Vercel + Railway*
