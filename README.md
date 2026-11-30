# ExamPro: Online Examination & Assessment System

A MERN application built as a testable system for a Software Quality Engineering assignment. Admins manage examinations and questions; students register, sit timed multiple-choice exams and see their results.

## Features
- JWT authentication, bcrypt-hashed passwords, student self-registration, seeded admin (no public admin signup)
- Admin: dashboard, examination CRUD, question CRUD, publish/close, results for all students
- Student: dashboard (available, upcoming, completed, previous results), timed attempt, automatic submission at expiry, own results with answer review
- Server-side timing, one attempt per student per exam, correct answers never sent before submission
- Pure, independently testable grading function `calculateExamResult` in `server/services/resultService.js`

## Stack
React 18 + Vite, React Router, Axios, Tailwind CSS, Context API · Node.js, Express, express-validator, JWT, bcryptjs · MongoDB + Mongoose

## Prerequisites
Node.js 18+ and a running MongoDB (local or Atlas).

## Setup
```bash
# 1. Backend
cd server
cp .env.example .env        # then edit JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm install
npm run seed                # creates the admin account only
npm run seed:demo           # optional: admin + 2 demo students + 3 sample exams
npm run dev                 # http://localhost:5000

# 2. Frontend (new terminal)
cd client
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev                 # http://localhost:5173
```

### Environment variables (`server/.env`)
| Variable | Purpose |
|---|---|
| `PORT`, `CLIENT_URL` | API port and allowed frontend origin(s), comma separated |
| `MONGO_URI` / `MONGO_URI_TEST` | Main DB / separate test DB (used when `NODE_ENV=test`) |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Token signing |
| `SUBMIT_GRACE_SECONDS` | Tolerance for network delay on submission (default 15) |
| `ADMIN_NAME/EMAIL/PASSWORD` | Used only by the seed script |

### Test database
```bash
cd server
npm run seed:test           # seeds MONGO_URI_TEST with admin + demo data
npm run start:test          # runs the API against the test DB
npm test                    # unit tests (no DB needed)
```
Demo logins after `seed:demo`: `student1@exampro.test` / `Student@123`, and your `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

## Business rules (as implemented)
- Exam: title required; duration a positive integer; total marks > 0; passing marks ≤ total; end > start.
- New exams are created as **Draft**. **Publishing** needs at least one question and question marks summing exactly to total marks.
- Questions can be added, edited or deleted only while the exam is **Draft**.
- An exam with attempts cannot be deleted (409), moved back to Draft, or have duration/total/passing marks changed.
- Start: exam must be Published, inside its start-end window, and not already attempted. Calling start again for an unfinished attempt **resumes** it with the original deadline.
- Deadline = start time + duration (set by the server). A submission after the deadline plus grace is graded only on answers saved earlier (answers are auto-saved while the student works) and marked `auto_submitted`.
- Pass when obtained marks ≥ passing marks. Unanswered = 0 marks.
- `calculateExamResult(examQuestions, studentAnswers, passingMarks)` takes passing marks as a third argument because the Pass/Fail decision needs it.

## API
All responses: `{ "success": true, "data": … }` or `{ "success": false, "message": "…", "errors": [{field, message}] }`. Protected routes need `Authorization: Bearer <token>`.

| Method & path | Access | Notes |
|---|---|---|
| POST `/api/auth/register` | public | 201; 400 validation; 409 duplicate email |
| POST `/api/auth/login` | public | returns `{token, user}`; 401 on bad credentials |
| GET `/api/auth/me` | any | current user |
| GET `/api/dashboard/admin` · `/student` | admin · student | dashboard data |
| POST `/api/exams` | admin | 201 |
| GET `/api/exams` | any | admin: all; student: Published only |
| GET `/api/exams/:id` | any | student gets 404 for non-published |
| PUT `/api/exams/:id` | admin | status changes (publish rules) happen here |
| DELETE `/api/exams/:id` | admin | 409 if attempts exist |
| POST `/api/exams/:examId/questions` | admin | 201; 409 if exam not Draft |
| GET `/api/exams/:examId/questions` | admin | includes correct answers; students receive questions only via `/start` |
| PUT / DELETE `/api/questions/:id` | admin | Draft exams only |
| POST `/api/exams/:examId/start` | student | returns attempt, deadline, server time, questions without answers |
| PUT `/api/attempts/:attemptId/answers` | student | auto-save progress |
| POST `/api/attempts/:attemptId/submit` | student | 409 if already submitted |
| GET `/api/results` | any | student: own; admin: all (`?examId=`) |
| GET `/api/results/:id` | any | 403 for another student's result; includes answer review |

Status codes used: 200, 201, 400, 401, 403, 404, 409, 500.

## Project layout
```
client/   React app (components, pages, context, services, hooks)
server/   config, controllers, middleware, models, routes, services, utils, seed, tests
testing/  selenium, postman, jmeter, reports (for the testing phase)
```
