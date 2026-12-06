# Group 2 — Microblogging / Social Feed Platform

**TED University • SENG315 & SENG451 — Software Architecture (Fall 2026) • Homework II**

A three-layer, event-driven **Microblogging / Social Feed Platform** built with **Node.js (Express 5)**, **Apache Kafka (KafkaJS)**, and **Sequelize ORM (PostgreSQL)**. Instead of blocking HTTP requests to update every follower's timeline synchronously, new posts and follow events are published to Apache Kafka and fanned out asynchronously into followers' feeds (**Fan-Out-on-Write**).

---

## Live Deployment

| Service | Platform | Public URL |
| :--- | :--- | :--- |
| **Web UI (Frontend)** | Netlify | https://group2-social-feed-platform.netlify.app/ |
| **Backend API & Kafka Worker** | Render | https://group2-social-feed-api.onrender.com |
| **Health Check Endpoint** | Render | https://group2-social-feed-api.onrender.com/api/health |
| **Relational Database** | Neon.tech | Managed PostgreSQL (AWS Frankfurt, SSL) |
| **Apache Kafka Broker** | Managed Cloud | SSL / SASL enabled |

> **Note (Render Free Tier):** The backend may enter sleep mode after inactivity and take ~20–30 seconds to wake up on the first request. Opening `/api/health` wakes both the API and Kafka worker cleanly.

---

## Team & Layer Ownership

| Member | Layer | Core Technologies | Primary Directories |
| :--- | :--- | :--- | :--- |
| **Alperen Yıldız** | Layer I — API Layer | Node.js, Express 5, Joi, REST, Web UI Core, Postman | `backend/src/api/`, `backend/src/middleware/`, `frontend/`, `postman/` |
| **Ahmet Mert Koç** | Layer II — Messaging Layer | Apache Kafka, KafkaJS, Docker KRaft, DLQ, UI Feed | `backend/src/messaging/`, `docker-compose.yml`, `frontend/src/feedView.js` |
| **Aybars Alper** | Layer III — Data Layer | Sequelize ORM, PostgreSQL (Neon), DAL, Seed, Jest/Supertest | `backend/src/data/`, `backend/tests/`, `backend/.env.example` |

---

## Three-Layer Architecture Overview

1. **Client Tier (`frontend/` & `postman/`):** Single-page light-theme Web UI and 16-request Postman collection communicating with the API over HTTP/JSON.
2. **Layer I — REST API (`backend/src/api/`, `middleware/`):** Express 5 REST interface with Joi input validation, centralized error handling (`400`, `404`, `409`, `500`), and a decoupled `layerGateway.js` adapter.
3. **Layer II — Messaging (`backend/src/messaging/`):** KafkaJS Producer publishes `post-created` and `user-followed` JSON envelopes; `feed-fanout-group` Consumer asynchronously populates followers' `FeedItems`, retries transient failures up to 3 times, and routes unrecoverable or malformed messages to `feed-events-dlq`.
4. **Layer III — Data Layer (`backend/src/data/`):** 3NF PostgreSQL schema (`Users`, `Posts`, `Follows`, `FeedItems`) managed through Sequelize ORM models, `ON DELETE CASCADE` foreign keys, repository/DAL abstractions, and composite `UNIQUE(userId, postId)` idempotency.

---

## Project Structure

