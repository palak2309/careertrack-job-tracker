# CareerTrack

**One workspace. Every application. Every opportunity.**

CareerTrack is a full-stack job and internship application tracker built with React, TypeScript, Vite, Tailwind CSS v4, shadcn/ui patterns, Express.js, Supabase (PostgreSQL, Auth, Storage, RLS), Gemini AI, and Resend.

## Project Structure

```
CareerTrack/
  client/          # React + TypeScript + Vite + Tailwind CSS v4 frontend
  server/          # Node.js + Express.js + TypeScript REST API (Phase 2+)
  database/        # PostgreSQL migrations & seed scripts (Phase 2+)
  docs/            # Architecture and phase documentation
```

## Development Phases

- **Phase 1**: Frontend foundation, design system (light/dark mode), app shell, routing, and Dashboard (Completed / Active)
- **Phase 2**: Supabase database schema, RLS policies, Express API, and Authentication
- **Phase 3**: Job Application CRUD, filtering, sorting, pagination, Table & Kanban views
- **Phase 4**: Company directory & Recruiter contact management
- **Phase 5**: Interview rounds tracking & application history timeline
- **Phase 6**: Reminders, scheduled notifications, and Resend email alerts
- **Phase 7**: Resume library (Supabase Storage) & Gemini AI Career Assistant
- **Phase 8**: Analytics deep-dive & Monthly/Weekly Calendar
- **Phase 9**: Testing, security hardening, and deployment

## Running the Frontend (Phase 1)

```bash
cd client
npm install
npm run dev
```

Build check:

```bash
cd client
npm run build
```
