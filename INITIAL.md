# INITIAL.md - FeedbackHub Product Definition

> Create feedback forms, share them via QR codes, collect customer reviews, and get AI sentiment analytics.

---

## PRODUCT

### Name
FeedbackHub

### Description
FeedbackHub lets businesses create custom feedback forms, share them through QR codes or links, collect customer reviews without requiring customers to log in, and analyze every response with AI sentiment analysis. An analytics dashboard shows ratings, sentiment trends and response volume.

### Target User
Small businesses (restaurants, retail shops, salons, service providers) that want to collect and understand customer feedback. *(Assumed; edit if different.)*

### Type
- [x] SaaS (Software as a Service)

---

## TECH STACK

### Backend
- [x] FastAPI + Python 3.11+

### Frontend
- [x] React + Vite + TypeScript

### Database
- [x] PostgreSQL + SQLAlchemy + Alembic

### Authentication
- [x] Email/Password (JWT) + Google OAuth

### UI Framework
- [x] Chakra UI

### Payments
- [x] None (free product for now)

### AI Provider
- [x] OpenAI API (sentiment analysis; key in `OPENAI_API_KEY`, model in `OPENAI_MODEL`)

---

## MODULES

### Module 1: Authentication (Required)

**Description:** User authentication and authorization

**Models:**
- User: id, email, hashed_password, full_name, is_active, is_verified, oauth_provider, created_at
- RefreshToken: id, user_id, token, expires_at, revoked

**API Endpoints:**
- POST /auth/register - Create new account
- POST /auth/login - Login with email/password
- POST /auth/refresh - Refresh access token
- POST /auth/logout - Revoke refresh token
- GET /auth/me - Get current user profile
- PUT /auth/me - Update profile
- GET /auth/google - Start Google OAuth flow
- GET /auth/google/callback - Google OAuth callback

**Frontend Pages:**
- /login - Login page
- /register - Registration page
- /forgot-password - Forgot password page
- /profile - User profile page (protected)

---

### Module 2: Forms

**Description:** Business owners build feedback forms and share them via QR code or public link.

**Models:**
```
Form:
  - id, user_id (FK)
  - title, description
  - slug (unique, used in public URL)
  - status: draft | active | closed
  - created_at, updated_at

Question:
  - id, form_id (FK)
  - text, type: rating | text | multiple_choice | yes_no
  - options (JSON, for multiple_choice), required (bool), position
```

**API Endpoints:**
```
GET    /api/v1/forms              - List my forms
POST   /api/v1/forms              - Create form (with questions)
GET    /api/v1/forms/{id}         - Get one
PUT    /api/v1/forms/{id}         - Update
DELETE /api/v1/forms/{id}         - Delete
GET    /api/v1/forms/{id}/qr      - QR code image (PNG/SVG) for the public URL
GET    /api/v1/public/forms/{slug} - Public form definition (no auth)
```

**Frontend Pages:**
```
/forms            - List
/forms/new        - Create (question builder)
/forms/{id}       - Detail with QR code, share link, download QR
/forms/{id}/edit  - Edit
```

---

### Module 3: Reviews (Responses)

**Description:** Customers submit feedback through the public form; owners browse and filter responses.

**Models:**
```
Response:
  - id, form_id (FK)
  - overall_rating (1-5, nullable)
  - respondent_name, respondent_email (optional)
  - submitted_at

Answer:
  - id, response_id (FK), question_id (FK)
  - value (text/JSON)
```

**API Endpoints:**
```
POST   /api/v1/public/forms/{slug}/responses - Submit feedback (no auth, rate limited)
GET    /api/v1/forms/{id}/responses          - List responses (filter by date, rating, sentiment)
GET    /api/v1/responses/{id}                - Response detail
DELETE /api/v1/responses/{id}                - Delete response
```

**Frontend Pages:**
```
/f/{slug}              - Public feedback form (no login, mobile-first)
/f/{slug}/thanks       - Thank-you page
/forms/{id}/responses  - Response inbox with filters
```

---

### Module 4: Sentiment Analysis

**Description:** OpenAI classifies each response's sentiment (positive, neutral or negative) with a short summary.

**Models:**
```
SentimentResult:
  - id, response_id (FK, unique)
  - label: positive | neutral | negative
  - score (-1.0 to 1.0)
  - summary (short text)
  - model, analyzed_at
```

