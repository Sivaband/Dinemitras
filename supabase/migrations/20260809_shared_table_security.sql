-- 1. Create customer_sessions table to isolate individual guest devices
CREATE TABLE IF NOT EXISTS customer_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  table_session_id UUID NOT NULL REFERENCES table_sessions(id) ON DELETE CASCADE,
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  table_id UUID NOT NULL REFERENCES restaurant_tables(id) ON DELETE CASCADE,
  device_token TEXT NOT NULL UNIQUE,
  customer_name TEXT,
  customer_phone TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  last_seen_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive'))
);

-- 2. Add columns to orders and waiter_requests to reference the customer session
ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_session_id UUID REFERENCES customer_sessions(id) ON DELETE SET NULL;
ALTER TABLE waiter_requests ADD COLUMN IF NOT EXISTS customer_session_id UUID REFERENCES customer_sessions(id) ON DELETE SET NULL;

-- 2b. Alter branches table to support branch-level settings
ALTER TABLE branches
ADD COLUMN IF NOT EXISTS qr_multi_device_enabled BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS qr_max_devices_per_table INT DEFAULT 5,
ADD COLUMN IF NOT EXISTS qr_customer_session_timeout_minutes INT DEFAULT 30,
ADD COLUMN IF NOT EXISTS qr_menu_loading_strategy TEXT DEFAULT 'fresh' CHECK (qr_menu_loading_strategy IN ('fresh', 'cache_refresh'));

-- 3. Constraint: Only one Active table session per table at a time (Race condition prevention)
CREATE UNIQUE INDEX IF NOT EXISTS unique_active_session_per_table
ON table_sessions (table_id)
WHERE status = 'Active';

-- 4. Constraint: Only one pending request of a specific type per table session (Duplicate protection)
CREATE UNIQUE INDEX IF NOT EXISTS unique_pending_request_type_per_session
ON waiter_requests (session_id, type)
WHERE status = 'pending';

-- 5. Enable Row Level Security (RLS) on waiter_requests and customer_sessions
ALTER TABLE waiter_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_sessions ENABLE ROW LEVEL SECURITY;

-- 6. RLS Policies: customer_sessions
DROP POLICY IF EXISTS "Staff can manage customer sessions" ON customer_sessions;
CREATE POLICY "Staff can manage customer sessions"
ON customer_sessions FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = auth.uid()
    AND (
      (p.role IN ('super_admin', 'restaurant_admin') AND p.restaurant_id = customer_sessions.restaurant_id)
      OR (p.branch_id = customer_sessions.branch_id)
    )
  )
);

DROP POLICY IF EXISTS "Customers can create their own sessions" ON customer_sessions;
CREATE POLICY "Customers can create their own sessions"
ON customer_sessions FOR INSERT TO anon
WITH CHECK (
  EXISTS (
    SELECT 1 FROM table_sessions ts
    WHERE ts.id = table_session_id
    AND ts.status = 'Active'
  )
);

DROP POLICY IF EXISTS "Customers can access their own session" ON customer_sessions;
CREATE POLICY "Customers can access their own session"
ON customer_sessions FOR ALL TO anon
USING (device_token = current_setting('request.headers', true)::json->>'x-device-token')
WITH CHECK (device_token = current_setting('request.headers', true)::json->>'x-device-token');

-- 7. RLS Policies: waiter_requests
DROP POLICY IF EXISTS "Staff can manage waiter requests" ON waiter_requests;
CREATE POLICY "Staff can manage waiter requests"
ON waiter_requests FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM table_sessions ts
    JOIN profiles p ON p.id = auth.uid()
    WHERE ts.id = waiter_requests.session_id
    AND (
      (p.role IN ('super_admin', 'restaurant_admin') AND p.restaurant_id = ts.restaurant_id)
      OR (p.branch_id = ts.branch_id)
    )
  )
);

DROP POLICY IF EXISTS "Customers can create waiter requests" ON waiter_requests;
CREATE POLICY "Customers can create waiter requests"
ON waiter_requests FOR INSERT TO anon
WITH CHECK (
  EXISTS (
    SELECT 1 FROM customer_sessions cs
    JOIN table_sessions ts ON ts.id = cs.table_session_id
    WHERE cs.id = customer_session_id
    AND ts.status = 'Active'
  )
);

DROP POLICY IF EXISTS "Customers can view their session waiter requests" ON waiter_requests;
CREATE POLICY "Customers can view their session waiter requests"
ON waiter_requests FOR SELECT TO anon
USING (
  EXISTS (
    SELECT 1 FROM customer_sessions cs
    JOIN table_sessions ts ON ts.id = cs.table_session_id
    WHERE cs.id = customer_session_id
    AND ts.status = 'Active'
  )
);
