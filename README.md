# GupShup – Unified Customer Communication System (Phase 1 MVP)

GupShup is a unified customer support inbox built with Next.js (App Router), TypeScript, Tailwind CSS, and Supabase (Postgres, Auth, Realtime). Support agents manage simulated WhatsApp, SMS, Email, and live Web Chat conversations from one dashboard.

## Required Environment Variables

Create a `.env.local` file in the project root (you can copy `.env.local.example`):

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Find both values in your **Supabase Dashboard -> Project Settings -> API**.

## Setup Steps

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Create a Supabase project & configure environment**

   Copy `.env.local.example` to `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

3. **Run database schema & seed data**

   Open the **Supabase SQL Editor** and run:
   1. `supabase/schema.sql` — creates `customers`, `conversations`, `messages`, indexes, RLS policies, and enables Supabase Realtime.
   2. `supabase/seed.sql` — inserts 5 customers, 8 conversations across WhatsApp, SMS, Email, and Web Chat, and realistic sample messages.

4. **Create an agent user**

   - Either create a user in **Supabase Dashboard -> Authentication -> Users -> Add user**, or
   - Use the **Create account** tab on `/login` (if email confirmation is enabled in Supabase Auth settings, confirm the email or disable "Confirm email" for local hackathon testing).

5. **Run the development server**

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000` (redirects to `/login` or `/inbox`), and open `http://localhost:3000/widget` in a second tab for the public customer web chat.

## Project Structure

- `/app` — App Router pages (`/login`, `/inbox`, `/widget`) and root layout/styles
- `/components` — Reusable UI (`ChannelBadge`, `StatusBadge`, `ToastProvider`) and `/inbox` 3-column workspace components
- `/lib` — Browser/server Supabase clients (`lib/supabase/*`) and channel/status/time helpers (`lib/constants.ts`)
- `/types` — TypeScript domain interfaces (`types/database.ts`)
- `/supabase` — Database schema (`schema.sql`) and seed script (`seed.sql`)
