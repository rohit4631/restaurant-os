# RestaurantOS REST API Specification

All authenticated requests require the session token either via the HTTP-only cookie `restaurantos_session` or an `Authorization: Bearer <token>` header.

---

## 1. Authentication Endpoints

### `POST /api/auth/login`
- **Body**: `{ email, password, tenantSlug? }`
- **Response**: `{ success: true, user: { id, email, role, tenantSlug }, token }`
- **Cookie**: Sets `restaurantos_session` HTTP-only cookie.

### `GET /api/auth/me`
- **Response**: Current user profile, active tenant object, and assigned RBAC permissions.

### `POST /api/auth/logout`
- **Response**: Clears the session cookie.

---

## 2. Super Admin Endpoints (Requires `SUPER_ADMIN` Role)

### `GET /api/super-admin/dashboard`
- **Response**: Platform KPIs (total registered restaurants, active restaurants, branches, platform subscription revenue MRR, gross sales processed, pending approvals).

### `GET /api/super-admin/tenants`
- **Response**: List of all restaurant tenants with subscription plans and user associations.

### `POST /api/super-admin/tenants`
- **Body**: `{ name, slug, businessEmail, phone, customDomain, planId, adminName, adminEmail, adminPassword }`
- **Response**: Creates tenant, restaurant, branch, default settings, and admin account.

### `PUT /api/super-admin/tenants`
- **Body**: `{ id, status, planId, isApproved, customDomain }`
- **Response**: Updates tenant status (`ACTIVE`, `SUSPENDED`) and plan tier.

---

## 3. Restaurant Admin Endpoints (Scoped to Tenant ID)

### `GET /api/admin/dashboard`
- **Response**: Today's sales, active orders count, status breakdown (`NEW`, `PREPARING`, `READY`, `COMPLETED`), recent live orders, top selling dishes, and 7-day sales trend.

### `GET / POST / PUT / DELETE /api/admin/menu/items`
- **Query**: `categoryId?`
- **Body**: `{ name, categoryId, basePrice, discountedPrice, foodType, prepTimeMinutes, isSpicy, isBestseller, addonGroupIds }`

### `GET / POST / PUT / DELETE /api/admin/menu/categories`
- **Body**: `{ name, description, imageUrl, stationId, sortOrder }`

### `GET / POST / PUT / DELETE /api/admin/tables`
- **Response**: Tables list with seating capacity, occupancy status, section, and generated QR code data URI.

---

## 4. AI Menu Digitization Endpoints

### `POST /api/admin/menu/ai-import`
- **Body**: `{ rawText, fileType, fileName }`
- **Response**: Analyzes content via Gemini Vision/Multilingual OCR heuristic engine, flags uncertain prices, and returns structured preview with confidence ratings.

### `PUT /api/admin/menu/ai-import`
- **Body**: `{ jobId, confirmedItems }`
- **Response**: Approves and batch-publishes confirmed items into live restaurant menu categories.

---

## 5. Orders & POS Endpoints

### `POST /api/orders`
- **Body**: `{ tenantSlug, tableQrSlug?, customerName, customerPhone, orderType, items, paymentMethod, deliveryAddress?, couponCode? }`
- **Response**: `{ success: true, orderId, orderNumber, grandTotal }`

### `PUT /api/orders`
- **Body**: `{ orderId, status, note }`
- **Response**: Updates order lifecycle (`CONFIRMED`, `PREPARING`, `READY`, `COMPLETED`, `CANCELLED`) with audit history.

### `POST /api/pos/orders`
- **Body**: `{ tenantSlug, tableId?, customerName, orderType, items, paymentMethod, paymentStatus, discountAmount, tenderedAmount }`
- **Response**: Creates order, records transaction, and returns formatted 58mm/80mm thermal receipt text.
