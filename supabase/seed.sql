-- ============================================================================
-- GupShup - Seed Data (5 customers, 8 conversations across 4 channels)
-- Run after schema.sql in the Supabase SQL Editor.
-- ============================================================================

-- 1. Customers (5)
INSERT INTO public.customers (id, name, phone, email, created_at) VALUES
  ('11111111-1111-4111-8111-111111111101', 'Aarav Mehta',    '+91 98765 43210', 'aarav.mehta@example.com',    now() - interval '14 days'),
  ('11111111-1111-4111-8111-111111111102', 'Priya Nair',     '+91 98201 11223', 'priya.nair@example.com',     now() - interval '10 days'),
  ('11111111-1111-4111-8111-111111111103', 'Rohan Kulkarni', '+91 97654 88990', 'rohan.kulkarni@example.com', now() - interval '7 days'),
  ('11111111-1111-4111-8111-111111111104', 'Ananya Sharma',  '+91 99100 44556', 'ananya.sharma@example.com',  now() - interval '4 days'),
  ('11111111-1111-4111-8111-111111111105', 'Vikram Singh',   '+91 98111 77665', 'vikram.singh@example.com',   now() - interval '2 days')
ON CONFLICT (id) DO NOTHING;

-- 2. Conversations (8 across whatsapp, sms, email, web; statuses open, pending, resolved)
INSERT INTO public.conversations (id, customer_id, channel, status, assigned_to, last_message_at, created_at) VALUES
  -- Conv 1: Aarav Mehta on WhatsApp (open, most recent)
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', 'whatsapp', 'open',     NULL, now() - interval '6 minutes',  now() - interval '3 hours'),
  -- Conv 2: Priya Nair on Web Chat (open)
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111102', 'web',      'open',     NULL, now() - interval '18 minutes', now() - interval '2 hours'),
  -- Conv 3: Rohan Kulkarni on Email (pending)
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111103', 'email',    'pending',  NULL, now() - interval '45 minutes', now() - interval '1 day'),
  -- Conv 4: Ananya Sharma on SMS (open)
  ('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111104', 'sms',      'open',     NULL, now() - interval '2 hours',    now() - interval '6 hours'),
  -- Conv 5: Vikram Singh on SMS (pending)
  ('22222222-2222-4222-8222-222222222205', '11111111-1111-4111-8111-111111111105', 'sms',      'pending',  NULL, now() - interval '5 hours',    now() - interval '1 day'),
  -- Conv 6: Aarav Mehta on Email (resolved - prior conversation of same customer)
  ('22222222-2222-4222-8222-222222222206', '11111111-1111-4111-8111-111111111101', 'email',    'open',     NULL, now() - interval '9 hours',    now() - interval '5 days'),
  -- Conv 7: Priya Nair on WhatsApp (resolved - prior conversation of same customer)
  ('22222222-2222-4222-8222-222222222207', '11111111-1111-4111-8111-111111111102', 'whatsapp', 'resolved', NULL, now() - interval '2 days',     now() - interval '4 days'),
  -- Conv 8: Rohan Kulkarni on Web Chat (resolved - prior conversation of same customer)
  ('22222222-2222-4222-8222-222222222208', '11111111-1111-4111-8111-111111111103', 'web',      'resolved', NULL, now() - interval '3 days',     now() - interval '6 days')
ON CONFLICT (id) DO NOTHING;

