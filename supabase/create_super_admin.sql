-- =======================================================
-- SQL Script to Create a Super Admin in Supabase
-- Run this in the SQL Editor of your Supabase Dashboard
-- =======================================================

-- 1. Enable pgcrypto extension for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
  new_user_id UUID := uuid_generate_v4();
  admin_email TEXT := 'superadmin@dinemitra.com';      -- Set your desired email here
  admin_password TEXT := 'SuperAdminSecure123!';      -- Set your desired password here
  encrypted_pw TEXT;
BEGIN
  -- Hash the password using bcrypt (blowfish)
  encrypted_pw := crypt(admin_password, gen_salt('bf'));

  -- Check if user already exists
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = admin_email) THEN
    
    -- Insert into auth.users (Supabase Authentication system)
    INSERT INTO auth.users (
      id,
      instance_id,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      role,
      aud,
      confirmation_token
    ) VALUES (
      new_user_id,
      '00000000-0000-0000-0000-000000000000',
      admin_email,
      encrypted_pw,
      now(),
      '{"provider": "email", "providers": ["email"]}',
      '{"fullName": "Super Administrator", "role": "super_admin"}',
      now(),
      now(),
      'authenticated',
      'authenticated',
      ''
    );

    -- Insert into auth.identities (Required for Supabase Auth to link the provider)
    -- provider_id is set to user's UUID string, which is standard for email provider
    INSERT INTO auth.identities (
      id,
      provider_id,
      user_id,
      identity_data,
      provider,
      last_sign_in_at,
      created_at,
      updated_at
    ) VALUES (
      new_user_id::text,
      new_user_id::text,
      new_user_id,
      format('{"sub": "%s", "email": "%s"}', new_user_id, admin_email)::jsonb,
      'email',
      now(),
      now(),
      now()
    );

    -- Insert into public.profiles (Application profiles schema)
    INSERT INTO public.profiles (
      id,
      restaurant_id,
      branch_id,
      full_name,
      email,
      role,
      status,
      created_at
    ) VALUES (
      new_user_id,
      NULL,
      NULL,
      'Super Administrator',
      admin_email,
      'super_admin',
      'active',
      now()
    );

    RAISE NOTICE 'Super admin user created successfully!';
  ELSE
    RAISE NOTICE 'User with email % already exists, skipping creation.', admin_email;
  END IF;
END $$;
