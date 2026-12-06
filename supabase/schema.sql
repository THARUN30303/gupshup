-- ============================================================================
-- GupShup - Unified Customer Communication System
-- Phase 1 Database Schema (Supabase / PostgreSQL)
-- ============================================================================

-- Enable UUID generation if not already enabled
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Customers
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  phone TEXT,
  email TEXT,
  is_blocked BOOLEAN NOT NULL DEFAULT false,
  blocked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Safe migration for existing databases
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS blocked_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_customers_email
  ON public.customers (email)
  WHERE email IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_customers_phone
  ON public.customers (phone)
  WHERE phone IS NOT NULL;

-- ----------------------------------------------------------------------------
-- 2. Conversations
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'sms', 'email', 'web')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'pending', 'resolved')),
  assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_conversations_customer_id
  ON public.conversations (customer_id);

CREATE INDEX IF NOT EXISTS idx_conversations_last_message_at
  ON public.conversations (last_message_at DESC);

CREATE INDEX IF NOT EXISTS idx_conversations_channel_status
  ON public.conversations (channel, status);

CREATE INDEX IF NOT EXISTS idx_conversations_assigned_to
  ON public.conversations (assigned_to)
  WHERE assigned_to IS NOT NULL;

-- ----------------------------------------------------------------------------
-- 3. Messages
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender TEXT NOT NULL CHECK (sender IN ('customer', 'agent')),
  content TEXT NOT NULL CHECK (length(trim(content)) > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_created_at
  ON public.messages (conversation_id, created_at ASC);

-- ----------------------------------------------------------------------------
-- 4. Table Grants & Row Level Security (RLS)
-- ----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.customers TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.conversations TO anon, authenticated;
GRANT DELETE ON public.conversations TO authenticated;
GRANT SELECT, INSERT ON public.messages TO anon, authenticated;
GRANT DELETE ON public.messages TO authenticated;

ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Authenticated agents: full read/write access across all channels & conversations
DROP POLICY IF EXISTS "Agents can view all customers" ON public.customers;
CREATE POLICY "Agents can view all customers"
  ON public.customers FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Agents can insert customers" ON public.customers;
CREATE POLICY "Agents can insert customers"
  ON public.customers FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Agents can update customers" ON public.customers;
CREATE POLICY "Agents can update customers"
  ON public.customers FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Agents can view all conversations" ON public.conversations;
CREATE POLICY "Agents can view all conversations"
  ON public.conversations FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Agents can insert conversations" ON public.conversations;
CREATE POLICY "Agents can insert conversations"
  ON public.conversations FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Agents can update conversations" ON public.conversations;
CREATE POLICY "Agents can update conversations"
  ON public.conversations FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Agents can delete conversations" ON public.conversations;
CREATE POLICY "Agents can delete conversations"
  ON public.conversations FOR DELETE
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Agents can view all messages" ON public.messages;
CREATE POLICY "Agents can view all messages"
  ON public.messages FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Agents can insert messages" ON public.messages;
CREATE POLICY "Agents can insert messages"
  ON public.messages FOR INSERT
  TO authenticated
  WITH CHECK (sender = 'agent');

DROP POLICY IF EXISTS "Agents can delete messages" ON public.messages;
CREATE POLICY "Agents can delete messages"
  ON public.messages FOR DELETE
  TO authenticated
  USING (true);

-- Helper for /widget to prevent using a registered agent email as a customer
CREATE OR REPLACE FUNCTION public.is_agent_email(check_email TEXT)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM auth.users
    WHERE lower(email) = lower(trim(check_email))
  );
$$;

REVOKE ALL ON FUNCTION public.is_agent_email(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_agent_email(TEXT) TO anon, authenticated;

-- Public /widget visitors (anon role): scoped to web chat creation & viewing
-- Note: For a production release, swap anon SELECT policies with an edge function
-- or signed session token scoped per conversation_id.
DROP POLICY IF EXISTS "Public widget can create customers" ON public.customers;
CREATE POLICY "Public widget can create customers"
  ON public.customers FOR INSERT
  TO anon
  WITH CHECK (true);

DROP POLICY IF EXISTS "Public widget can read customers" ON public.customers;
CREATE POLICY "Public widget can read customers"
  ON public.customers FOR SELECT
  TO anon
  USING (true);

DROP POLICY IF EXISTS "Public widget can create web conversations" ON public.conversations;
CREATE POLICY "Public widget can create web conversations"
  ON public.conversations FOR INSERT
  TO anon
  WITH CHECK (channel = 'web' AND status = 'open');

DROP POLICY IF EXISTS "Public widget can read web conversations" ON public.conversations;
CREATE POLICY "Public widget can read web conversations"
  ON public.conversations FOR SELECT
  TO anon
  USING (channel = 'web');

DROP POLICY IF EXISTS "Public widget can update web conversation timestamps" ON public.conversations;
CREATE POLICY "Public widget can update web conversation timestamps"
  ON public.conversations FOR UPDATE
  TO anon
  USING (channel = 'web')
  WITH CHECK (channel = 'web');

DROP POLICY IF EXISTS "Public widget can insert customer web messages" ON public.messages;
CREATE POLICY "Public widget can insert customer web messages"
  ON public.messages FOR INSERT
  TO anon
  WITH CHECK (
    sender = 'customer'
    AND EXISTS (
      SELECT 1
      FROM public.conversations c
      JOIN public.customers cust ON cust.id = c.customer_id
      WHERE c.id = conversation_id
        AND c.channel = 'web'
        AND cust.is_blocked = false
    )
  );

DROP POLICY IF EXISTS "Public widget can read web messages" ON public.messages;
CREATE POLICY "Public widget can read web messages"
  ON public.messages FOR SELECT
  TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND c.channel = 'web'
    )
  );

-- ----------------------------------------------------------------------------
-- 5. Enable Supabase Realtime
-- ----------------------------------------------------------------------------
ALTER TABLE public.customers REPLICA IDENTITY FULL;
ALTER TABLE public.conversations REPLICA IDENTITY FULL;
ALTER TABLE public.messages REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'customers'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.customers;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'conversations'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;
END $$;
