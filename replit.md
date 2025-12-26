# WhatsApp Bot Panel

## Overview
A comprehensive WhatsApp Bot management panel for businesses in Pakistan. The system provides:
- **Authentication System**: Login with role-based access (admin/user) and plans (free/premium)
- **Per-User Bot Configuration**: Each user can set up and configure their own WhatsApp bot
- **AI-Powered Responses**: Customizable AI assistant with full multilingual support (English, Urdu Roman, Urdu Native script)
- **Product Catalog Management**: Full CRUD with bulk CSV/TXT import and local image uploads
- **Real-Time Bot Monitoring**: WebSocket-powered live status with on/off toggle (online, offline, typing, processing, error, not_configured)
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
- Plans: free, premium, free_trial_3day, free_trial_1week
- Default admin: username `admin`, password `admin123`
- Admins can manage all users and assign roles/plans

### Subscription Management (Admin)
- Start free trials: 3-day or 1-week trials with auto-expiry
- Premium subscriptions: 1 month or 1 year with custom expiry dates
- Extend subscriptions: Add 7, 14, or 30 days to existing subscription
- Revoke subscriptions: Instantly downgrade user to free plan
- Custom expiry: Set any expiration date for any plan
- User restrictions: Restrict users with reason, prevents bot access
- Grace period alerts: 3-day warning before subscription expires

### Per-User Bot Configuration
- Each user gets their own WhatsApp bot setup
- WhatsApp Cloud API credentials (Phone Number ID, Business Account ID, Access Token)
- Webhook configuration with custom verify token
- AI response customization (language, style, instructions)

### AI Response Settings
- Response Language: English, Urdu (Roman Script), Urdu (Native Script), or Auto-detect all
- Response Style: Friendly, Professional, or Helpful
- Custom welcome message for new conversations
- Custom instructions to refine AI behavior
- Business name personalization

### Product Management
- Full CRUD operations for products
- Local image upload support (up to 10MB per image)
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
- Real-time status via WebSocket (online, offline, typing, processing, error, not_configured)
- Bot on/off toggle with configuration validation
- One-click restart functionality
- Activity logs with timestamps
- Performance metrics (uptime, messages processed, active chats)

### Analytics
- Daily/Weekly/Monthly reports
- Message volume trends
- Category distribution charts
- Top products tracking
- Language usage breakdown

### Notification Preferences
- Customer Activity: Human agent request, order placed, order canceled
- Inventory Alerts: Out of stock notifications
- System Notifications: Error alerts
- Reports: Daily, weekly, monthly report summaries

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

### Bot Control
- `GET /api/bot/status` - Get bot status (real-time via WebSocket at /ws)
- `POST /api/bot/toggle` - Turn bot on/off
- `POST /api/bot/restart` - Restart bot
- `GET /api/bot/logs` - Activity logs

### Image Upload
- `POST /api/upload` - Upload image (multipart form-data, max 10MB)
- `DELETE /api/upload/:filename` - Delete uploaded image

### Other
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
