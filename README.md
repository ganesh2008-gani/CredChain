# CredChain – Tamper-Proof Student Credentials Using Blockchain

CredChain is a full-stack web platform where educational institutions issue digital certificates, students manage their credentials, and employers verify certificate authenticity.

> **Current Stage:** Initial full-stack setup (React + Vite + Tailwind CSS frontend and Node.js + Express backend with environment configuration and API communication). Blockchain, database, IPFS, and QR modules will be layered on in upcoming milestones.

---

## Project Structure

```text
credchain/
├── .gitignore
├── README.md
├── backend/
│   ├── .env
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── config/
│       │   └── env.js              # Loads and validates environment variables
│       ├── controllers/
│       │   └── healthController.js # Health-check handler
│       ├── middleware/
│       │   └── errorHandler.js     # 404 and centralized error handlers
│       ├── routes/
│       │   ├── index.js            # Aggregates /api routes
│       │   └── healthRoutes.js     # /api/health endpoint
│       ├── app.js                  # Express app configuration & CORS
│       └── server.js               # HTTP server entry point
└── frontend/
    ├── .env
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js              # Vite + Tailwind CSS + /api proxy
    └── src/
        ├── components/
        │   └── Navbar.jsx          # Top navigation header
        ├── pages/
        │   └── HomePage.jsx        # Landing view with API status check
        ├── services/
        │   └── apiClient.js        # Fetch wrapper for backend calls
        ├── App.jsx
        ├── index.css               # Tailwind CSS entry point
        └── main.jsx
```

---

## Prerequisites

- **Node.js** v18+ (verified on v24.12.0)
- **npm** v9+ (on Windows PowerShell, use `npm.cmd` if script execution policy blocks `npm.ps1`)

---

## Environment Variables

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` if needed:

```env
PORT=5000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173
```

### Frontend (`frontend/.env`)

Copy `frontend/.env.example` to `frontend/.env` if needed:

```env
VITE_API_BASE_URL=/api
VITE_APP_NAME=CredChain
```

---

## Setup & Running Locally

### 1. Start the Backend

```bash
cd backend
npm install
npm run dev
```

The backend runs on `http://localhost:5000` and exposes `GET /api/health`.

### 2. Start the Frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173`. Requests to `/api/*` are proxied automatically to `http://localhost:5000` via `vite.config.js`, and Express CORS allows requests from `CLIENT_ORIGIN`.

---

## Available Scripts

| Location | Command | Purpose |
| --- | --- | --- |
| `backend/` | `npm run dev` | Run Express API in watch mode |
| `backend/` | `npm start` | Run Express API in standard mode |
| `frontend/` | `npm run dev` | Start Vite development server |
| `frontend/` | `npm run build` | Build production frontend bundle |
| `frontend/` | `npm run preview` | Preview production frontend build |
| `blockchain/` | `npm run compile` | Compile Solidity contracts with Hardhat |
| `blockchain/` | `npm run test` | Run Hardhat smart contract tests |
| `blockchain/` | `npm run node` | Start local Hardhat EVM node (`8545`) |

---

## Blockchain Environment (Phase 5.1)

See [blockchain/README.md](./blockchain/README.md) for Hardhat setup, Sepolia RPC configuration, environment variables (`SEPOLIA_RPC_URL`, `PRIVATE_KEY`, `ETHERSCAN_API_KEY`), and local blockchain test commands.
