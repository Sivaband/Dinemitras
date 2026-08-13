-- Migration: Restaurant Registration Approval Workflow
-- Date: 2026-08-06

-- 1. Alter restaurants table to add registration and approval columns
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS registration_number TEXT UNIQUE;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS registered_at TIMESTAMP WITH TIME ZONE DEFAULT now();

-- Drop status constraint if exists and add new status constraints
ALTER TABLE restaurants DROP CONSTRAINT IF EXISTS restaurants_status_check;
ALTER TABLE restaurants ADD CONSTRAINT restaurants_status_check CHECK (status IN ('pending', 'approved', 'rejected', 'suspended'));

-- Add audit and administrative columns
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES profiles(id) ON DELETE SET NULL;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS approval_notes TEXT;

ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS rejected_by UUID REFERENCES profiles(id) ON DELETE SET NULL;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS suspended_by UUID REFERENCES profiles(id) ON DELETE SET NULL;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS suspension_reason TEXT;

ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS internal_notes TEXT;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS deleted_by UUID REFERENCES profiles(id) ON DELETE SET NULL;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS business_type TEXT DEFAULT 'Restaurant';

-- 2. Create status history table for tracking transitions
CREATE TABLE IF NOT EXISTS restaurant_status_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
    old_status TEXT,
    new_status TEXT,
    changed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    reason TEXT,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Disable Row Level Security (RLS) for development/easy testing
ALTER TABLE restaurant_status_history DISABLE ROW LEVEL SECURITY;
