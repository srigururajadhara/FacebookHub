# PRP: FeedbackHub

> Implementation blueprint for parallel agent execution

---

## METADATA

| Field | Value |
|-------|-------|
| **Product** | FeedbackHub |
| **Type** | SaaS |
| **Version** | 1.0 |
| **Created** | 2026-12-12 |
| **Complexity** | Medium |

---

## PRODUCT OVERVIEW

**Description:** Businesses create feedback forms, share them via QR code or link, collect customer reviews without customer login, and get AI sentiment analysis plus a simple analytics dashboard.

**Value Proposition:** Small businesses (restaurants, shops, salons) get a scan-and-submit feedback flow and instantly see how customers feel, without reading every response.

**MVP Scope:**
- [ ] User registration and login (email/password + Google)
- [ ] Create a form and get a QR code and share link
- [ ] Customers submit feedback without logging in
- [ ] AI sentiment label on each response (OpenAI)
- [ ] Simple dashboard: total responses, average rating, sentiment breakdown, responses over time, recent feedback, form/date filters

**Post-MVP (do NOT build):** top themes, sentiment trend, per-question ratings, "needs attention" list, CSV export, form branding, email notifications, admin panel, payments.

---

## TECH STACK

| Layer | Technology | Skill Reference |
|-------|------------|-----------------|
| Backend | FastAPI + Python 3.11+ | skills/BACKEND.md |
| Frontend | React + TypeScript + Vite | skills/FRONTEND.md |
| Database | PostgreSQL + SQLAlchemy + Alembic | skills/DATABASE.md |
| Auth | JWT + bcrypt + Google OAuth | skills/BACKEND.md |
| UI | Chakra UI | skills/FRONTEND.md |
| AI | OpenAI API (`OPENAI_MODEL`, default `gpt-4o-mini`) | skills/BACKEND.md |
| QR codes | `qrcode` Python library | skills/BACKEND.md |
| Charts | Chakra-compatible chart lib (e.g. Recharts) | skills/FRONTEND.md |
| Testing | pytest + React Testing Library | skills/TESTING.md |
| Deployment | Docker + GitHub Actions | skills/DEPLOYMENT.md |

---

## DATABASE MODELS (7)

### User
id, email (unique), hashed_password (nullable for OAuth-only), full_name, is_active, is_verified, oauth_provider, created_at

### RefreshToken
id, user_id (FK User), token, expires_at, revoked

### Form
id, user_id (FK User), title, description, slug (unique, random, URL-safe), status (`draft` | `active` | `closed`), created_at, updated_at
- Relationship: has many Question, has many Response

### Question
id, form_id (FK Form, cascade delete), text, type (`rating` | `text` | `multiple_choice` | `yes_no`), options (JSON, for multiple_choice), required (bool), position

### Response
id, form_id (FK Form, cascade delete), overall_rating (1-5, nullable), respondent_name (nullable), respondent_email (nullable), submitted_at
- Index: (form_id, submitted_at)

### Answer
id, response_id (FK Response, cascade delete), question_id (FK Question), value (text/JSON)

### SentimentResult
id, response_id (FK Response, unique, cascade delete), label (`positive` | `neutral` | `negative`), score (-1.0 to 1.0), summary (short text), model, analyzed_at

---

## MODULES

### Module 1: Authentication
**Agents:** DATABASE-AGENT + BACKEND-AGENT + FRONTEND-AGENT

**Backend Endpoints:**
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /auth/register | Create account |
| POST | /auth/login | Get tokens |
| POST | /auth/refresh | Refresh access token |
| POST | /auth/logout | Revoke refresh token |
| GET | /auth/me | Current user |
| PUT | /auth/me | Update profile |
| GET | /auth/google | Start Google OAuth (state param for CSRF) |
| GET | /auth/google/callback | Google OAuth callback |

**Frontend Pages:**
| Route | Page | Components |
|-------|------|------------|
| /login | LoginPage | LoginForm, GoogleButton |
| /register | RegisterPage | RegisterForm |
| /forgot-password | ForgotPasswordPage | ForgotPasswordForm |
| /profile | ProfilePage (protected) | ProfileForm |

**Notes:** Access token 30 min, refresh token 7 days, HS256. Rate limit auth endpoints. `ProtectedRoute` redirects to /login.

---

### Module 2: Forms
**Agents:** BACKEND-AGENT + FRONTEND-AGENT

**Backend Endpoints:**
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/v1/forms | List my forms |
| POST | /api/v1/forms | Create form with questions |
| GET | /api/v1/forms/{id} | Get one (owner only) |
| PUT | /api/v1/forms/{id} | Update form and questions |
| DELETE | /api/v1/forms/{id} | Delete form |
| GET | /api/v1/forms/{id}/qr | QR code image (PNG/SVG) encoding `{FRONTEND_URL}/f/{slug}` |
| GET | /api/v1/public/forms/{slug} | Public form definition (no auth, active forms only) |

**Frontend Pages:**
| Route | Page | Components |
|-------|------|------------|
| /forms | FormsListPage | FormCard, StatusBadge |
| /forms/new | FormCreatePage | QuestionBuilder |
| /forms/:id | FormDetailPage | QRCodePanel, ShareLinkCopy, DownloadQRButton |
| /forms/:id/edit | FormEditPage | QuestionBuilder |

**Rules:** all queries scoped to current user; slug is random, not sequential.

---

### Module 3: Reviews (Responses)
**Agents:** BACKEND-AGENT + FRONTEND-AGENT

