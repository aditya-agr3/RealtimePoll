# Live Polling System

Resilient real-time polling app with two personas:
- Teacher: creates polls, monitors live results, and views poll history.
- Student: joins by name per tab, submits one vote, and sees synchronized timer/results.

## Tech Stack
- Frontend: React + TypeScript + Vite + custom hooks
- Backend: Node.js + Express + Socket.io + TypeScript
- Database: MongoDB + Mongoose (persistent polls and votes)

## Run Locally
1. Copy env files:
   - `server/.env.example` -> `server/.env`
   - `client/.env.example` -> `client/.env`
2. Ensure MongoDB is running.
3. Install and run:
   - `npm install`
   - `npm run dev`
4. Open:
   - Frontend: `http://localhost:5173`
   - Backend health: `http://localhost:4000/health`

## Resilience Features Implemented
- Poll state persists in DB and is restored via `GET /api/polls/state` on refresh.
- Timer is server-authoritative (`startedAt`/`endsAt` persisted + socket timer ticks).
- Late joiners see remaining time from server, not full duration.
- Votes are persisted and constrained with unique index (`pollId + studentSessionId`) to prevent double-voting/race abuse.
- Poll history is fetched from DB (`GET /api/polls/history`).

## Architecture
- `server/src/controllers`: HTTP controller layer
- `server/src/services`: business logic and DB access
- `server/src/sockets`: socket event handling (delegates logic to service)
- `client/src/hooks`: custom hooks for socket/session/timer/state logic
- `client/src/components`: presentation components