-- 3. Sample Messages
INSERT INTO public.messages (id, conversation_id, sender, content, created_at) VALUES
  -- Conv 1 (Aarav - WhatsApp - open)
  ('33333333-3333-4333-8333-333333333301', '22222222-2222-4222-8222-222222222201', 'customer', 'Hi team! My order #GS-4821 shows out for delivery since yesterday morning. Any update?', now() - interval '3 hours'),
  ('33333333-3333-4333-8333-333333333302', '22222222-2222-4222-8222-222222222201', 'agent',    'Hi Aarav! Checking with our courier partner right now. Could you confirm if your delivery pin code is 400001?', now() - interval '2 hours 40 minutes'),
  ('33333333-3333-4333-8333-333333333303', '22222222-2222-4222-8222-222222222201', 'customer', 'Yes, 400001. Also can I change the delivery slot to after 6 PM today?', now() - interval '6 minutes'),

  -- Conv 2 (Priya - Web - open)
  ('33333333-3333-4333-8333-333333333304', '22222222-2222-4222-8222-222222222202', 'customer', 'Hello! I am trying to upgrade our workspace plan to Pro, but the GST invoice checkbox is greyed out.', now() - interval '2 hours'),
  ('33333333-3333-4333-8333-333333333305', '22222222-2222-4222-8222-222222222202', 'agent',    'Hi Priya, thanks for reaching out! Are you on the Annual or Monthly billing toggle?', now() - interval '1 hour 45 minutes'),
  ('33333333-3333-4333-8333-333333333306', '22222222-2222-4222-8222-222222222202', 'customer', 'Monthly billing right now. Should I enter the GSTIN in Organization Settings first?', now() - interval '18 minutes'),

  -- Conv 3 (Rohan - Email - pending)
  ('33333333-3333-4333-8333-333333333307', '22222222-2222-4222-8222-222222222203', 'customer', 'Subject: Duplicate charge on invoice #INV-9024. Hi Support, I noticed two debits of Rs. 2,499 on my statement from May 12.', now() - interval '1 day'),
  ('33333333-3333-4333-8333-333333333308', '22222222-2222-4222-8222-222222222203', 'agent',    'Hi Rohan, sorry about the confusion. We have flagged the duplicate authorization #TXN-7712 with Razorpay for automatic reversal within 3 business days.', now() - interval '18 hours'),
  ('33333333-3333-4333-8333-333333333309', '22222222-2222-4222-8222-222222222203', 'customer', 'Got it, please keep this ticket open until it reflects in my bank statement.', now() - interval '45 minutes'),

  -- Conv 4 (Ananya - SMS - open)
  ('33333333-3333-4333-8333-333333333310', '22222222-2222-4222-8222-222222222204', 'customer', 'Hi, I did not receive the OTP to verify my new phone number.', now() - interval '6 hours'),
  ('33333333-3333-4333-8333-333333333311', '22222222-2222-4222-8222-222222222204', 'agent',    'Hi Ananya, we reset your SMS carrier route. Could you try requesting the OTP once more?', now() - interval '5 hours'),
  ('33333333-3333-4333-8333-333333333312', '22222222-2222-4222-8222-222222222204', 'customer', 'Still nothing after 2 minutes. Can you switch verification to WhatsApp instead?', now() - interval '2 hours'),

  -- Conv 5 (Vikram - SMS - pending)
  ('33333333-3333-4333-8333-333333333313', '22222222-2222-4222-8222-222222222205', 'customer', 'Need to reschedule my installation appointment for Friday morning.', now() - interval '1 day'),
  ('33333333-3333-4333-8333-333333333314', '22222222-2222-4222-8222-222222222205', 'agent',    'Sure Vikram! We have 10:00 AM and 12:30 PM available on Friday. Which slot works best for you?', now() - interval '5 hours'),

  -- Conv 6 (Aarav - Email - open)
  ('33333333-3333-4333-8333-333333333315', '22222222-2222-4222-8222-222222222206', 'customer', 'Hello, could you share the PDF copy of my March GST tax invoice for account aarav.mehta@example.com?', now() - interval '5 days'),
  ('33333333-3333-4333-8333-333333333316', '22222222-2222-4222-8222-222222222206', 'agent',    'Hi Aarav, we have attached your March GST invoice (#INV-8410) to your billing portal and emailed a copy.', now() - interval '4 days'),
  ('33333333-3333-4333-8333-333333333317', '22222222-2222-4222-8222-222222222206', 'customer', 'Thanks! Could you also update the billing address on future invoices to Indiranagar, Bengaluru?', now() - interval '9 hours'),

  -- Conv 7 (Priya - WhatsApp - resolved)
  ('33333333-3333-4333-8333-333333333318', '22222222-2222-4222-8222-222222222207', 'customer', 'Hey, does your team plan support SSO login with Google Workspace?', now() - interval '4 days'),
  ('33333333-3333-4333-8333-333333333319', '22222222-2222-4222-8222-222222222207', 'agent',    'Yes! Google Workspace SSO is included on both Pro and Business tiers with zero extra setup fee.', now() - interval '3 days'),
  ('33333333-3333-4333-8333-333333333320', '22222222-2222-4222-8222-222222222207', 'customer', 'Awesome, thank you so much!', now() - interval '2 days'),

  -- Conv 8 (Rohan - Web - resolved)
  ('33333333-3333-4333-8333-333333333321', '22222222-2222-4222-8222-222222222208', 'customer', 'Quick question: where can I download the CSV export of last month orders?', now() - interval '6 days'),
  ('33333333-3333-4333-8333-333333333322', '22222222-2222-4222-8222-222222222208', 'agent',    'Go to Reports -> Orders -> Export CSV in the top-right toolbar. Let me know if you see it!', now() - interval '5 days'),
  ('33333333-3333-4333-8333-333333333323', '22222222-2222-4222-8222-222222222208', 'customer', 'Found it right away. Appreciate the fast help!', now() - interval '3 days')
ON CONFLICT (id) DO NOTHING;
