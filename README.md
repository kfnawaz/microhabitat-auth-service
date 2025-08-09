# Auth Service

A TypeScript authentication service built with Express.js and sql.js WebAssembly SQLite providing persistent file-backed database storage.

## Features

- **JWT Authentication**: RSA-256 signed access and refresh tokens
- **User Management**: Registration, login, password hashing with bcrypt
- **File-based SQLite**: Persistent storage using sql.js WebAssembly
- **Migration System**: SQL-based schema migrations
- **API Documentation**: Interactive web interface for testing endpoints
- **TypeScript**: Full type safety across the application

## Tech Stack

- **Backend**: Node.js, Express.js, TypeScript
- **Database**: SQLite with sql.js WebAssembly
- **Authentication**: JWT with RSA-256, bcrypt password hashing
- **Frontend**: React, TailwindCSS, shadcn/ui components
- **Testing**: Vitest, supertest

## Quick Start

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Set up environment**:
   ```bash
   cp .env.example .env
   # Edit .env with your RSA key pairs
   ```

3. **Run migrations**:
   ```bash
   npm run migrate
   ```

4. **Start development server**:
   ```bash
   npm run dev
   ```

5. **Visit the application**:
   Open http://localhost:5000 to access the API documentation interface.

## Environment Variables

Create a `.env` file with the following variables:

```env
PORT=3001
JWT_ISSUER=auth-service
PRIVATE_KEY_PEM="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----"
PUBLIC_KEY_PEM="-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----"


## Smoke Test
Start server, then:
npm run smoke
# or override base URL:
BASE_URL="https://<your-repl-url>" npm run smoke
# or run on shell prompt
bash scripts/smoke_auth.sh