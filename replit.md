# Flicker - Predictive HR Platform

## Overview

Flicker is a predictive HR platform designed as an early warning system for employee burnout. The system helps prevent sudden employee turnover by providing HR leaders with actionable insights through anonymous employee check-ins and data analytics. The platform follows three core principles: **Ease** (intuitive interface), **Care** (supportive communication tone), and **Transparency** (clear anonymity mechanics).

The application uses an invite-code based registration system where HR administrators create departments and generate unique invite codes for employees to join their teams. The platform collects regular employee wellness data through anonymous check-ins and provides aggregated insights to HR administrators while maintaining individual privacy.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

**Full-Stack Monorepo Architecture**
- **Frontend**: React with TypeScript, utilizing Vite for development and building
- **Backend**: Express.js server with TypeScript
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **UI Framework**: Shadcn/ui components with Radix UI primitives and Tailwind CSS
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for client-side routing
- **Authentication**: Session-based authentication with express-session

**Database Schema Design**
- Companies table for organization management
- Departments table with unique invite codes for team organization
- Users table with role-based access (admin/user) and department associations
- Check-in responses for personal tracking linked to users (8 metrics: clarity, meaning, recognition, control, teamCohesion, lifeBalance, psychologicalSafety, energy)
- Anonymous feedback table for aggregated analytics (privacy-preserving, same 8 metrics)
- User preferences and password reset tokens for account management
- Help requests table for employee assistance system with status tracking

**Check-in Metrics (8 total)**
- **clarity** (1-5): Understanding of task processes and workflow
- **meaning** (1-5): Understanding of work impact on team success
- **recognition** (1-5): Feeling that contributions are valued
- **control** (1-5): Autonomy over tasks and processes
- **teamCohesion** (1-5): Team unity and collaboration quality
- **lifeBalance** (1-5): Work-life balance satisfaction
- **psychologicalSafety** (1-5): Safety to express ideas and opinions
- **energy** (-100 to +100): Energy impact from work tasks

**FBI (Fatigue/Burnout Index) Calculation**
Formula components:
1. **Normalize metrics** to 0-100 scale: `(value - 1) / 4 × 100` for 1-5 scale, `(energy + 100) / 2` for energy
2. **Demands** = 100 - clarity_normalized (low clarity = high demands)
3. **Resources** = avg(recognition, meaning, control, teamCohesion, psychologicalSafety)
4. **Recovery** = normalized energy
5. **Balance_factor** = 1 - (1 - lifeBalance_norm/100) × 0.3
6. **FBI** = (Demands / (Resources × Recovery / 100)) × Balance_factor

Interpretation (higher FBI = more burnout risk):
- FBI >= 70: 🔴 Critical burnout
- FBI 50-69: 🟠 High burnout
- FBI 30-49: 🟡 Medium burnout
- FBI 10-29: 🟢 Low burnout
- FBI < 10: 🟩 Healthy

**Authentication and Authorization**
- Session-based authentication using express-session
- Role-based access control (HR administrators vs employees)
- Invite-code system for secure employee registration
- Password hashing with bcrypt
- Password reset functionality with secure tokens

**Privacy and Anonymity Architecture**
- Dual data storage: personal check-ins linked to users, anonymous data for analytics
- Anonymous feedback uses random UUIDs unlinked to user identities
- Minimum thresholds (5+ responses) required for department analytics to protect anonymity
- Separate services for handling personal vs anonymous data processing

**Help Request System**
- Automated trigger detection analyzing last 4 check-ins for declining wellbeing patterns
- Trigger rules: (1) 3 consecutive low weeks, or (2) 2+ low weeks with ≥0.5 average drop
- Low week criteria: any metric ≤2 or energy ≤-20
- Employee UI: help button with confirmation modal and 5-minute revoke timer
- HR dashboard: request management panel with status filtering, notes, and wellbeing graphs
- Rate limiting: maximum 1 request per 7 days, blocks new requests while one is active
- Privacy-aware: requests link to user identity for HR support while maintaining check-in anonymity

**Check-in Streak System**
- Gamification feature tracking consecutive weekly check-ins
- Badge progression system: Bronze (4 weeks), Silver (12 weeks), Gold (26 weeks), Diamond (52 weeks)
- Real-time streak calculation from most recent check-in (persists between weeks)
- Visual calendar showing last 12 weeks of check-in history
- Progress tracking to next badge milestone with motivational messages
- Statistics display: current streak, longest streak, total check-ins
- Integrated into employee energy chart dashboard

