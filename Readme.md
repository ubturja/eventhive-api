# EventHive – Event & Ticket Booking Platform

This repository contains the solutions of my **Next Level Software Development with AI Engineering assignment - 2**. The tasks cover modular backend architecture with Node.js, Express 5, and strict TypeScript; relational database design and parameterized raw SQL queries with PostgreSQL (`pg`); JWT authentication and Role-Based Access Control (`attendee` and `organizer`); request schema validation with Zod; concurrency-safe seat inventory management using database transactions (`FOR UPDATE`); and centralized error handling.

---

## Links

* **Live Deployment URL:** `https://eventhive-api-xi-eight.vercel.app/api/v1`
* **Interview Video Link:** `https://drive.google.com/drive/folders/1T4-uSViFc_EHSoJKMpDPbKAi_3aQ1LbT?usp=sharing`

---

## Project Overview

**EventHive** is a scalable, modular RESTful backend platform built for community event management and ticket reservations.

### Core Features
* **Authentication & Authorization:** Stateless JWT authentication (`{ id, role }`) with `bcrypt` password hashing and role-based permissions (`attendee` and `organizer`). Supports both `Authorization: Bearer <token>` and raw `Authorization: <token>` headers.
* **Event Management:** Organizers can create, update, and delete their own events. Updating `total_seats` dynamically recalculates `available_seats` against confirmed ticket sales, and deleting events with active confirmed bookings is prevented.
* **Search & Discovery:** Public endpoints to browse all events with case-insensitive keyword filtering (`?search=`) across titles and descriptions, or inspect individual events with organizer details.
* **Transactional Ticket Booking & Cancellation:** Uses PostgreSQL transactions with row-level locks (`SELECT ... FOR UPDATE`) to prevent race conditions and overselling, enforces seat availability and future-date checks, prevents organizers from booking their own events, and automatically restores seat inventory upon booking cancellation.

---

## Tech Stack

* **Runtime & Language:** Node.js (LTS), TypeScript (`strict: true`)
* **Framework:** Express 5.x
* **Database:** PostgreSQL (`pg` native driver with connection pooling and parameterized SQL)
* **Validation:** Zod
* **Security:** `jsonwebtoken` (JWT), `bcrypt`

---

## Project Structure

```text
eventhive/
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
├── vercel.json
├── schema.sql
├── README.md
└── src/
    ├── app.ts
    ├── server.ts
    ├── types/
    │   └── express.d.ts
    ├── config/
    │   ├── env.ts
    │   └── db.ts
    ├── middleware/
    │   ├── auth.middleware.ts
    │   ├── error.middleware.ts
    │   └── validate.middleware.ts
    ├── utils/
    │   ├── AppError.ts
    │   ├── jwt.ts
    │   └── response.ts
    └── modules/
        ├── auth/
        │   ├── auth.validation.ts
        │   ├── auth.repository.ts
        │   ├── auth.service.ts
        │   ├── auth.controller.ts
        │   └── auth.route.ts
        ├── event/
        │   ├── event.validation.ts
        │   ├── event.repository.ts
        │   ├── event.service.ts
        │   ├── event.controller.ts
        │   └── event.route.ts
        └── booking/
            ├── booking.validation.ts
            ├── booking.repository.ts
            ├── booking.service.ts
            ├── booking.controller.ts
            └── booking.route.ts
```

---

## Setup Instructions

### Prerequisites
* Node.js v22+ (LTS)
* PostgreSQL 15+ (local installation or cloud instance such as Supabase / NeonDB)

### Local Installation & Run

