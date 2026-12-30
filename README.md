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
2. Run `backend/database/schema.sql` in the SQL editor.
3. Copy `backend/.env.example` to `backend/.env` and fill in `DATABASE_URL` (Supabase: Connect -> Session pooler URI) and `JWT_SECRET`.
4. `cd backend && npm install && npm run dev`
5. In a second terminal: `node tests/smoke.js`

## Workflow

- `main` is protected. Never commit directly to it.
- Create one branch per Jira ticket: `feature/BOOK-12-booking-api`
- Commit messages start with the ticket key: `BOOK-12: add slot endpoint`
- Open a Pull Request and get 1 review before merging.
- Never commit `.env` files or secrets.