**Telegram Bot Integration**
- Mobile-first check-in experience via Telegram bot using Grammy framework
- **Dual linking methods:**
  - Email/password: users send /start and enter credentials directly in bot
  - Deep-link: web app generates one-time 6-character codes (5min expiry) for /start <code>
- Account linking flows:
  - Method 1: Open bot → /start → enter email → enter password (auto-deleted) → ✅ linked
  - Method 2: Employee settings page → generate code → open bot → /start <code> → ✅ linked
- Bot commands: /start (link account via credentials or code), /checkin (8-question conversational flow), /stats (view streak statistics), /help (command reference), /unlink (disconnect account)
- Persistent Reply Keyboard: always-visible buttons for Чекин, Моя статистика, Помощь, Отвязать аккаунт
- Conversational check-in: inline button UI (1-5 scale) for all 8 metrics (clarity, meaning, recognition, control, teamCohesion, lifeBalance, psychologicalSafety, energy)
- Check-in validation: automatic status check before starting questions prevents duplicate submissions
- Energy scale mapping: 1→-100, 2→-50, 3→0, 4→50, 5→100 for API compatibility
- Session-less architecture: bot uses telegramId for authentication instead of web sessions
- Security: password messages auto-deleted, bcrypt verification, active account checks, duplicate binding prevention
- Graceful bot lifecycle: conditional startup (skips if TELEGRAM_BOT_TOKEN not set), proper SIGTERM/SIGINT shutdown
- Link code collision avoidance: retry logic with 10 attempts, unique constraint enforcement
- Bot-specific API endpoints: POST /api/telegram/link-by-credentials, POST /api/telegram/checkin, POST /api/telegram/unlink-bot, GET /api/telegram/stats, GET /api/telegram/check-link, GET /api/telegram/checkin-status
- Environment requirements: APP_URL (webhook base), TELEGRAM_BOT_TOKEN (bot credentials), Node.js 18+ (global fetch support)

**UI/UX Design System**
- Gradient-based brand theme with primary (blue) and secondary (purple) colors
- Glass morphism effects and subtle animations for modern interface
- Responsive design optimized for both desktop and mobile
- Component-driven architecture with reusable UI elements
- Form validation with React Hook Form and Zod schemas

**Development Environment**
- TypeScript for type safety across the entire stack
- ESM modules configuration
- Path aliases for clean imports (@/, @shared/, @assets/)
- Hot module replacement in development with Vite
- Integrated error handling with runtime error overlays

## External Dependencies

**Database and Infrastructure**
- **Neon Database**: PostgreSQL hosting service with serverless architecture
- **Drizzle ORM**: Type-safe database toolkit with migration management
- **Database Connection**: @neondatabase/serverless with WebSocket support

**Authentication and Security**
- **bcrypt**: Password hashing and verification
- **express-session**: Session management middleware
- **connect-pg-simple**: PostgreSQL session store integration

**Email Services**
- **Nodemailer**: Email sending for password reset functionality
- **SMTP Configuration**: Gmail SMTP support with custom SMTP options

**UI and Styling**
- **Radix UI**: Accessible component primitives for complex UI elements
- **Tailwind CSS**: Utility-first CSS framework for styling
- **Lucide React**: Icon library for consistent iconography
- **Class Variance Authority**: Dynamic className generation for component variants

**Development and Build Tools**
- **Vite**: Build tool and development server with React plugin
- **ESBuild**: Fast JavaScript bundler for server-side builds
- **TSX**: TypeScript execution engine for development
- **PostCSS**: CSS processing with Tailwind and Autoprefixer

**Form and Validation**
- **React Hook Form**: Form state management and validation
- **Zod**: Schema validation library for type-safe form validation
- **@hookform/resolvers**: Integration between React Hook Form and Zod

**State Management and Data Fetching**
- **TanStack Query**: Server state management with caching and synchronization
- **React Query DevTools**: Development tools for query inspection

**Utility Libraries**
- **clsx & tailwind-merge**: Conditional className utilities
- **date-fns**: Date manipulation and formatting utilities
- **nanoid**: Secure random ID generation
- **memoizee**: Function memoization for performance optimization