# WhatsApp Bot Panel

## Overview
A comprehensive WhatsApp Bot management panel for businesses. The system provides:
- **Authentication System**: Login with role-based access (admin/user) and plans (free/premium)
- **Per-User Bot Configuration**: Each user can set up and configure their own WhatsApp bot
- **AI-Powered Responses**: Customizable AI assistant with multilingual support (English & Urdu)
- **Product Catalog Management**: Full CRUD with bulk CSV/TXT import
- **Real-Time Bot Monitoring**: Status tracking, error handling, restart capabilities
- **Analytics Dashboard**: Performance metrics and reporting

## Branding
- App Name: "WhatsApp Bot Panel"
- Made by: Tariq Roohi
- Contact: WhatsApp 0311-2068090

## Project Structure

### Frontend (client/src/)
- **pages/** - Main application pages
  - `login.tsx` - Authentication login page
  - `dashboard.tsx` - Overview with stats and quick actions
  - `bot-status.tsx` - Real-time bot monitoring and control
  - `bot-config.tsx` - Per-user WhatsApp & AI configuration
  - `products.tsx` - Product catalog CRUD management
  - `import.tsx` - Bulk import from CSV/TXT files
  - `analytics.tsx` - Performance metrics and charts
  - `settings.tsx` - Business and notification settings
  - `conversations.tsx` - View customer chat history
  - `users.tsx` - Admin-only user management

- **components/** - Reusable UI components
  - `app-sidebar.tsx` - Navigation sidebar with user info
  - `theme-provider.tsx` - Dark/light mode support
  - `theme-toggle.tsx` - Theme switcher button

### Backend (server/)
- `index.ts` - Express server setup with PostgreSQL session store
- `routes.ts` - API endpoints with auth middleware
- `storage.ts` - Data persistence layer
- `replit_integrations/` - AI integration modules

### Shared (shared/)
- `schema.ts` - Database schemas and TypeScript types

## Key Features

### Authentication System
- Session-based auth with PostgreSQL store
- Role-based access: admin (full access) and user (standard access)
- Plans: free (limited) and premium (full bot access)
- Default admin: username `admin`, password `admin123`
- Admins can manage all users and assign roles/plans

### Per-User Bot Configuration
- Each user gets their own WhatsApp bot setup
- WhatsApp Cloud API credentials (Phone Number ID, Business Account ID, Access Token)
- Webhook configuration with custom verify token
- AI response customization (language, style, instructions)

### AI Response Settings
- Response Language: English, Urdu (Roman script), or Auto-detect both
- Response Style: Friendly, Professional, or Helpful
- Custom welcome message for new conversations
- Custom instructions to refine AI behavior
- Business name personalization

### Product Management
- Full CRUD operations for products
- Categories: Gaming PCs, Processors, Graphics Cards, Memory, Storage, etc.
- Specifications as key-value pairs
- Tags for search optimization
- Stock tracking

### Catalog Import
- Supported formats: CSV, TXT (comma-separated)
- Column-to-field mapping interface
- Import progress tracking
- Error reporting per row

### Bot Status Panel
- Real-time status display (Active/Idle/Error)
- One-click restart functionality
- Activity logs with timestamps
- Performance metrics (uptime, messages processed)

### Analytics
- Daily/Weekly/Monthly reports
- Message volume trends
- Category distribution charts
- Top products tracking
- Language usage breakdown

## Tech Stack
- **Frontend**: React, Wouter, TanStack Query, Tailwind CSS, Shadcn/UI, Recharts
- **Backend**: Express.js, Drizzle ORM, express-session, connect-pg-simple
- **AI**: OpenAI GPT-5.1 (via Replit AI Integrations)
- **Database**: PostgreSQL (via Drizzle ORM)
- **Auth**: bcryptjs for password hashing

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

### User Management (Admin Only)
- `GET /api/users` - List all users
- `POST /api/users` - Create user
- `PATCH /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

### Bot Configuration (Per-User)
- `GET /api/bot-config` - Get user's bot config
- `PUT /api/bot-config` - Update user's bot config

### Products
- `GET/POST/PATCH/DELETE /api/products` - Product CRUD

### Other
- `GET /api/bot/status` - Get bot status
- `POST /api/bot/restart` - Restart bot
- `GET /api/bot/logs` - Activity logs
- `GET /api/conversations` - Chat history
- `GET /api/analytics` - Analytics data
- `GET/PUT /api/settings` - Bot settings
- `GET/POST/DELETE /api/admin-contacts` - Admin contacts

## Environment Variables
- `DATABASE_URL` - PostgreSQL connection string (auto-configured)
- `AI_INTEGRATIONS_OPENAI_BASE_URL` - OpenAI API base URL (auto-configured)
- `AI_INTEGRATIONS_OPENAI_API_KEY` - OpenAI API key (auto-configured)
- `SESSION_SECRET` - Session encryption key

## Running the Application
The app runs on port 5000 using `npm run dev`.

## Default Credentials
- Username: `admin`
- Password: `admin123`
- Role: admin (full access)
- Plan: premium (unlimited bot access)