1. **Clone the repository:**
   ```bash
   git clone <your-repository-url>
   cd <repository-folder>
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Update `.env` with your PostgreSQL connection URI and JWT secret.

4. **Database setup:**
   Ensure the target database exists (e.g., `CREATE DATABASE eventhive;`). Tables, constraints, indexes, and `updated_at` triggers are initialized automatically on server startup, or you can run `schema.sql` manually.

5. **Run the application:**
   * **Development mode:**
     ```bash
     npm run dev
     ```
   * **Production build & start:**
     ```bash
     npm run build
     npm start
     ```

---

## Environment Variables (`.env.example`)

```env
PORT=5000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/eventhive
JWT_SECRET=replace_with_a_strong_random_secret_key
JWT_EXPIRES_IN=7d
BCRYPT_SALT_ROUNDS=10
```

| Variable | Required | Description | Default |
| :--- | :--- | :--- | :--- |
| `PORT` | No | Port number for the Express HTTP server | `5000` |
| `DATABASE_URL` | Yes | PostgreSQL connection string | — |
| `JWT_SECRET` | Yes | Secret key used to sign and verify JWT tokens | — |
| `JWT_EXPIRES_IN` | No | JWT expiration duration (e.g., `7d`, `24h`) | `7d` |
| `BCRYPT_SALT_ROUNDS` | No | Salt rounds for `bcrypt` password hashing (`8`–`12`) | `10` |

---

## API Endpoint Documentation

All endpoints are prefixed with `/api/v1`.

### Endpoints Summary

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/signup` | Public | Register a new `attendee` or `organizer` |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and receive JWT token |
| `POST` | `/api/v1/events` | Organizer | Create a new event |
| `GET` | `/api/v1/events` | Public | List all events (supports `?search=`) |
| `GET` | `/api/v1/events/:id` | Public | Get event details with organizer info |
| `PATCH` | `/api/v1/events/:id` | Organizer (Owner) | Partially update an owned event |
| `DELETE` | `/api/v1/events/:id` | Organizer (Owner) | Delete an owned event (if no confirmed bookings) |
| `POST` | `/api/v1/bookings` | Authenticated | Book tickets for an event |
| `GET` | `/api/v1/bookings` | Authenticated | List current user's bookings |
| `PATCH` | `/api/v1/bookings/:id/cancel` | Booking Owner | Cancel a confirmed booking and restore seats |

---

### Standard Response Envelopes

**Success Response (`200` / `201`)**
```json
{
  "success": true,
  "message": "Descriptive success message",
  "data": {}
}
```

**Error Response (`400` / `401` / `403` / `404` / `409` / `500`)**
```json
{
  "success": false,
  "message": "Descriptive error message",
  "errors": [
    {
      "field": "email",
      "message": "Invalid email address"
    }
  ]
}
```

---

### 1. Authentication

#### `POST /api/v1/auth/signup`
Registers a new user account. `role` defaults to `"attendee"` if omitted.

* **Access:** Public
* **Request Body:**
  ```json
  {
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "password": "securePassword123",
    "role": "organizer"
  }
  ```
* **Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "User registered successfully",
    "data": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer",
      "created_at": "2026-12-02T10:00:00.000Z",
      "updated_at": "2026-12-02T10:00:00.000Z"
    }
  }
  ```
* **Error Codes:** `400` (Validation error), `409` (Email already registered)

---

#### `POST /api/v1/auth/login`
Authenticates an existing user and returns a signed JWT token.

* **Access:** Public
* **Request Body:**
  ```json
  {
    "email": "sarah@eventhive.com",
    "password": "securePassword123"
  }
  ```
* **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Login successful",
    "data": {
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "user": {
        "id": 1,
        "name": "Sarah Connor",
        "email": "sarah@eventhive.com",
        "role": "organizer"
      }
    }
  }
  ```
* **Error Codes:** `400` (Validation error), `401` (Invalid email or password)

---

### 2. Events

#### `POST /api/v1/events`
Creates a new event with `available_seats` initialized to `total_seats`.

* **Access:** Protected (`organizer` only)
* **Headers:** `Authorization: Bearer <token>`
* **Request Body:**
  ```json
  {
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns.",
    "category": "tech",
    "date": "2026-12-25T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "price": 1500
  }
  ```
* **Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Event created successfully",
    "data": {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns.",
      "category": "tech",
      "date": "2026-12-25T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-12-02T10:05:00.000Z",
      "updated_at": "2026-12-02T10:05:00.000Z"
    }
  }
  ```
* **Error Codes:** `400` (Validation error), `401` (Missing/invalid token), `403` (Attendee role forbidden)

---

#### `GET /api/v1/events`
Retrieves all events ordered by newest first. Supports case-insensitive partial matching via `?search=` across `title` and `description`.

* **Access:** Public
* **Query Parameters:** `search` (optional) — e.g., `/api/v1/events?search=typescript`
* **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Events retrieved successfully",
    "data": [
      {
        "id": 1,
        "title": "TypeScript Advanced Architecture",
        "description": "Deep dive into enterprise TS patterns.",
        "category": "tech",
        "date": "2026-12-25T10:00:00.000Z",
        "location": "Dhaka Tech Hub",
        "total_seats": 50,
        "available_seats": 48,
        "price": "1500.00",
        "organizer_id": 1,
        "created_at": "2026-12-02T10:05:00.000Z",
        "updated_at": "2026-12-02T10:10:00.000Z"
      }
    ]
  }
  ```