```text
group2-social-feed-platform/
├── backend/
│   ├── src/
│   │   ├── api/
│   │   │   ├── routes/           # userRoutes, postRoutes, followRoutes, feedRoutes
│   │   │   ├── controllers/      # userCtrl, postCtrl, followCtrl, feedCtrl
│   │   │   ├── validators/       # Joi schemas (schemas.js)
│   │   │   └── services/         # layerGateway.js (Dependency Inversion adapter)
│   │   ├── middleware/           # validateRequest, notFoundHandler, errorHandler
│   │   ├── messaging/            # kafkaClient, topics, producer, feedConsumer, eventLog
│   │   ├── data/
│   │   │   ├── models/           # User, Post, Follow, FeedItem, index.js
│   │   │   ├── repositories/     # userRepo, postRepo, followRepo, feedRepo
│   │   │   ├── sequelize.js      # PostgreSQL connection pool (Local + Cloud SSL)
│   │   │   └── seed.js           # Idempotent demo data seeder
│   │   ├── app.js                # Express app configuration
│   │   └── server.js             # DB + Kafka + HTTP bootstrap & graceful shutdown
│   ├── tests/                    # Jest + Supertest suites (data, api, messaging)
│   ├── .env.example              # Environment variable template (no secrets)
│   └── package.json
├── frontend/                     # Hosted Web UI (Netlify)
│   ├── index.html, styles.css, config.js
│   └── src/                      # apiClient, userPanel, postFollow, feedView, main
├── postman/                      # Group2_SocialFeed.postman_collection.json
├── docker-compose.yml            # Local PostgreSQL + Apache Kafka (KRaft) + Kafka UI
└── README.md
```

---

## REST API Endpoints

| Method | Endpoint | Description | HTTP Status Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Returns API, PostgreSQL, and Kafka connection status | `200` |
| `POST` | `/api/users` | Creates a new user (`username`, `displayName`, `bio`) | `201`, `400`, `409` |
| `GET` | `/api/users` | Lists all users | `200` |
| `GET` | `/api/users/:id` | Returns user profile with follower & following counts | `200`, `404` |
| `POST` | `/api/posts` | Persists post (`1–280` chars) & publishes `post-created` | `201`, `400`, `404` |
| `GET` | `/api/posts` | Lists global posts (`?authorId=&limit=`) | `200` |
| `POST` | `/api/follows` | Creates follow link & publishes `user-followed` | `201`, `400`, `404`, `409` |
| `DELETE` | `/api/follows` | Removes follow link & cleans author's items from feed | `200`, `400`, `404` |
| `GET` | `/api/feed/:userId` | Retrieves personalized feed (`?limit=20&offset=0`) | `200`, `400`, `404` |
| `GET` | `/api/events/recent` | Returns recent processed Kafka event summaries | `200` |

---

## Kafka Topics

| Topic | Partition Key | Purpose |
| :--- | :--- | :--- |
| `post-created` | `authorId` | Triggers async fan-out of a new post to author + all followers' `FeedItems` |
| `user-followed` | `followerId` | Triggers async backfill of the followed user's 10 most recent posts |
| `feed-events-dlq` | `eventId` | Dead Letter Queue storing malformed JSON or messages failing after 3 retries |

---

## Local Development Setup

### Prerequisites
- **Node.js** v20+ and **npm**
- **Docker Desktop** (for local PostgreSQL + Apache Kafka KRaft + Kafka UI)

### 1. Start Local Infrastructure (PostgreSQL + Kafka + Kafka UI)
```bash
docker compose up -d
```
- **Kafka UI:** `http://localhost:8080`
- **PostgreSQL:** `localhost:5432` (`db: social_feed`, `user: admin`, `pass: secret`)

### 2. Configure Backend Environment
```bash
cd backend
cp .env.example .env
```
Edit `backend/.env` with your local Docker or cloud (Neon / Managed Kafka) connection strings.

### 3. Install Dependencies, Seed Demo Data, and Start Server
```bash
npm install
npm run seed
npm run dev
```
- **API Base URL:** `http://localhost:3000`
- **Health Check:** `http://localhost:3000/api/health`

### 4. Open Frontend Locally
Serve `frontend/` with any static server (e.g., VS Code Live Server or `npx serve frontend`). `frontend/config.js` automatically targets `http://localhost:3000` when opened on `localhost`.

---

## Testing & Verification

### Automated Test Suite (Jest + Supertest)
```bash
cd backend
npm test
```
Covers Layer III Sequelize models & idempotency (`tests/data.test.js`), Layer I REST endpoints & validation (`tests/api.test.js`), and end-to-end Fan-Out + Dead Letter Queue consumer handling (`tests/messaging.test.js`).

### Postman Collection
Import `postman/Group2_SocialFeed.postman_collection.json` into Postman to execute positive workflows and error-handling assertions (`400`, `404`, `409`).
