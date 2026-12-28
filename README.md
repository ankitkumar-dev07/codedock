# CodeDock

A workspace for building software. This is a core release.

## Included

Accounts (bcrypt, JWT in HTTP-only cookie), projects, files, Monaco editor, AI explain / change / review / debug / plan with diff approval.

## Not yet built

Landing page, dashboard, password reset, profile and settings, LangGraph Python agents, test runner and code execution, GitHub integration, Socket.IO, Redis/BullMQ, Docker, saved history. Styling is plain CSS, not Tailwind.

## Run locally (Node 22+)

1. `cp .env.example .env` and fill it in. For MongoDB Atlas, create a free cluster and database user, allow your IP, and copy the connection string.
2. `npm install`
3. `npm run dev:server` and, in a second terminal, `npm run dev:client`. Open http://localhost:5173.

For Ollama, run `ollama pull <model>` and set AI_BASE_URL and AI_MODEL.

## Deploy on Render

Push to GitHub, create a Blueprint from `render.yaml`, enter the variables, and allow Render's outbound IPs in Atlas. A hosted app cannot reach Ollama on your computer.

## API (`/api/v1`)

GET health; POST auth/register, auth/login, auth/logout; GET, POST projects; DELETE projects/:id; GET, PUT projects/:id/files; DELETE projects/:id/files/:fileId; POST ai.
