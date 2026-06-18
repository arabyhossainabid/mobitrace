# MobiTrace — National Mobile Identity & Security Network

> **"A complete digital identity system for every mobile device in the world."**

[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-20.x-339933?style=flat-square&logo=nodedotjs)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791?style=flat-square&logo=postgresql)](https://www.postgresql.org/)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?style=flat-square&logo=prisma)](https://www.prisma.io/)
[![Express](https://img.shields.io/badge/Express-4.x-000000?style=flat-square&logo=express)](https://expressjs.com/)

---

## 🌍 Vision

MobiTrace is not just an IMEI checker. It is a full **mobile device lifecycle ecosystem** — connecting consumers, verified mobile shops, telecom operators, and law enforcement into a unified trust layer.

```
Purchase → Register → Monitor → Sell/Transfer → Recover
```

---

## 🏗️ Project Structure

```
mobitrace/
├── backend/                   # Node.js + TypeScript REST API
│   ├── prisma/                # Database schema (PostgreSQL)
│   ├── src/
│   │   ├── controllers/       # Business logic
│   │   ├── middleware/        # JWT auth & role guards
│   │   ├── routes/            # API route definitions
│   │   ├── services/          # Notification & Fraud detection
│   │   └── utils/             # Prisma client helper
│   ├── api-tests.http         # REST Client manual tests
│   └── test-api.js            # Automated E2E test runner
└── frontend/                  # Next.js (coming soon)
```

---

## 🚀 Getting Started (Backend)

### Prerequisites
- Node.js 20+
- pnpm (`npm install -g pnpm`)
- PostgreSQL 15+ running on port `5432`

### Installation

```bash
# Clone the repository
git clone https://github.com/arabyhossainabid/mobitrace.git
cd mobitrace/backend

# Install dependencies
pnpm install

# Copy environment file and fill in your values
cp .env.example .env

# Push database schema
npx prisma db push

# Start development server
pnpm dev
```

Server starts at: **http://localhost:5000**

---

## 🔌 API Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Register user or shop owner |
| POST | `/api/v1/auth/login` | Login and receive JWT |
| GET | `/api/v1/devices/search/:imei` | **Public** IMEI status check |
| POST | `/api/v1/devices/register` | Register a new device |
| POST | `/api/v1/transfers/initiate` | Start ownership handshake |
| POST | `/api/v1/transfers/complete` | Complete device transfer |
| POST | `/api/v1/reports/stolen` | Report device stolen/lost |
| GET | `/api/v1/reports/admin/fraud` | AI fraud detection scan |

Full API reference: see `backend/api-tests.http`

---

## 🧪 Testing

```bash
# Automated 20-test E2E runner
node test-api.js

# Or use VS Code REST Client with api-tests.http
```

---

## 🛡️ Key Features

- **IMEI Registry** — national device database with dual-IMEI support
- **Cryptographic Ownership Transfer** — secure QR handshake token
- **Search Location Intelligence** — geo-logs + real-time owner alerts
- **Verified Shop Network** — admin-approved trusted seller badges
- **Police Case Export** — auto-generated official GD report drafts
- **AI Fraud Detection** — brute-force lookup and duplicate IMEI scanning
- **Role-Based Access** — `user`, `shop_owner`, `police`, `admin` tiers

---

## 📄 License

MIT © 2026 MobiTrace
