# Appointment Booking System

A beginner-friendly full-stack appointment booking application.

## Stack
- React + Vite
- Node.js + Express
- MySQL 8+
- mysql2, express-validator

## Requirements
- Node.js 18+
- MySQL Server 8+
- MySQL Workbench (optional)

## 1. Create the database
Open MySQL Workbench and run `database/schema.sql`.

This creates:
- `appointment_booking` database
- `users`, `slots`, and `bookings` tables
- a unique constraint that prevents two active bookings for the same slot

## 2. Configure the backend
Open a terminal in `backend`:

```powershell
npm install
Copy-Item .env.example .env
```

Edit `.env` and enter your MySQL username/password.

Example:
```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=appointment_booking
CLIENT_URL=http://localhost:5173
```

Start the API:
```powershell
npm run dev
```

API runs at `http://localhost:5000`.

## 3. Configure the frontend
Open a second terminal in `frontend`:

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Open the URL Vite prints, usually `http://localhost:5173`.

## 4. Generate appointment slots
The project seeds the database with sample slots for the next 14 days when the API starts. By default, slots are generated from 9:00 AM to 5:00 PM, every 30 minutes, Monday to Saturday. Existing slots are not duplicated.

## API endpoints
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | API health |
| GET | `/api/slots?date=YYYY-MM-DD` | List slots for a date |
| POST | `/api/bookings` | Create a booking |
| GET | `/api/bookings/:reference` | Get booking details |
| DELETE | `/api/bookings/:reference` | Cancel a booking |

### Example booking request
```json
{
  "slotId": 1,
  "name": "Aarya",
  "email": "aarya@example.com",
  "phone": "9876543210"
}
```

## Double-booking protection
The database has a generated column `active_slot_id`:
- It equals `slot_id` while a booking is `CONFIRMED`.
- It is `NULL` after cancellation.

A unique index on `active_slot_id` permits only one confirmed booking per slot. MySQL allows multiple NULL values in a unique index, so a cancelled slot can be booked again.

The API also uses a transaction and maps duplicate-key errors to HTTP 409 Conflict. The database constraint is the final protection even if simultaneous requests pass an earlier availability check.

## Test simultaneous bookings
1. Open Postman.
2. Send two `POST /api/bookings` requests at nearly the same time using the same `slotId` but different customer details.
3. One request should return `201 Created`; the other should return `409 Conflict`.
4. Cancel the first booking using `DELETE /api/bookings/REFERENCE`.
5. The slot should become available again.

## Notes
- This is a learning project, not a production-ready medical or payment system.
- For production, add authentication, rate limiting, email verification, audit logs, HTTPS, backups, and stronger operational monitoring.
