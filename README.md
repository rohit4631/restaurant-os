# RestaurantOS — Multi-Tenant Restaurant SaaS & Cloud POS Platform

> A production-grade multi-tenant restaurant management SaaS platform engineered for independent restaurants, franchise chains, and dark kitchens.

---

## 🌟 Key Functional Environments

| Environment | Route | Access Role | Key Capabilities |
| :--- | :--- | :--- | :--- |
| **Platform Landing** | `/` | Public | Hero showcase, role selector, demo links, pricing calculator |
| **Authentication** | `/login` | Public | Unified sign-in portal with 1-click demo role accounts |
| **Super Admin Panel** | `/super-admin` | `SUPER_ADMIN` | Platform MRR, multi-tenant provisioning, subscription plans, security audit logs |
| **Restaurant Admin Panel** | `/admin` | `RESTAURANT_ADMIN`, `MANAGER` | Real-time sales KPIs, live order queue, menu builder, GST tax, CMS branding |
| **AI Menu Digitizer** | `/admin/menu/ai-import` | `RESTAURANT_ADMIN`, `MANAGER` | Multilingual OCR (English, Hindi, Punjabi), uncertain price detection, review & publish |
| **Cloud POS Terminal** | `/pos` | `CASHIER`, `MANAGER`, `ADMIN` | High-speed touch billing, category filters, split tender (Cash/UPI/Card), 58mm/80mm thermal receipts |
| **Kitchen Display (KDS)** | `/kitchen` | `KITCHEN_STAFF`, `CHEF` | High-contrast touch screen, station filtering (Pizza, Pasta, Bar), overdue timers, chef prep checklist |
| **Customer QR Menu** | `/r/[slug]/menu` | Customers / Dine-in | Table QR auto-detection (`?table=...`), dietary filters, add-on customizer modal, sticky cart |
| **Customer Checkout** | `/r/[slug]/checkout` | Customers | Dine-in, takeaway, delivery, promo coupon codes, GST tax calculation |
| **Live Order Tracking** | `/r/[slug]/track/[id]` | Customers | Real-time status timeline (Placed → Confirmed → In Kitchen → Ready → Served) |

---

## 🔑 Demo Seed Accounts (Password: `Password@123`)

- **👑 Super Admin**: `superadmin@restaurantos.com`
- **🍕 Bella Italia Admin (Tenant 1)**: `admin@bellaitalia.com`
- **👔 Bella Manager**: `manager@bellaitalia.com`
- **👨‍🍳 Bella Chef**: `chef@bellaitalia.com`
- **💵 Bella Cashier**: `cashier@bellaitalia.com`
- **🍛 Royal Punjab Admin (Tenant 2)**: `admin@royalpunjab.com`

---

## 🚀 Quick Start Guide

### 1. Requirements
- Node.js 18+
- PostgreSQL 15+

### 2. Setup & Database Sync
```bash
# 1. Install dependencies
npm install

# 2. Sync schema to PostgreSQL
npm run db:push

# 3. Seed realistic restaurants, menus, add-ons, and orders
npm run db:seed

# 4. Run automated test suite
npm test

# 5. Start development server
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) to view the live platform.

---

## 🏗️ Technology Architecture

- **Frontend**: Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Lucide Icons
- **Backend**: Next.js REST API Layer with strict tenant-isolation validation
- **Database & ORM**: PostgreSQL 16 + Prisma ORM (20+ fully normalized relational entities)
- **Authentication**: JWT HTTP-only session cookies with bcrypt password hashing
- **AI Engine**: Multilingual OCR & Vision extraction with fallback heuristic parsing
- **Invoicing**: Fiscal GST tax compliance (CGST 2.5% + SGST 2.5%) & 58mm/80mm ESC/POS thermal formatting
- **Deployment**: Multi-stage Dockerfile, Docker Compose, Nginx reverse proxy configuration
