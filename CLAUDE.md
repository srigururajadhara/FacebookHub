# CLAUDE.md - FeedbackHub Project Rules

> Project-specific rules for Claude Code. This file is read automatically.

---

## Project Overview

**Project Name:** FeedbackHub
**Description:** Customer feedback SaaS: build forms, share via QR codes, collect reviews, AI sentiment analysis, analytics dashboard.
**Tech Stack:**
- Backend: FastAPI + Python 3.11+
- Frontend: React + Vite + TypeScript
- Database: PostgreSQL + SQLAlchemy + Alembic
- Auth: JWT + Google OAuth
- UI: Chakra UI
- AI: OpenAI API (sentiment analysis)
- Payments: none

---

## Project Structure

```
feedbackhub/
├── backend/
│   ├── app/
│   │   ├── main.py, config.py, database.py
│   │   ├── models/        # user.py, form.py, question.py, response.py, answer.py, sentiment.py
│   │   ├── schemas/
│   │   ├── routers/       # auth.py, forms.py, public.py, responses.py, analytics.py
│   │   ├── services/      # sentiment.py (OpenAI), qr.py, analytics.py
│   │   └── auth/
│   ├── alembic/
│   ├── tests/
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── components/, pages/, hooks/, services/, context/, types/
├── skills/           # Skill files
├── agents/           # Agent definitions
├── .claude/commands/ # /generate-prp, /execute-prp
└── PRPs/
```

---

## Code Standards

### Python (Backend)
```python
# ALWAYS use type hints and docstrings on public functions
async def create_form(db: Session, user_id: int, data: FormCreate) -> Form:
    """
    Create a new feedback form.

    Args:
        db: Database session
        user_id: Owner of the form
        data: Form creation data

    Returns:
        Created Form object
    """
```

### TypeScript (Frontend)
```typescript
// ALWAYS define interfaces - NO any types
interface Form { id: number; title: string; slug: string; status: 'draft' | 'active' | 'closed'; }

const fetchForm = async (id: number): Promise<Form> => { /* ... */ };
```

---

## Forbidden Patterns

### Backend
- ❌ Never use `print()` - use `logging`
- ❌ Never store passwords in plain text - use bcrypt
- ❌ Never hardcode secrets - use environment variables
- ❌ Never use `SELECT *` - specify columns
- ❌ Never skip input validation
- ❌ Never call OpenAI in a request path that blocks submission - use background tasks
- ❌ Never log or return `OPENAI_API_KEY`, or send it to the frontend

### Frontend
- ❌ Never use `any` type
- ❌ Never leave console.log in production
- ❌ Never skip error handling in async operations
- ❌ Never use inline styles - use Chakra UI props/theme

---

## Module-Specific Rules

### Forms
- Every form belongs to a user (`user_id` FK); all queries are scoped to the current user
- Form status is one of: `draft`, `active`, `closed`
- `slug` is unique, URL-safe and random (not guessable from sequential IDs)
- Question type is one of: `rating`, `text`, `multiple_choice`, `yes_no`
- QR codes encode the public URL `{FRONTEND_URL}/f/{slug}`

### Reviews
- Public submission endpoints need no auth but MUST be rate limited and validated
- Only `active` forms accept responses
- Sanitize all free-text answers (XSS); enforce max lengths
- Respondent email/name are optional; treat as personal data

### Sentiment
- Label is one of: `positive`, `neutral`, `negative`; score in [-1.0, 1.0]
- Request structured JSON from OpenAI and validate it with a Pydantic schema
- Use timeout + retry; on failure leave the result empty and allow re-analysis
- Model name comes from `OPENAI_MODEL` env var
- Mock OpenAI in all tests

### Dashboard
- Aggregate in SQL, not in Python loops
- Only include the current user's forms

---

## API Conventions

- All endpoints prefixed with `/api/v1/` (auth routes under `/auth`)
- Public (no-auth) endpoints live under `/api/v1/public/`
- Use plural nouns for resources: `/forms`, `/responses`
- Status codes: 200 Success, 201 Created, 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 409 Conflict, 429 Too Many Requests

---

## Authentication

### JWT Configuration
- Access token expires: 30 minutes
- Refresh token expires: 7 days
- Algorithm: HS256

### OAuth Providers
- Google OAuth 2.0 enabled
- Always verify the state parameter for CSRF protection

---

## Environment Variables

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/feedbackhub

# Auth
SECRET_KEY=your-secret-key-change-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# Google OAuth
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret

# OpenAI (server-side only)
OPENAI_API_KEY=your-openai-api-key
OPENAI_MODEL=gpt-4o-mini

# URLs
FRONTEND_URL=http://localhost:5173
VITE_API_URL=http://localhost:8000
```

Keep real values in `.env` (gitignored). Commit only `.env.example`.

---

## Development Commands

```bash
# Backend
cd backend
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload

# Frontend
cd frontend
npm install
npm run dev

# Docker
docker-compose up -d

# Tests
pytest backend/tests -v
cd frontend && npm test

# Linting
ruff check backend/
cd frontend && npm run lint && npm run type-check
```

---

## Commit Message Format

```
feat([module]): add [feature]
fix([module]): fix [bug]
refactor([module]): refactor [component]
test([module]): add tests for [feature]
docs: update [documentation]
```

---

## Skills Reference

| Task | Skill to Read |
|------|---------------|
| Database models | skills/DATABASE.md |
| API + Auth | skills/BACKEND.md |
| React + UI | skills/FRONTEND.md |
| Testing | skills/TESTING.md |
| Deployment | skills/DEPLOYMENT.md |

---

## Agent Coordination

For complex tasks, the ORCHESTRATOR coordinates:
- DATABASE-AGENT → models and migrations
- BACKEND-AGENT → API development
- FRONTEND-AGENT → UI components
- TEST-AGENT → Testing
- REVIEW-AGENT → Code review
- DEVOPS-AGENT → Deployment

Read agent definitions in `/agents/` folder.
