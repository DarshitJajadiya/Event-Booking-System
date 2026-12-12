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
cp .env.example .env      # then set DB_PASSWORD (and other values if they differ)
npm run db:migrate        # creates the database if missing and applies all migrations
npm run dev               # starts the API on http://localhost:5000 with auto-reload
```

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