# Event Booking System

A full-stack web application for discovering events, booking tickets, and managing reservations. The platform provides event management capabilities for administrators and a simple booking experience for users.

## Features

- User registration and authentication
- Secure login using JWT authentication
- Browse upcoming events
- Search and filter events
- Book tickets for available events
- View personal booking history
- Cancel eligible bookings
- Admin dashboard for event management
- Manage event details and available seats

## Technology Stack

**Frontend**
- React.js
- HTML5
- CSS3
- Tailwind CSS

**Backend**
- Node.js
- Express.js
- RESTful APIs
- JWT Authentication

**Database**
- PostgreSQL

**Testing**
- Jest
- Supertest
- React Testing Library

**Tools**
- Git
- GitHub
- Postman
- Visual Studio Code

## Project Structure

```text
Event-Booking-System/
│
├── backend/
├── frontend/
├── docs/
├── prompts/
│
├── README.md
├── TEST_REPORT.md
└── .gitignore
```

## Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- PostgreSQL
- Git

### Installation

Clone the repository:

```bash
git clone https://github.com/DarshitJajadiya/Event-Booking-System.git
```

Navigate to the project directory:

```bash
cd Event-Booking-System
```

### Backend Setup

```bash
cd backend
npm install
cp .env.example .env      # then set DB_PASSWORD, JWT_SECRET and the ADMIN_* values
npm run db:setup          # creates the database, applies migrations and creates the admin account
npm run dev               # starts the API on http://localhost:5000 with auto-reload
```

`npm run db:setup` runs two commands you can also run on their own:

- `npm run db:migrate`: creates the database if missing and applies pending migrations.
- `npm run db:seed`: creates the admin account from `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
  Registration only ever creates regular users, so this is how the admin is made. Running it again
  changes nothing; if a regular account already uses that email, it is promoted to admin.

Check it is running: `GET http://localhost:5000/api/health` returns `{ "status": "ok" }`.

`npm run db:migrate` is safe to run repeatedly: it only applies migrations that have not run yet
(tracked in the `schema_migrations` table). `npm test` sets up its own `event_booking_system_test`
database automatically, so your development data is never touched.

#### Database schema

| Table      | Purpose | Key rules enforced by the database |
|------------|---------|-------------------------------------|
| `users`    | Accounts that can log in (`role` is `user` or `admin`) | Email unique (case-insensitive) |
| `events`   | Code, name, venue, category, start time, ticket price, seats available | Event code unique (case-insensitive); price and seats never negative; known categories only |
| `bookings` | User, event, tickets, total price, booked at, status | At least 1 ticket; status `confirmed` or `cancelled`; `cancelled_at` set exactly when cancelled |

Migrations live in `backend/database/migrations/` as plain, numbered SQL files.

#### API

All errors share one shape: `{ "error": { "message": "...", "details": { "<field>": "..." } } }`.

