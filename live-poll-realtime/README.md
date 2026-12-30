# Live Poll with Instant Results

A full-stack real-time voting app using React, Express, Server-Sent Events (SSE), and MySQL.

## Features
- Vote on a live poll without reloading.
- Results update on every connected browser using Server-Sent Events.
- One vote per browser profile using a generated browser token stored in localStorage.
- The server enforces one vote per token with a MySQL unique constraint.
- Connection indicator: Connected / Reconnecting / Offline.
- EventSource automatically reconnects after a dropped connection. The server sends a fresh result snapshot whenever a client connects or reconnects.
- Results are calculated from database votes, not trusted from the browser.

## Requirements
- Node.js 18+
- MySQL 8+
- Two terminals
- Two browser profiles/devices to test live updates

## 1. Create database
Run `database/schema.sql` in MySQL Workbench.

## 2. Configure backend
```powershell
cd backend
npm install
Copy-Item .env.example .env
```
Edit `.env` with your MySQL credentials, then:
```powershell
npm run dev
```
API: http://localhost:5000

The backend seeds a sample poll if one does not exist.

## 3. Configure frontend
In a second terminal:
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```
Open http://localhost:5173

## 4. Test real-time updates
1. Open the site in two separate browser profiles (for example, Chrome and Edge, or a normal and incognito window).
2. Both should show the same poll and a Connected indicator.
3. Vote in one browser.
4. The results in the other browser should update without refreshing.
5. Try voting again in the same browser. The server rejects the duplicate.
6. Temporarily stop and restart the backend. The browser should show reconnecting, then reconnect and receive the latest result snapshot.

## API
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/poll` | Poll question and current results |
| POST | `/api/vote` | Submit a vote |
| GET | `/api/events` | SSE stream for live result updates |
| GET | `/api/health` | API health |

### Vote body
```json
{
  "optionId": 1,
  "voterToken": "browser-generated-random-token"
}
```

## How SSE works
The browser opens one long-lived `EventSource` connection to `/api/events`. The server sends an initial `results` event and then broadcasts a new `results` event after each successful vote. EventSource automatically retries a broken connection. Each new connection receives a fresh snapshot, so a client that was disconnected does not miss the current totals.

## One vote per browser: important limitation
This implementation creates a random identifier and stores it in that browser's localStorage. The server records that token with a unique database constraint, so the same browser profile cannot submit another vote through the normal app. This is not strong identity verification: a person can clear browser storage, use another browser/device, or manipulate client-side storage. For high-integrity elections, require authenticated accounts or verified one-time credentials and add rate limiting.

## Production checklist
Use HTTPS, authentication or verified voter identity, rate limiting, CSRF/origin protections where appropriate, monitoring, database backups, and a strategy for multiple backend instances (for example Redis pub/sub) so SSE updates reach clients connected to different servers.