**Backend Endpoints:**
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/v1/public/forms/{slug}/responses | Submit feedback (no auth, rate limited, active forms only); triggers sentiment background task |
| GET | /api/v1/forms/{id}/responses | List responses (filters: date, rating, sentiment) |
| GET | /api/v1/responses/{id} | Response detail with answers and sentiment |
| DELETE | /api/v1/responses/{id} | Delete response |

**Frontend Pages:**
| Route | Page | Components |
|-------|------|------------|
| /f/:slug | PublicFormPage (no login, mobile-first) | DynamicQuestionRenderer, RatingInput |
| /f/:slug/thanks | ThankYouPage | - |
| /forms/:id/responses | ResponsesInboxPage | ResponseTable, FilterBar, SentimentBadge |

**Rules:** validate answers against form questions (required, type, max length); sanitize free text (XSS); closed/draft forms return 403/404 on submit.

---

### Module 4: Sentiment Analysis
**Agents:** BACKEND-AGENT (+ FRONTEND-AGENT for badges)

**Backend Endpoints:**
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/v1/responses/{id}/analyze | (Re)run sentiment analysis |
| GET | /api/v1/forms/{id}/sentiment | Aggregated sentiment counts |

**Service:** `services/sentiment.py`
- Sends the response text and rating to OpenAI requesting structured JSON `{label, score, summary}`
- Validate output with a Pydantic schema; clamp/reject invalid values
- Timeout + retry; on failure leave no result (re-analyzable) and log the error
- Runs via FastAPI `BackgroundTasks`; submission never fails because of OpenAI
- Reads `OPENAI_API_KEY` and `OPENAI_MODEL` from env; the key is never logged or sent to the frontend

---

### Module 5: Analytics Dashboard
**Agents:** BACKEND-AGENT + FRONTEND-AGENT

**Backend Endpoints:**
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/v1/analytics/overview | Total responses, avg rating, sentiment split, last 10 responses with sentiment (filters: form_id, date_from, date_to) |
| GET | /api/v1/analytics/trends | Responses over time (group by day/week; same filters) |

**Frontend Pages:**
| Route | Page | Components |
|-------|------|------------|
| /dashboard | DashboardPage | StatCard x2, SentimentDonut, ResponsesLineChart, RecentFeedbackList, DashboardFilters |
| /settings | SettingsPage | SettingsForm |

**Dashboard widgets (exactly 6, keep it simple):** total responses, average rating, sentiment donut, responses-over-time line chart, recent feedback list with sentiment badges, form + date filters applied to all widgets. Aggregate in SQL; scope to current user's forms.

---

## PHASE EXECUTION PLAN

**Phase 1: Foundation (4 agents in parallel)**
- DATABASE-AGENT: all 7 models, Alembic migrations, `database.py`
- BACKEND-AGENT: `main.py`, `config.py`, project structure, `/health`, rate limiter
- FRONTEND-AGENT: Vite + TypeScript strict + Chakra setup, folder structure, API client, auth context, routing
- DEVOPS-AGENT: Dockerfiles, `docker-compose.yml` (api, web, postgres), CI workflow, `.env.example` (keep existing `backend/.env`; never overwrite or commit it)

**Validation Gate 1:** `pip install -r requirements.txt`, `alembic upgrade head`, `npm install`, `docker-compose config`

**Phase 2: Modules (backend + frontend in parallel per module)**
- Auth: JWT + Google OAuth endpoints + login/register/profile pages
- Forms: CRUD + QR endpoint + builder/detail pages
- Reviews: public submit + inbox + public form pages
- Sentiment: OpenAI service + background task + analyze endpoint + badges
- Dashboard: overview/trends endpoints + 6 widgets

**Validation Gate 2:** `ruff check backend/`, `mypy backend/app`, `npm run lint`, `npm run type-check`

**Phase 3: Quality (2 agents in parallel)**
- TEST-AGENT: pytest (OpenAI mocked) + RTL tests, 80%+ backend coverage
- REVIEW-AGENT: security audit (ownership checks, rate limits, XSS, key handling), performance review (dashboard SQL, indexes)

**Final Validation:** full test suite, `docker-compose build`, health check

---

## VALIDATION GATES

| Gate | Commands |
|------|----------|
| 1 | `alembic upgrade head`, `npm install`, `docker-compose config` |
| 2 | `ruff check backend/`, `npm run type-check` |
| 3 | `pytest --cov --cov-fail-under=80`, `npm test` |
| Final | `docker-compose up -d`, `curl localhost:8000/health` |

---

## ACCEPTANCE CRITERIA

- [ ] Register, login, Google sign-in, token refresh, protected routes
- [ ] Create/edit/delete forms with 4 question types; unique public URL and downloadable QR code
- [ ] Anyone can submit to an active form without login; draft/closed forms reject
- [ ] Owner sees only their own forms and responses
- [ ] Each response gets a sentiment label and score; OpenAI failure does not block submission and can be retried
- [ ] Dashboard shows the 6 widgets and filters apply to all
- [ ] OpenAPI docs complete; backend coverage 80%+; TypeScript strict passes; Docker builds and runs

---

## ENVIRONMENT VARIABLES

```env
DATABASE_URL=postgresql://user:password@localhost:5432/feedbackhub
SECRET_KEY=your-secret-key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-secret
OPENAI_API_KEY=your-openai-api-key
OPENAI_MODEL=gpt-4o-mini
FRONTEND_URL=http://localhost:5173
VITE_API_URL=http://localhost:8000
```

---

## NEXT STEP

Execute with parallel agents:
/execute-prp PRPs/feedbackhub-prp.md