| Method | Endpoint | Description | Responses |
|--------|----------|-------------|-----------|
| GET  | `/api/health` | Liveness check | 200 |
| POST | `/api/auth/register` | Register with `{ name, email, password }`. Every new account gets the `user` role. | 201 `{ user }`, 400 invalid input, 409 email already registered |
| POST | `/api/auth/login` | Log in with `{ email, password }`. Returns a short-lived access token and sets the refresh token cookie. | 200 `{ accessToken, user }`, 400 missing fields, 401 invalid email or password |
| POST | `/api/auth/refresh` | Uses the refresh cookie to issue a new access token, and rotates the refresh token. | 200 `{ accessToken, user }`, 401 missing, expired, revoked or reused token |
| POST | `/api/auth/logout` | Revokes the current refresh token and clears the cookie. | 204 |
| GET | `/api/events` | Upcoming events, soonest first. *Signed in.* | 200 `{ events }` |
| GET | `/api/events/search` | Upcoming events filtered by `name`, `venue` (partial, case-insensitive), `category`, `from`/`to` (dates; a date-only `to` includes that day), `minPrice`/`maxPrice`. Filters combine. *Signed in.* | 200 `{ events }`, 400 invalid filter |
| POST | `/api/events` | Create an event. *Admin.* | 201 `{ event }`, 400 invalid input, 409 duplicate event code |
| PUT | `/api/events/:id` | Update the fields sent. *Admin.* | 200 `{ event }`, 400, 404, 409 duplicate event code |
| DELETE | `/api/events/:id` | Delete an event and its bookings. *Admin.* | 204, 404 |
| POST | `/api/events/:id/add-seats` | Add seats with `{ "seats": 50 }` (1 to 1,000,000). *Admin.* | 200 `{ event }`, 400, 404 |
| POST | `/api/events/:id/book` | Book tickets with `{ "tickets": 2 }`. *Signed in.* | 201 `{ booking }`, 400 invalid count, more than seats available, or sold out, 404, 409 event already started |
| GET | `/api/bookings/me` | The signed-in user's bookings, newest first, with event details and a `canCancel` flag. *Signed in.* | 200 `{ bookings }` |
| POST | `/api/bookings/:id/cancel` | Cancel your own booking before the event starts; its tickets return to the event. *Signed in.* | 200 `{ booking }`, 403 not your booking, 404, 409 already cancelled or event started |

Event body (all fields required to create; any subset to update):

```json
{
  "eventCode": "ROCK-2027",
  "name": "Rock Night",
  "venue": "City Arena",
  "category": "concert",
  "startsAt": "2027-03-01T18:30:00Z",
  "ticketPrice": 499.5,
  "seatsAvailable": 100
}
```

- `eventCode`: 2–32 letters, digits, `-` or `_`; stored in upper case; unique regardless of letter case.
- `category`: `concert`, `conference`, `sports`, `theatre`, `comedy`, `workshop` or `other`.
- `startsAt`: ISO 8601 with a timezone, and in the future.
- `ticketPrice`: 0 or more, with at most 2 decimals.
- `seatsAvailable`: a whole number, 0 or more.

#### Booking rules and how they are enforced

| Rule | How |
|------|-----|
| Tickets are a whole number ≥ 1 and ≤ seats available; invalid requests change nothing | Validated before and inside the booking transaction; any failure rolls back |
| Past events cannot be booked | Start time checked inside the transaction |
| No overselling under concurrent bookings | The event row is locked (`SELECT … FOR UPDATE`) while seats are checked and reduced |
| Total price = ticket price at booking time × tickets | Calculated in SQL with exact `NUMERIC` arithmetic and stored on the booking |
| Only the booking's owner can cancel, only before the event starts, and only once | The booking row is locked while ownership, status and start time are checked; tickets return to the event in the same transaction |
#### Authentication flow

- **Access token:** a JWT (default lifetime 15 minutes, `ACCESS_TOKEN_EXPIRES_IN`). Send it as
  `Authorization: Bearer <accessToken>`. The frontend keeps it in memory only.
- **Refresh token:** a random value (default lifetime 7 days, `REFRESH_TOKEN_EXPIRES_IN`) in an
  `httpOnly` cookie limited to `/api/auth`, so page scripts cannot read it. Only its SHA-256 hash
  is stored in the database.
- **Rotation:** every refresh revokes the used token and issues a new one. If a revoked token is
  presented again, it may have been stolen, so all of that user's sessions are revoked.
- **Protected routes:** require a valid access token (otherwise `401`). Admin-only routes also
  require the `admin` role (otherwise `403`).

### Frontend Setup

```bash
cd frontend
npm install
```

Database configuration and application startup instructions will be documented as the respective modules are implemented.

## Development

The application is organized into separate frontend and backend modules to maintain clear separation of responsibilities.

The backend handles authentication, event management, ticket bookings, and database operations.

The frontend provides the user interface for interacting with these services.

## Testing

Automated tests are used to verify application functionality, business rules, and API behavior.

Refer to [TEST_REPORT.md](TEST_REPORT.md) for test results.

## Documentation

Additional technical documentation, including database design and API documentation, is maintained in the `docs/` directory.

## License

This project is currently intended for educational and development purposes.