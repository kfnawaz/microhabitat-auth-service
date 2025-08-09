# Overview

This is a TypeScript authentication service that provides a comprehensive JWT-based authentication system with an interactive web interface for API testing. The service features user registration, login, token management, and password security using bcrypt hashing. It includes a React frontend for testing endpoints and managing authentication flows.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Backend Architecture
The server uses Express.js with TypeScript for the REST API, featuring a modular route structure with separate handlers for health checks, JWKS endpoints, and authentication operations. The application uses a custom SQLite database implementation via sql.js WebAssembly for persistent file-based storage without requiring external database setup.

## Database Design
The system uses SQLite as the primary database with a custom sql.js integration that provides persistent file storage in `./data/auth.db`. The database schema includes users, refresh tokens, and migration tracking tables. Database operations are wrapped in a storage abstraction layer that handles user management, token operations, and password hashing/verification using bcrypt.

## Authentication System
JWT authentication is implemented with RSA-256 signing using separate access tokens (15-minute expiry) and refresh tokens (30-day expiry). The system includes comprehensive security features:

- **Token Rotation**: Refresh tokens use a secure rotation mechanism where each refresh invalidates the old token and creates a new one atomically
- **Usage Tracking**: Database tracks `used_at` and `replaced_by` fields to prevent token reuse attacks
- **Atomic Operations**: Token rotation happens in database transactions to ensure consistency
- **Expiry Storage**: Refresh token expiry stored as ISO strings for proper timestamp comparisons
- **Security Validation**: Multi-layer validation checking token existence, usage status, expiry, and signature
- **Token Introspection**: Validates access tokens and returns claims
- **JWKS Endpoint**: Exposes public keys for JWT verification
- **Authentication Middleware**: Protects routes and extracts user context
- **Debug Endpoint**: GET `/debug/refresh?email=` with X-Debug-Token authentication for token inspection

The refresh endpoint enforces comprehensive validation: tokens must exist, not be expired, have `used_at IS NULL`, and pass signature verification before allowing rotation. This prevents replay attacks and ensures one-time use of refresh tokens. Debug logging shows specific failure reasons ("not found", "used", "expired", "sub mismatch").

## Frontend Architecture
The client is built with React and uses Vite for development and building. It features a comprehensive dashboard for testing API endpoints, decoding JWT tokens, and managing users. The UI is built with shadcn/ui components and TailwindCSS for styling, providing an interactive documentation interface for the authentication service.

## Development Environment
The application supports both development and production modes with hot reloading via Vite. Environment configuration is handled through dotenv with Zod validation for type safety. The build process uses esbuild for the server and Vite for the client.

# External Dependencies

## Core Framework Dependencies
- **Express.js**: Web framework for the REST API server
- **React**: Frontend framework for the interactive dashboard
- **Vite**: Development server and build tool for the frontend

## Database and ORM
- **sql.js**: WebAssembly SQLite implementation for file-based database storage
- **Drizzle**: Database schema management and query building (configured for PostgreSQL but using SQLite in practice)
- **@neondatabase/serverless**: Database connection library (present but not actively used with sql.js)

## Authentication and Security
- **jose**: JWT creation, verification, and key management library
- **bcrypt**: Password hashing and verification
- **crypto**: Node.js built-in module for UUID generation

## UI Components and Styling
- **@radix-ui**: Comprehensive set of unstyled UI components
- **shadcn/ui**: Pre-built component library built on Radix UI
- **TailwindCSS**: Utility-first CSS framework for styling
- **class-variance-authority**: Component variant management
- **clsx**: Conditional className utility

## Development and Testing
- **TypeScript**: Type safety across the entire application
- **Vitest**: Testing framework for unit and integration tests
- **supertest**: HTTP testing library for API endpoint testing
- **ESLint/Prettier**: Code linting and formatting

## State Management and Data Fetching
- **@tanstack/react-query**: Server state management and caching for the frontend
- **React Hook Form**: Form state management and validation
- **@hookform/resolvers**: Form validation resolvers
- **Zod**: Runtime type validation and schema parsing

## Build and Deployment Tools
- **tsx**: TypeScript execution for development
- **esbuild**: Fast JavaScript bundler for server-side code
- **PostCSS**: CSS processing with Autoprefixer