**API Endpoints:**
```
POST /api/v1/responses/{id}/analyze   - (Re)run sentiment analysis
GET  /api/v1/forms/{id}/sentiment     - Aggregated sentiment counts
```

**Notes:**
- Analysis runs as a background task after a response is submitted; submission never fails if OpenAI is down.
- Wrap the OpenAI call in a service (`services/sentiment.py`) with timeout, retry and structured JSON output.

---

### Module 5: Analytics Dashboard

**Description:** Overview of feedback performance.

**API Endpoints:**
```
GET /api/v1/analytics/overview            - Totals, avg rating, sentiment split (filters: form_id, date_from, date_to)
GET /api/v1/analytics/trends              - Responses over time (day/week)
```

**Dashboard Widgets (keep it simple and readable):**
1. Total responses (stat card)
2. Average rating (stat card)
3. Sentiment breakdown: % positive / neutral / negative (one donut chart)
4. Responses over time (one line chart)
5. Recent feedback list with sentiment badge per item
6. Filters: by form and date range (apply to every widget)

Post-MVP: top themes, sentiment trend, per-question ratings, "needs attention" list, CSV export.

**Frontend Pages:**
- /dashboard - The 6 widgets above
- /settings - User settings and preferences

---

## MVP SCOPE

### Must Have (MVP)
- [x] User registration and login (email/password + Google)
- [x] Create a form and get a QR code and share link
- [x] Customers submit feedback without logging in
- [x] AI sentiment label on each response
- [x] Simple dashboard: total responses, average rating, sentiment breakdown, responses over time, recent feedback, form/date filters

### Nice to Have (Post-MVP)
- [ ] Top themes, sentiment trend, per-question ratings, "needs attention" list
- [ ] CSV export of responses
- [ ] Form branding (logo, colors)
- [ ] Email notifications for new/negative feedback
- [ ] Admin panel
- [ ] Payments and plans

---

## ACCEPTANCE CRITERIA

### Authentication
- [ ] User can register with email/password
- [ ] User can login with email/password
- [ ] User can sign in with Google OAuth
- [ ] JWT tokens work correctly with refresh
- [ ] Protected routes redirect to login

### Forms
- [ ] User can create, edit, delete forms with multiple question types
- [ ] Each form gets a unique public URL and downloadable QR code
- [ ] Scanning the QR code opens the public form on mobile

### Reviews
- [ ] Anyone can submit a response to an active form without logging in
- [ ] Closed or draft forms reject submissions
- [ ] Owner can list and filter responses for their own forms only

### Sentiment
- [ ] Each new response receives a sentiment label and score
- [ ] OpenAI failures do not block submission and can be retried

### Dashboard
- [ ] Dashboard shows totals, average rating and sentiment breakdown
- [ ] Dashboard shows the 6 widgets listed in Module 5, and form/date filters apply to all of them

### Quality
- [ ] All API endpoints documented in OpenAPI
- [ ] Backend test coverage 80%+ (OpenAI calls mocked)
- [ ] Frontend TypeScript strict mode passes
- [ ] Docker builds and runs successfully

---

## SPECIAL REQUIREMENTS

### Security
- [x] Rate limiting on auth endpoints and public submission endpoint
- [x] Input validation on all endpoints
- [x] SQL injection prevention
- [x] XSS prevention (sanitize free-text feedback)
- [x] CSRF protection (OAuth state parameter)
- [x] Users can only access their own forms and responses
- [x] OPENAI_API_KEY is server-side only, never exposed to the frontend

### Integrations
- [ ] Email service for notifications
- [ ] Payments
- [ ] File upload service
- [x] OpenAI API (sentiment analysis)
- [x] QR code generation (`qrcode` Python library)

---

## AGENTS

> These 6 agents will build your product in parallel:

| Agent | Role | Works On |
|-------|------|----------|
| DATABASE-AGENT | Creates all models and migrations | All database models |
| BACKEND-AGENT | Builds API endpoints and services | All modules' backends |
| FRONTEND-AGENT | Creates UI pages and components | All modules' frontends |
| DEVOPS-AGENT | Sets up Docker, CI/CD, environments | Infrastructure |
| TEST-AGENT | Writes unit and integration tests | All code |
| REVIEW-AGENT | Security and code quality audit | All code |

---

# READY?

```bash
/generate-prp INITIAL.md
```

Then:

```bash
/execute-prp PRPs/feedbackhub-prp.md
```
