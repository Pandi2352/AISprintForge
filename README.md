<div align="center">

<img src="https://img.shields.io/badge/AI-SprintForge-blueviolet?style=for-the-badge&logo=sparkles&logoColor=white" alt="AISprintForge" height="40"/>

# AISprintForge

**AI-Powered Sprint Intelligence Platform**

Turn your GitHub issues, pull requests, and milestones into actionable sprint reports — powered by Google Gemini AI.

[![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?style=flat-square&logo=nestjs&logoColor=white)](https://nestjs.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Gemini](https://img.shields.io/badge/Gemini_2.5_Flash-8E75B2?style=flat-square&logo=google&logoColor=white)](https://ai.google.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.x-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-7.x-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)

---

[Features](#-features) &bull; [Quick Start](#-quick-start) &bull; [Architecture](#-architecture) &bull; [Screenshots](#-screenshots) &bull; [API Reference](#-api-reference) &bull; [Configuration](#%EF%B8%8F-configuration) &bull; [Contributing](#-contributing)

</div>

---

## ✨ Features

<table>
<tr>
<td width="50%">

### 🔗 Multi-Provider Integration
Connect to **GitHub**, **Jira**, and **GitLab** through a guided 4-step wizard. Securely store encrypted credentials and sync project data on demand or on schedule.

### 🤖 AI Document Generation
Generate **Sprint Summaries**, **Release Notes**, **Technical Notes**, and **Merge Activity Reports** using Google Gemini 2.5 Flash via LangChain — with deterministic fallback when no API key is configured.

### 💬 AI Chat Reports
Ask natural-language questions like *"show me last week's issues"* and get AI-generated markdown reports. Download as **PDF** or send directly to **Telegram**.

</td>
<td width="50%">

### 📊 Sprint Intelligence
Automatic sprint detection from synced data with health scoring, velocity tracking, and carry-over analysis. Visual progress bars and status indicators at a glance.

### ⚠️ Risk Engine
Proactive risk alerts for high carry-over, long-running issues, late merges, blocked items, and inactive issues — scored by severity.

### 📤 Publish Anywhere
One-click publishing to **Telegram** bots, GitHub discussions, issue comments, repo wiki, and more. Encrypted bot tokens keep your integrations secure.

</td>
</tr>
</table>

---

## 🚀 Quick Start

### Prerequisites

| Tool | Version |
|------|---------|
| **Node.js** | >= 18 |
| **MongoDB** | >= 6.0 |
| **npm** | >= 9 |

### 1. Clone & Install

```bash
git clone https://github.com/your-username/AISprintForge.git
cd AISprintForge

# Install backend dependencies
cd server && npm install

# Install frontend dependencies
cd ../Client && npm install
```

### 2. Configure Environment

```bash
# Backend
cp server/.env.example server/.env
# Edit server/.env with your values

# Frontend
cp Client/.env.example Client/.env
# Edit Client/.env if needed
```

### 3. Start Development Servers

```bash
# Terminal 1 — Backend (port 8000)
cd server
npm start

# Terminal 2 — Frontend (port 5173)
cd Client
npm run dev
```

Open **http://localhost:5173** and you're ready to go!

---

## 🏗 Architecture

```
AISprintForge/
├── server/                    # NestJS Backend API
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/          # JWT auth with access/refresh tokens
│   │   │   ├── integration/   # Multi-provider credential management
│   │   │   ├── github/        # GitHub API interactions
│   │   │   ├── project/       # Project data + AI chat reports
│   │   │   ├── sync/          # Data synchronization engine
│   │   │   ├── sprint/        # Sprint detection & intelligence
│   │   │   ├── ai/            # LLM document generation (Gemini)
│   │   │   ├── document/      # AI document CRUD
│   │   │   ├── publish/       # Multi-target publishing
│   │   │   ├── risk/          # Risk scoring & alerts
│   │   │   ├── analytics/     # Sprint trends & team metrics
│   │   │   └── user-settings/ # Telegram config & preferences
│   │   └── schemas/           # Mongoose schemas
│   └── .env.example
│
├── Client/                    # React + Vite Frontend
│   ├── src/
│   │   ├── pages/             # Route pages
│   │   ├── components/        # Reusable UI components
│   │   │   ├── common/        # Toast, Modal, Tooltip, etc.
│   │   │   ├── sprint/        # Sprint-specific components
│   │   │   ├── integrations/  # Integration wizard steps
│   │   │   └── chat/          # AI Chat report panel
│   │   ├── services/          # API service layer
│   │   ├── api/               # Axios client & endpoint registry
│   │   ├── hooks/             # Custom React hooks
│   │   ├── types/             # TypeScript interfaces
│   │   └── utils/             # Helpers (cn, storage, markdown)
│   └── .env.example
│
└── docs/                      # Project documentation
```

### Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend Framework** | NestJS 11 + TypeScript |
| **Database** | MongoDB + Mongoose 9 |
| **AI Engine** | LangChain + Google Gemini 2.5 Flash |
| **Frontend Framework** | React 19 + TypeScript |
| **Build Tool** | Vite 7 |
| **Styling** | Tailwind CSS 4 |
| **Charts** | Recharts |
| **Icons** | Lucide React |
| **HTTP Client** | Axios |
| **API Docs** | Swagger (at `/api/docs`) |

---

## 📸 Screenshots

> Screenshots coming soon! The app includes:
> - Integration wizard with provider selection
> - Project dashboard with Issues, PRs, Milestones tabs
> - AI document generation with model metrics
> - AI chat interface with suggestion chips
> - Sprint analytics with trend charts

---

## 📡 API Reference

The backend exposes a RESTful API. Full Swagger docs are available at `/api/docs` when the server is running.

### Key Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/auth/login` | No | Login with email/password |
| `POST` | `/auth/register` | No | Create new account |
| `GET` | `/project/by-repo/issues` | No | List issues by repo |
| `GET` | `/project/by-repo/pull-requests` | No | List PRs by repo |
| `GET` | `/project/by-repo/milestones` | No | List milestones by repo |
| `GET` | `/project/by-repo/summary` | No | Dashboard summary counts |
| `POST` | `/project/chat-report` | Yes | Generate AI chat report |
| `POST` | `/project/chat-report/telegram` | Yes | Send report to Telegram |
| `POST` | `/ai/sprint-summary` | Yes | Generate sprint summary |
| `POST` | `/ai/release-notes` | Yes | Generate release notes |
| `POST` | `/ai/tech-notes` | Yes | Generate tech notes |
| `POST` | `/ai/merge-activity` | Yes | Generate merge activity report |
| `POST` | `/publish/:sprintId` | Yes | Publish documents to target |

---

## ⚙️ Configuration

### Backend (`server/.env`)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | No | `8000` | Server port |
| `MONGODB_URI` | Yes | `mongodb://localhost:27017/sprintforge` | MongoDB connection string |
| `AUTH_TOKEN_SECRET` | Yes | — | Secret for JWT token signing |
| `TOKEN_ENCRYPTION_KEY` | Yes | — | 32+ char key for encrypting provider tokens |
| `GITHUB_TOKEN` | No | — | Personal access token for GitHub API |
| `GEMINI_API_KEY` | No | — | Google Gemini API key for AI generation |

### Frontend (`Client/.env`)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `VITE_API_BASE_URL` | No | `http://localhost:8080/api` | Backend API base URL |
| `VITE_APP_NAME` | No | `AI Sprint Forge` | Application display name |

---

## 🧪 Development

```bash
# Run backend in watch mode
cd server && npm run start:dev

# Run frontend dev server
cd Client && npm run dev

# Run backend tests
cd server && npm test

# Build frontend for production
cd Client && npm run build
```

---

## 🗺 Roadmap

- [x] Multi-provider integration (GitHub, Jira, GitLab)
- [x] JWT authentication with encrypted token storage
- [x] Data sync engine with scheduling
- [x] AI document generation with Gemini 2.5 Flash
- [x] AI Chat report generator with PDF & Telegram
- [x] Sprint intelligence with risk scoring
- [ ] Real-time webhook-triggered sync
- [ ] GitHub wiki & discussion publishing
- [ ] Team analytics dashboard
- [ ] Scheduled automated report delivery
- [ ] Notification system (email + in-app)

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License.

---

<div align="center">

Built with ❤️ using NestJS, React, and Google Gemini AI

**[Back to top](#aisprintforge)**

</div>
