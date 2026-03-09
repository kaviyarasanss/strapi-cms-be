# Blog CMS Backend

**Node.js · Strapi v4 · PostgreSQL · JWT Auth · REST API**

---

## Quick Start (5 commands)

```bash
# 1 — Install dependencies
npm install

# 2 — Create PostgreSQL database (run once)
psql -U postgres -c "CREATE DATABASE cms_blog_db;"
psql -U postgres -c "CREATE USER cms_user WITH PASSWORD 'StrongPass123!';"
psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE cms_blog_db TO cms_user;"

# 3 — Copy .env and update DB credentials
cp .env.example .env       # then edit DATABASE_USERNAME / DATABASE_PASSWORD

# 4 — Start dev server (hot-reload)
npm run develop

# 5 — In a second terminal, seed demo data
npm run seed
```

Server runs at **http://localhost:1337**
Admin panel at **http://localhost:1337/admin**

---

## Project Structure

```
cms-be-sat/
├── config/
│   ├── database.js          PostgreSQL connection
│   ├── server.js            Host / port
│   ├── plugins.js           JWT config (7d expiry)
│   └── middlewares.js       CORS + security headers
├── src/
│   ├── index.js             Bootstrap: auto-seeds role permissions
│   ├── admin/
│   │   └── app.js           Admin panel customization
│   ├── api/
│   │   ├── article/
│   │   │   ├── content-types/article/schema.json
│   │   │   ├── controllers/article.js   CRUD + ownership + viewCount
│   │   │   ├── routes/article.js        + GET /articles/me
│   │   │   └── services/article.js
│   │   ├── category/
│   │   │   ├── content-types/category/schema.json
│   │   │   ├── controllers/category.js
│   │   │   ├── routes/category.js
│   │   │   └── services/category.js
│   │   └── comment/
│   │       ├── content-types/comment/schema.json
│   │       ├── controllers/comment.js   + ownership + article validation
│   │       ├── routes/comment.js        + GET /articles/:id/comments
│   │       └── services/comment.js
│   ├── extensions/
│   │   └── users-permissions/
│   │       └── content-types/user/schema.json   adds articles + comments relations
│   └── middlewares/
├── database/
│   └── seeds/seed.js        Creates 2 users, 3 categories, 3 articles, 4 comments
├── public/uploads/          Local file uploads (gitignored)
├── .env                     Local secrets (gitignored)
├── .env.example             Template — safe to commit
└── package.json
```

---

## Entity Relationships

```
User  ──[oneToMany]──▶  Article  ──[manyToOne]──▶  Category
 │                          │
 └──[oneToMany]──▶  Comment ◀──[oneToMany]──────────┘
```

---

## API Reference

### Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/local/register` | No | Register new user |
| POST | `/api/auth/local` | No | Login, returns JWT |
| GET | `/api/users/me` | JWT | Get own profile |

### Categories

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/categories` | No | List all |
| GET | `/api/categories/:id` | No | Get one + its articles |
| POST | `/api/categories` | JWT | Create |
| PUT | `/api/categories/:id` | JWT | Update |
| DELETE | `/api/categories/:id` | JWT | Delete |

### Articles

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/articles` | No | List published articles |
| GET | `/api/articles/:id` | No | Get one (increments viewCount) |
| GET | `/api/articles/me` | JWT | Get your own articles |
| POST | `/api/articles` | JWT | Create (auto-sets author) |
| PUT | `/api/articles/:id` | JWT + Owner | Update |
| DELETE | `/api/articles/:id` | JWT + Owner | Delete |

### Comments

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/articles/:id/comments` | No | Get approved comments |
| POST | `/api/comments` | JWT | Add comment |
| PUT | `/api/comments/:id` | JWT + Owner | Edit own comment |
| DELETE | `/api/comments/:id` | JWT + Owner | Delete own comment |

---

## Example curl Commands

```bash
# ── Register ──────────────────────────────────────────────────────────────
curl -X POST http://localhost:1337/api/auth/local/register \
  -H "Content-Type: application/json" \
  -d '{"username":"alice","email":"alice@test.com","password":"Alice123!"}'

# ── Login ──────────────────────────────────────────────────────────────────
TOKEN=$(curl -s -X POST http://localhost:1337/api/auth/local \
  -H "Content-Type: application/json" \
  -d '{"identifier":"alice@test.com","password":"Alice123!"}' | jq -r '.jwt')

# ── Create category ────────────────────────────────────────────────────────
curl -X POST http://localhost:1337/api/categories \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"data":{"name":"Technology","description":"Tech articles"}}'

# ── Create article ─────────────────────────────────────────────────────────
curl -X POST http://localhost:1337/api/articles \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"data":{"title":"My First Article","content":"Article body goes here.","category":1,"publishedAt":"2025-01-01T00:00:00Z"}}'

# ── List articles (public) ─────────────────────────────────────────────────
curl "http://localhost:1337/api/articles?pagination[page]=1&pagination[pageSize]=5&sort=createdAt:desc"

# ── Filter by category slug ────────────────────────────────────────────────
curl 'http://localhost:1337/api/articles?filters[category][slug][$eq]=technology'

# ── Search articles by title ───────────────────────────────────────────────
curl 'http://localhost:1337/api/articles?filters[title][$containsi]=node'

# ── Add comment ────────────────────────────────────────────────────────────
curl -X POST http://localhost:1337/api/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"data":{"content":"Great article!","article":1}}'

# ── Get comments for article ───────────────────────────────────────────────
curl http://localhost:1337/api/articles/1/comments

# ── My articles ────────────────────────────────────────────────────────────
curl http://localhost:1337/api/articles/me \
  -H "Authorization: Bearer $TOKEN"

# ── 403 test: try to delete another user's article ────────────────────────
BOB_TOKEN=$(curl -s -X POST http://localhost:1337/api/auth/local \
  -H "Content-Type: application/json" \
  -d '{"identifier":"bob@test.com","password":"Bob123!"}' | jq -r '.jwt')

curl -X DELETE http://localhost:1337/api/articles/1 \
  -H "Authorization: Bearer $BOB_TOKEN"
# → 403 You are not allowed to modify this resource
```

---

## Authorization Rules

| Action | Rule |
|--------|------|
| Create article | Must be authenticated (JWT) |
| Update article | Must be authenticated + must be the author |
| Delete article | Must be authenticated + must be the author |
| Create comment | Must be authenticated |
| Update comment | Must be authenticated + must be comment author |
| Delete comment | Must be authenticated + must be comment author |
| Read anything | Public (no JWT needed) |

---

## Query Parameters Cheat Sheet

```
Pagination:   ?pagination[page]=1&pagination[pageSize]=10
Sorting:      ?sort=createdAt:desc
Filtering:    ?filters[field][$eq]=value
              ?filters[title][$containsi]=search
              ?filters[category][slug][$eq]=tech
Population:   ?populate=author,category,comments
```

---

## Production Deployment Checklist

```bash
# 1. Set NODE_ENV=production in .env
# 2. Rotate all secrets (APP_KEYS, JWT_SECRET, ADMIN_JWT_SECRET …)
# 3. Set DATABASE_SSL=true
# 4. Build admin panel
npm run build
# 5. Start with PM2
npm install -g pm2
pm2 start npm --name cms-api -- run start
pm2 save && pm2 startup
```
