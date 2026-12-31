# ServiceSense

AI-enhanced smart car service booking system (IS1209 Agile Scrum assignment).

## Team

| Role               | Name    | GitHub |
| ------------------ | ------- | ------ |
| Product Owner      |         |        |
| Scrum Master       |         |        |
| Backend Developer  | Mirsadh | xMIRAA |
| Backend Developer  |         |        |
| Frontend Developer |         |        |
| Frontend Developer |         |        |

## Structure

- `/backend`: REST API
- `/frontend`: customer web app
- `/ai-service`: service recommendation engine
- `/docs`: architecture, API spec, sprint documents

## Database setup

1. Create a free Supabase project (or a local PostgreSQL database).
2. Run `backend/database/schema.sql` in the SQL editor, then `backend/database/002_bookings_live.sql` and `backend/database/003_technician_branches.sql`.
3. Copy `backend/.env.example` to `backend/.env` and fill in `DATABASE_URL` (Supabase: Connect -> Session pooler URI) and `JWT_SECRET`.
4. `cd backend && npm install && npm run dev`
5. In a second terminal: `node tests/smoke.js`

## Run the app

The app runs in two terminals. Start the backend first.

**Terminal 1 - backend**

```sh
cd backend
npm install
npm run dev
```

Check that it is running at http://localhost:5000/health.

**Terminal 2 - frontend**

```sh
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The frontend sends `/api` requests to `http://localhost:5000`. To use another address, set `VITE_API_URL` in `frontend/.env`.

**One command:** From the repository root, run `npm install` and `npm run install:all` once, then `npm run dev` to launch the backend and frontend together with labelled output.

**AI recommendations:** copy `ai-service/.env.example` to `ai-service/.env` and add a Gemini key. Without a key, simple backup rules are used. See `docs/AI_FEATURE.md`.

## Put it online

See `docs/DEPLOY.md`.

## Workflow

- `main` is protected. Never commit directly to it.
- Create one branch per Jira ticket: `feature/BOOK-12-booking-api`
- Commit messages start with the ticket key: `BOOK-12: add slot endpoint`
- Open a Pull Request and get 1 review before merging.
- Never commit `.env` files or secrets.
