# Student Records API

A REST API to add, view, update and delete student records, built with **Node.js, Express and MongoDB** (Mongoose).

## Features

- Full CRUD for student records
- Schema validation, with unique roll number and email
- Search, filtering, sorting and pagination
- Consistent JSON error responses with matching HTTP status codes
- Protection against unwanted field updates and regex injection in search
- Integration tests (Node test runner + Supertest) and a GitHub Actions workflow

## Getting started

You need Node.js 20.19 or later, and MongoDB (installed locally or a free MongoDB Atlas cluster).

```bash
npm install
cp .env.example .env    # then set MONGODB_URI
npm run dev
```

The server runs at `http://localhost:5000`.

## Endpoints

| Method | URL | Description |
|--------|-----|-------------|
| POST | `/api/students` | Add a student |
| GET | `/api/students` | List students |
| GET | `/api/students/:id` | View one student |
| PUT | `/api/students/:id` | Update the fields you send |
| DELETE | `/api/students/:id` | Delete a student |

### Query parameters for listing

| Parameter | Example | Notes |
|-----------|---------|-------|
| `search` | `asha` | Matches name, roll number or email |
| `course` | `Electronics` | Exact match |
| `year` | `2` | 1 to 5 |
| `sort` | `-marks` | `name`, `rollNumber`, `year`, `marks`, `createdAt`; `-` means descending |
| `page`, `limit` | `2`, `20` | Default 1 and 10; limit is capped at 100 |

## Student fields

| Field | Type | Rules |
|-------|------|-------|
| `rollNumber` | String | Required, unique, stored in uppercase |
| `name` | String | Required, at least 2 characters |
| `email` | String | Required, unique, valid format |
| `course` | String | Required |
| `year` | Number | Required, whole number 1 to 5 |
| `marks` | Number | Optional, 0 to 100 |

## Example

```bash
curl -X POST http://localhost:5000/api/students \
  -H "Content-Type: application/json" \
  -d '{"rollNumber":"CS101","name":"Asha Verma","email":"asha@example.com","course":"Computer Science","year":2,"marks":88}'
```

Response (`201 Created`, shortened):

```json
{ "success": true, "data": { "_id": "...", "rollNumber": "CS101", "name": "Asha Verma" } }
```

| Status | Meaning |
|--------|---------|
| 400 | Invalid input or id |
| 404 | Student or route not found |
| 409 | Duplicate roll number or email |
| 500 | Server error |

## Tests

```bash
npm test
```

By default the tests start a temporary in-memory MongoDB (downloaded on first run). To use your own server, set `TEST_MONGODB_URI`. The tests use a database named `student_records_test` and clear it.

## Project structure

```
src/
  config/        database connection
  models/        Mongoose schema
  controllers/   request logic
  routes/        URL mapping
  middleware/    error handling
  app.js         Express app
  server.js      entry point
tests/           integration tests
```

## Possible improvements

Authentication with JWT, role-based access, API documentation with Swagger, and rate limiting. The API currently has no authentication, so don't deploy it with real student data.
