# AI Design Studio — Fullstack (HTML+JS frontend, Node.js backend)

## What's included
- `client/index.html` — single-file HTML+JS frontend (3D background, auth forms, design canvas, AI chat)
- `server/` — Express backend with auth (JWT), project CRUD, and AI proxy endpoint (`/api/ai`) which forwards prompts to OpenAI. Add your OPENAI_API_KEY in `.env`.

## Setup (local)
1. Start MongoDB locally (or use MongoDB Atlas). Default URI in `.env.example`.
2. Backend:
   ```bash
   cd server
   npm install
   cp .env.example .env
   # edit .env and set OPENAI_API_KEY when available
   npm run dev
   ```
3. Frontend:
   - Open `client/index.html` in a browser. **Important:** serve it with a local server (use `npx serve client` or VS Code Live Server) to avoid file:// CORS issues.
   - If backend is on a different host (e.g., http://localhost:4000), set `API` constant in the script inside `client/index.html` to that host.

## Notes
- The AI proxy requires `OPENAI_API_KEY` in server `.env` to work.
- Passwords are hashed with bcrypt; tokens are JWTs.
- This is a demo starter — for production, add input validation, rate limits, HTTPS, CORS lock-down, and proper error handling.
