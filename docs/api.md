# ServiceSense API reference

## Base URL and authentication

The website calls `/api/...` on its own address, for example `/api/auth/login`. On your computer, Vite sends these requests to `http://localhost:5000`. The backend also answers without `/api`.

Send `Authorization: Bearer <token>` for every endpoint except register, login, `/packages` and `/health`. Obtain the token from `POST /auth/login`.

All errors use JSON in this shape:

```json
{ "error": "..." }
```

Malformed JSON request bodies return `400` with `{ "error": "Invalid JSON body" }`.

## Authentication

### `POST /auth/register`

Creates a customer account. `name` and `email` must be non-empty strings; email must be valid. `password` must be a string of at least 8 characters.

Request:

```json
{
  "name": "Alex Customer",
  "email": "alex@example.com",
  "password": "example-password"
}
```

Success (`201`):

```json
{
  "user": {
    "id": "uuid",
    "name": "Alex Customer",
    "email": "alex@example.com",
    "role": "customer"
  }
}
```

Errors: `400` invalid registration details; `409` email is already registered; `500` server error.

### `POST /auth/login`

Request:

```json
{
  "email": "alex@example.com",
  "password": "example-password"
}
```

Success (`200`):

```json
{
  "token": "jwt",
  "user": {
    "id": "uuid",
    "name": "Alex Customer",
    "email": "alex@example.com",
    "role": "customer"
  }
}
```

Errors: `400` email and password are required; `401` invalid email or password; `500` server error.

### `GET /auth/me`

Requires authentication. Success (`200`):

```json
{
  "id": "uuid",
  "name": "Alex Customer",
  "email": "alex@example.com",
  "role": "customer"
}
```

Errors: `401` authentication required; `404` user not found; `500` server error.

## Cars

All car endpoints require a valid bearer token for a customer account. Car records belong to the authenticated user.

The request body for `POST /cars` and `PUT /cars/:id` uses these fields:

```json
{
  "make": "Toyota",
  "model": "Corolla",
  "year": 2022,
  "plate_number": "ABC123",
  "fuel_type": "Hybrid",
  "odometer_km": 25000,
  "avg_km_per_week": 300,
  "driving_type": "Mixed",
  "last_service_date": "2025-01-15"
}
```

`make`, `model`, `year`, `plate_number`, and `odometer_km` are required. The year must be from 1980 through next year; odometer and optional `avg_km_per_week` must be non-negative integers. Optional fields `fuel_type`, `avg_km_per_week`, `driving_type`, and `last_service_date` may be omitted or `null`. `driving_type` is `City`, `Highway`, or `Mixed`; a service date must use `YYYY-MM-DD` and cannot be in the future. For `PUT`, send the full set of required fields; omitted optional fields are stored as `null`.

Successful car responses contain the database row:

```json
{
  "id": "uuid",
  "user_id": "uuid",
  "make": "Toyota",
  "model": "Corolla",
  "year": 2022,
  "plate_number": "ABC123",
  "fuel_type": "Hybrid",
  "odometer_km": 25000,
  "avg_km_per_week": 300,
  "driving_type": "Mixed",
  "last_service_date": "2025-01-15"
}
```

### `POST /cars`

Creates a car. Success (`201`): one car object as above.

Errors: `400` invalid car details; `401` authentication required; `403` forbidden (account is not a customer); `409` plate number is already registered; `500` server error.

### `GET /cars`

Lists the authenticated customer's cars. Intended success (`200`): an array of car objects.

**Schema limitation:** the current schema does not define `cars.created_at`, but this route sorts by that column. With the provided schema, this request returns `500` until the route/schema mismatch is resolved.

Errors: `401` authentication required; `403` forbidden; `500` server error.

### `GET /cars/:id`

Fetches one of the authenticated customer's cars. Success (`200`): one car object.

Errors: `400` invalid car ID; `401` authentication required; `403` forbidden; `404` car not found; `500` server error.

### `PUT /cars/:id`

Replaces the editable fields of one of the authenticated customer's cars. Success (`200`): the updated car object.

Errors: `400` invalid car ID or invalid car details; `401` authentication required; `403` forbidden; `404` car not found; `409` plate number is already registered; `500` server error.

### `DELETE /cars/:id`

Deletes one of the authenticated customer's cars. Success: `204 No Content` (empty response body).

Errors: `400` invalid car ID; `401` authentication required; `403` forbidden; `404` car not found; `409` the car has bookings; `500` server error.

## Packages and times

- `GET /packages`: all service packages, `[{ "id": "pkg-oil", "name": "...", "price": 11800 }]`. No login needed.
- `GET /slots?date=2026-12-31&bay=Kandy Hub - Bay 01&packageId=pkg-oil`: times when this service cannot start, `[{ "taken": "10:00 AM" }]`. A time is closed when every technician of the branch is busy, using the real length of each service. More technicians open more times. Only one car can start at each time. A branch without technicians takes one car at a time.

## Bookings

- `GET /bookings`: customers get their own bookings. Technicians and admins get all of them.
- `POST /bookings` (customer): `{ "carId", "packageId", "bay", "date", "time", "paymentMethod", "notes" }`. The server works out the price and saves the booking as `Pending`. Every admin gets a notification.
  Errors: `400` invalid details or a time in the past; `404` not your car; `409` the branch is full at that time, or the car is still in another service.
- `PATCH /bookings/:id`: send only what changes.
  - Technician: `status` (`In Progress`, `QA Review`, `Completed`), `techTasks` (6 true/false), `qaChecks` (10 of `Pass`, `Pending`, `Flag`), `inspectorNotes`, `notes`.
  - Admin: `status` (any), `technicianId`. Choosing a technician for a `Pending` booking makes it `Assigned`. Setting it back to `Pending` removes the technician.
  - A technician works at one branch and can only get jobs there (`409`).
  - A technician can have many jobs, but not two open ones that overlap (`409`). A job runs from `time` to `endTime`.
  - A booking without a technician can only be `Pending` or `Cancelled` (`409` for the others).
  - A job can only be completed from QA Review, with all tasks done and all 10 checks passed (`409` if not). The checks can only be changed in QA Review. This is also true for the admin.

## Recommendations

- `GET /recommendations/:carId` (customer): `{ "source": "gemini" | "rules", "recommendations": [...] }`. See `AI_FEATURE.md`.

## Notifications and staff

- `GET /notifications`: your latest 20. `POST /notifications/read`: marks all as read (`204`).
- `GET /technicians` (admin): `[{ "id", "name", "email", "bay" }]`. `bay` is the branch.
- `POST /technicians` (admin): `{ "name", "email", "password", "bay" }` makes a technician account. Same answer and errors as register, `400` without a branch, and `403` if you are not the admin.
- `PATCH /technicians/:id` (admin): `{ "bay" }` moves a technician to another branch. `409` if they still have open jobs at the old one.
