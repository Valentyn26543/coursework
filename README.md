# Polyglot Chat

Realtime multilingual chat. Messages are stored in the original language; each message has a Translate button that renders it in the reader's primary language on demand.

Stack: **NestJS + Prisma + PostgreSQL + Socket.io + JWT** on the backend, **React (Vite) + TanStack Query + Zustand + Tailwind** on the frontend, **LibreTranslate** for translations.

## Prerequisites

- Node.js 20+
- Docker Desktop (for Postgres + LibreTranslate)
- npm

## First-time setup

```bash
# 1. Start Postgres + LibreTranslate
cp .env.example .env
docker compose up -d

# 2. Backend
cd backend
cp .env.example .env
npm install
npx prisma migrate dev --name init
npm run prisma:seed          # optional: creates anna@example.com / bob@example.com (pwd: password123)
npm run start:dev            # API at http://localhost:3000/api/v1

# 3. Frontend (in another terminal)
cd ../frontend
cp .env.example .env
npm install
npm run dev                  # UI at http://localhost:5173
```

LibreTranslate takes ~1–2 minutes on first launch to download language models.

> **Port note:** Postgres is mapped to host port **5433** (not 5432) to avoid clashing with a native Windows/macOS Postgres install. If you don't have a local Postgres, you can change the mapping in `docker-compose.yml` and the `DATABASE_URL` back to 5432.

## Test accounts (after `prisma:seed`)

- `anna@example.com` / `password123` (Ukrainian)
- `bob@example.com` / `password123` (English)

They share a seeded direct chat with one message each. Open the app in two browsers (or incognito) and log in as different users to test realtime + translate.

## Project layout

```
.
├── backend/      # NestJS + Prisma
├── frontend/     # React + Vite
└── docker-compose.yml
```

See `backend/src/modules/*` for the feature modules (auth, users, chats, messages, translations, realtime) and `frontend/src/pages`, `frontend/src/components/chat` for UI.

## REST API

Base: `http://localhost:3000/api/v1`

| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/register` | create account, returns access token + refresh cookie |
| POST | `/auth/login` | sign in |
| POST | `/auth/refresh` | rotate access token via refresh cookie |
| POST | `/auth/logout` | clear refresh cookie |
| GET | `/users/me` | current profile |
| PATCH | `/users/me` | update profile |
| GET | `/users/search?q=` | search users |
| POST | `/chats` | create chat (direct/group) |
| GET | `/chats` | my chats with last message + unread count |
| GET | `/chats/:id` | chat details |
| POST | `/chats/:id/members` | add member (owner/admin) |
| DELETE | `/chats/:id/members/:userId` | remove member |
| POST | `/chats/:id/read` | mark read up to message id |
| GET | `/chats/:id/messages?cursor=&limit=` | paginated history (newest first) |
| POST | `/chats/:id/messages` | REST fallback for sending |
| POST | `/messages/:id/translate` | translate into target or caller's language |

## WebSocket

Namespace `/chat`. Auth via `auth.token` in handshake.

Client → Server: `chat:join`, `chat:leave`, `message:send`, `typing:start`, `typing:stop`.
Server → Client: `message:new`, `presence:update`, `typing:update`, `auth:ok`, `auth:error`.
