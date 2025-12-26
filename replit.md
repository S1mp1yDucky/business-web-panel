# PC Bot Manager - WhatsApp Business Assistant

## Overview
A comprehensive WhatsApp bot management system for a PC gaming business. The system provides:
- Real-time bot status monitoring with error handling and restart capabilities
- AI-powered customer assistance with multilingual support (English & Urdu)
- Product catalog management with bulk import functionality
- Analytics and reporting with admin notifications

## Project Structure

### Frontend (client/src/)
- **pages/** - Main application pages
  - `dashboard.tsx` - Overview with stats and quick actions
  - `bot-status.tsx` - Real-time bot monitoring and control
  - `products.tsx` - Product catalog CRUD management
  - `import.tsx` - Bulk import from CSV/TXT files
  - `analytics.tsx` - Performance metrics and charts
  - `settings.tsx` - Bot and business configuration
  - `conversations.tsx` - View customer chat history

- **components/** - Reusable UI components
  - `app-sidebar.tsx` - Navigation sidebar
  - `theme-provider.tsx` - Dark/light mode support
  - `theme-toggle.tsx` - Theme switcher button

### Backend (server/)
- `routes.ts` - API endpoints
- `storage.ts` - Data persistence layer
- `replit_integrations/` - AI integration modules

### Shared (shared/)
- `schema.ts` - Database schemas and TypeScript types

## Key Features

### Bot Status Panel
- Real-time status display (Active/Idle/Error)
- One-click restart functionality
- Activity logs with timestamps
- Performance metrics (uptime, messages processed)

### Product Management
- Full CRUD operations for products
- Categories: Gaming PCs, Processors, Graphics Cards, Memory, Storage, Motherboards, Power Supplies, Cases, Cooling, Peripherals, Monitors, Accessories
- Specifications as key-value pairs
- Tags for search optimization
- Stock tracking

### Catalog Import
- Currently supported formats: CSV, TXT (comma-separated)
- Planned formats: Excel (.xlsx, .xls)
- Column-to-field mapping interface
- Import progress tracking
- Error reporting per row

### AI Assistant
- Powered by GPT-5.1 via Replit AI Integrations
- Multilingual: English and Urdu support
- Product recommendations based on requirements
- Order handling capabilities

### Analytics
- Daily/Weekly/Monthly reports
- Message volume trends
- Category distribution charts
- Top products tracking
- Language usage breakdown

### Admin Notifications
- Error alerts to Pakistani phone numbers
- Scheduled report delivery
- Configurable notification preferences

## Tech Stack
- **Frontend**: React, Wouter, TanStack Query, Tailwind CSS, Shadcn/UI, Recharts
- **Backend**: Express.js, Drizzle ORM
- **AI**: OpenAI GPT-5.1 (via Replit AI Integrations)
- **Database**: PostgreSQL (via Drizzle ORM)

## API Endpoints
- `GET /api/bot/status` - Get current bot status
- `POST /api/bot/restart` - Restart the bot
- `GET /api/bot/logs` - Get activity logs
- `GET/POST/PATCH/DELETE /api/products` - Product CRUD
- `POST /api/import/preview` - Preview import file
- `POST /api/import/process` - Process import
- `GET /api/import/jobs` - Get import history
- `GET /api/conversations` - Get all conversations
- `GET /api/analytics` - Get analytics data
- `GET/PUT /api/settings` - Bot settings
- `GET/POST/DELETE /api/admin-contacts` - Admin contacts

## Environment Variables
- `DATABASE_URL` - PostgreSQL connection string (auto-configured)
- `AI_INTEGRATIONS_OPENAI_BASE_URL` - OpenAI API base URL (auto-configured)
- `AI_INTEGRATIONS_OPENAI_API_KEY` - OpenAI API key (auto-configured)
- `SESSION_SECRET` - Session encryption key

## Running the Application
The app runs on port 5000 using `npm run dev`.
