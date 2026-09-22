# NoteRaji — Intelligent Note Management & Knowledge Retrieval

Multi-user web app for creating, organizing, and **intelligently retrieving**
personal notes using **TF-IDF + Cosine Similarity**. BCA 6th Semester Course
Project II (Tribhuvan University). Not a CRUD clone: the system analyzes note
content to surface related notes, duplicate warnings, keyword tags, and
ranked smart search.

## Stack

| Layer | Tech |
|---|---|
| Frontend | React 19, Tailwind CSS 4, React Router 7, Axios, Recharts |
| Backend | Laravel 11 (PHP 8.4), Sanctum auth, REST API |
| Database | PostgreSQL 18 (`notesphere`) |
| NLP service | Python 3.13, FastAPI, scikit-learn (TF-IDF + cosine, no black-box models) |
| DevOps | Docker Compose, Git |

## Quick start (development)

```bash
docker compose up -d --build
docker compose exec backend php artisan migrate --force
docker compose exec backend php artisan db:seed --force   # demo data
```

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000 |
| NLP health | http://localhost:8001/health |
| Postgres | localhost:5432 (`notesphere`/`notesphere`) |

Demo accounts (seeded): `admin@noteraji.test` (admin) · `alice@noteraji.test` ·
`bob@noteraji.test` — password `password123` for all three.

Promote an admin: `docker compose exec backend php artisan tinker --execute="App\Models\User::where('email','you@x.com')->update(['is_admin'=>true]);"`

## Production

```bash
cp .env.prod.example .env.prod   # fill APP_URL, APP_KEY, DB_PASSWORD
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

Full guide: [`docs/DEPLOY.md`](docs/DEPLOY.md)

## API (all `/api`, Sanctum except register/login)

```
POST auth/register|login|logout
GET|POST|PUT|DELETE  notes (+favorite/unfavorite/archive/restore)
GET|POST|PUT|DELETE  folders, tags
GET  search?mode=keyword|intelligent · search/history
GET  notes/{id}/related · notes/{id}/keywords
POST notes/check-duplicate
GET  analytics · profile · admin/stats · admin/users
```

NLP internals (`nlp-service:8001`): `POST /search /similarity
/duplicate-check /keywords /analyze` · `GET /health`

## Docs

- [`docs/ALGORITHMS.md`](docs/ALGORITHMS.md) — TF-IDF pipeline, formulas, worked example
- [`docs/CHAPTER-algorithm.md`](docs/CHAPTER-algorithm.md) — report chapter: algorithm description
- [`docs/CHAPTER-architecture.md`](docs/CHAPTER-architecture.md) — report chapter: system architecture
- [`docs/DEMO.md`](docs/DEMO.md) — 5-minute demo script + viva cheat-sheet
- [`docs/DEPLOY.md`](docs/DEPLOY.md) — deployment guide

## Project layout

```
frontend/      React SPA (src/pages, components, context, lib)
backend/       Laravel API (Http/Controllers+Requests, Models, Services)
nlp-service/   FastAPI (app/algorithms, services, schemas, api/routes.py)
docs/          Report chapters + demo + deploy guides
docker-compose.yml          dev stack
docker-compose.prod.yml     production overlay (nginx, no exposed DB)
```