---

#### `GET /api/v1/events/:id`
Retrieves full details of a single event along with nested organizer details.

* **Access:** Public
* **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Event retrieved successfully",
    "data": {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns.",
      "category": "tech",
      "date": "2026-12-25T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 48,
      "price": "1500.00",
      "organizer_id": 1,
      "organizer": {
        "id": 1,
        "name": "Sarah Connor",
        "email": "sarah@eventhive.com"
      },
      "created_at": "2026-12-02T10:05:00.000Z",
      "updated_at": "2026-12-02T10:10:00.000Z"
    }
  }
  ```
* **Error Codes:** `400` (Invalid ID parameter), `404` (Event not found)

---

#### `PATCH /api/v1/events/:id`
Partially updates an event owned by the authenticated organizer. If `total_seats` is updated, `available_seats` is recalculated as `total_seats - confirmed_tickets_sold`.

* **Access:** Protected (Event owner `organizer`)
* **Headers:** `Authorization: Bearer <token>`
* **Request Body (at least one field required):**
  ```json
  {
    "title": "TypeScript Masterclass",
    "total_seats": 60
  }
  ```
* **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Event updated successfully",
    "data": {
      "id": 1,
      "title": "TypeScript Masterclass",
      "description": "Deep dive into enterprise TS patterns.",
      "category": "tech",
      "date": "2026-12-25T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 60,
      "available_seats": 58,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-12-02T10:05:00.000Z",
      "updated_at": "2026-12-02T10:15:00.000Z"
    }
  }
  ```
* **Error Codes:** `400` (Validation error or new `total_seats` lower than tickets already sold), `401` (Unauthorized), `403` (Not event owner), `404` (Event not found)

---

#### `DELETE /api/v1/events/:id`
Deletes an event owned by the authenticated organizer if no `confirmed` bookings exist.

* **Access:** Protected (Event owner `organizer`)
* **Headers:** `Authorization: Bearer <token>`
* **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Event deleted successfully",
    "data": null
  }
  ```
* **Error Codes:** `400` (Active confirmed bookings exist), `401` (Unauthorized), `403` (Not event owner), `404` (Event not found)

---

### 3. Bookings

#### `POST /api/v1/bookings`
Books tickets for a future event and atomically decrements `available_seats`. Organizers cannot book tickets for their own events.

* **Access:** Protected (`attendee` or `organizer`)
* **Headers:** `Authorization: Bearer <token>`
* **Request Body:**
  ```json
  {
    "event_id": 1,
    "tickets_booked": 2
  }
  ```
* **Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Tickets booked successfully",
    "data": {
      "id": 1,
      "event_id": 1,
      "attendee_id": 2,
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-12-02T10:10:00.000Z",
      "updated_at": "2026-12-02T10:10:00.000Z"
    }
  }
  ```
* **Error Codes:** `400` (Validation error, past event, or insufficient seats), `401` (Unauthorized), `403` (Organizer booking own event), `404` (Event not found)

---

#### `GET /api/v1/bookings`
Retrieves all bookings belonging to the currently authenticated user, including nested event summary details.

* **Access:** Protected (Authenticated user)
* **Headers:** `Authorization: Bearer <token>`
* **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Bookings retrieved successfully",
    "data": [
      {
        "id": 1,
        "event": {
          "id": 1,
          "title": "TypeScript Masterclass",
          "date": "2026-12-25T10:00:00.000Z",
          "location": "Dhaka Tech Hub"
        },
        "tickets_booked": 2,
        "total_price": "3000.00",
        "status": "confirmed",
        "created_at": "2026-12-02T10:10:00.000Z"
      }
    ]
  }
  ```
* **Error Codes:** `401` (Unauthorized)

---

#### `PATCH /api/v1/bookings/:id/cancel`
Cancels a confirmed booking owned by the authenticated user and atomically restores `tickets_booked` back to the event's `available_seats`.

* **Access:** Protected (Booking owner)
* **Headers:** `Authorization: Bearer <token>`
* **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Booking cancelled successfully",
    "data": {
      "id": 1,
      "event_id": 1,
      "attendee_id": 2,
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "cancelled",
      "created_at": "2026-12-02T10:10:00.000Z",
      "updated_at": "2026-12-02T10:20:00.000Z"
    }
  }
  ```
* **Error Codes:** `400` (Invalid ID or event has already passed), `401` (Unauthorized), `403` (Not booking owner), `404` (Booking not found), `409` (Booking is already cancelled)