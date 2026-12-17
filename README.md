# Ticket World API

Ticket World is a backend REST API for community events and ticket bookings. Organizers create and manage events, and attendees book seats. Available seats are checked and the ticket price is calculated automatically.

- **Live URL:** https://ticket-world.vercel.app
- **GitHub Repo:** https://github.com/himu004/ticket_world
- **Interview Video:** https://drive.google.com/drive/folders/13Y0Y17DgMokvjnp7SqCnkvvqKEk2CEDN?usp=sharing

## Tech Stack

- Node.js, TypeScript (strict mode), Express 5
- PostgreSQL with the native `pg` Pool and raw parameterized SQL (no ORM)
- bcrypt for password hashing, jsonwebtoken for JWT authentication
- tsup for the build, deployed on Vercel, database on NeonDB

## Features

- User signup and login with hashed passwords and JWT
- Role based access: `attendee` and `organizer`
- Organizers create, update and delete their own events
- Public event list with case-insensitive search on title and description
- Ticket booking with seat check and automatic price calculation
- Booking and cancel run inside database transactions, so seats always stay correct
- Centralized error handling with a consistent JSON error format

## Folder Structure

```text
src/
├── app.ts                  # express app, routes, 404 and error handler
├── server.ts               # connects DB, creates tables, starts server
├── config/
│   ├── index.ts            # environment variables
│   ├── db.ts               # pg Pool
│   └── initdb.schema.ts    # CREATE TABLE queries
├── middlewares/
│   ├── auth.middleware.ts  # verifyToken + authorizedRoles
│   └── globalErrorHandler.ts
├── types/express.d.ts      # adds req.user type
├── utils/                  # AppError, jwtHelpers, passwordHelpers, parseId
└── modules/
    ├── auth/               # interface, validation, service, controller, routes
    ├── events/
    └── bookings/
```

## Setup

1. Clone the repo and install packages:
   ```bash
   git clone https://github.com/himu004/ticket_world.git
   cd ticket_world
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your values:
   ```env
   DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
   JWT_SECRET=change_this_to_a_long_random_secret
   JWT_EXPIRES_IN=7d
   PORT=5000
   ```
3. Run in development. Tables are created automatically on start:
   ```bash
   npm run dev
   ```
4. Build and start for production:
   ```bash
   npm run build
   npm start
   ```

## Deployment (Vercel)

1. Run `npm run build` and commit the `dist/` folder. Vercel serves `dist/server.js` (see `vercel.json`).
2. Import the GitHub repo in Vercel.
3. Add `DATABASE_URL`, `JWT_SECRET` and `JWT_EXPIRES_IN` in Vercel → Project → Settings → Environment Variables.

## Authentication

Protected endpoints need the JWT in the `Authorization` header. Both formats work:

```text
Authorization: Bearer <JWT_TOKEN>
Authorization: <JWT_TOKEN>
```

- Missing, invalid or expired token → `401`
- Valid token but wrong role or not the owner → `403`

## API Endpoints

Base URL: `https://ticket-world.vercel.app/api/v1`

| #   | Method | Endpoint                                 | Access                  |
| --- | ------ | ---------------------------------------- | ----------------------- |
| 1   | POST   | `/auth/signup`                           | Public                  |
| 2   | POST   | `/auth/login`                            | Public                  |
| 3   | POST   | `/events`                                | organizer               |
| 4   | GET    | `/events` or `/events?search=TypeScript` | Public                  |
| 5   | GET    | `/events/:id`                            | Public                  |
| 6   | PATCH  | `/events/:id`                            | Event owner (organizer) |
| 7   | DELETE | `/events/:id`                            | Event owner (organizer) |
| 8   | POST   | `/bookings`                              | attendee or organizer   |
| 9   | GET    | `/bookings`                              | Any logged-in user      |
| 10  | PATCH  | `/bookings/:id/cancel`                   | Booking owner           |

### 1. POST `/auth/signup`

`role` is optional (default `attendee`). Only `attendee` or `organizer` are accepted.

```json
{
  "name": "Sarah Connor",
  "email": "sarah@ticketworld.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

`201` → `"User registered successfully"`, `data`: `id, name, email, role, created_at, updated_at` (no password)
Errors: `400` validation · `409` email already registered

### 2. POST `/auth/login`

```json
{
  "email": "sarah@ticketworld.com",
  "password": "securePassword123"
}
```

`200` → `"Login successful"`, `data`: `{ "token": "...", "user": { "id", "name", "email", "role" } }`
Errors: `400` validation · `401` invalid email or password

### 3. POST `/events`

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2027-01-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.0
}
```

`201` → `"Event created successfully"` with the event. `available_seats` starts equal to `total_seats`, and `organizer_id` comes from the token.
Errors: `400` validation · `401` · `403` not an organizer

### 4. GET `/events`

Optional `search` matches `title` or `description` (case-insensitive, partial match). Newest first.
`200` → `"Events retrieved successfully"`, `data` is an array (`[]` when nothing matches).

### 5. GET `/events/:id`

`200` → `"Event retrieved successfully"`, the event with a nested `organizer: { id, name, email }`.
Errors: `400` invalid id · `404` event not found

### 6. PATCH `/events/:id`

Send at least one of `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`. Only the sent fields change.
If `total_seats` changes, `available_seats = new total_seats - confirmed tickets sold`.

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

`200` → `"Event updated successfully"` with the updated event.
Errors: `400` validation / empty body / total below tickets sold · `401` · `403` not the owner · `404` event not found

### 7. DELETE `/events/:id`

Blocked when the event has confirmed bookings. Cancelled bookings are deleted together with the event.
`200` → `{ "success": true, "message": "Event deleted successfully", "data": null }`
Errors: `400` has confirmed bookings · `401` · `403` not the owner · `404` event not found

### 8. POST `/bookings`

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

`201` → `"Tickets booked successfully"` with the booking (`status: "confirmed"`). `total_price = event.price * tickets_booked`.
Errors: `400` validation / insufficient seats / event already passed · `401` · `403` organizer booking own event · `404` event not found

### 9. GET `/bookings`

Returns only your own bookings, newest first, each with a nested `event: { id, title, date, location }`.
`200` → `"Bookings retrieved successfully"` (`[]` when you have none)
Errors: `401`

### 10. PATCH `/bookings/:id/cancel`

Sets the status to `cancelled` and returns the seats to the event.
`200` → `"Booking cancelled successfully"` with the updated booking.
Errors: `400` invalid id / event already passed · `401` · `403` not your booking · `404` booking not found · `409` already cancelled

## Response Format

Success:

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": []
}
```

Error:

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```
