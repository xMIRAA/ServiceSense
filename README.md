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

## Workflow

- `main` is protected. Never commit directly to it.
- Create one branch per Jira ticket: `feature/BOOK-12-booking-api`
- Commit messages start with the ticket key: `BOOK-12: add slot endpoint`
- Open a Pull Request and get 1 review before merging.
- Never commit `.env` files or secrets.
