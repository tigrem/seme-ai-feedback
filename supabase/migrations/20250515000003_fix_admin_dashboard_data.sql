-- Fix for Admin Dashboard data fetching
-- 1. Add 'INCOMPLETE' to merchant_status enum
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 
        FROM pg_type t 
        JOIN pg_enum e ON t.oid = e.enumtypid 
        WHERE t.typname = 'merchant_status' AND e.enumlabel = 'INCOMPLETE'
    ) THEN
        ALTER TYPE public.merchant_status ADD VALUE 'INCOMPLETE';
    END IF;
END $$;

-- 2. Add missing columns to merchant_profiles
ALTER TABLE public.merchant_profiles 
ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- 3. Add email to profiles table for easier access and to fix the column missing error
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS email TEXT;

-- 4. Update existing profiles with their emails from auth.users
UPDATE public.profiles p
SET email = u.email
FROM auth.users u
WHERE p.id = u.id AND (p.email IS NULL OR p.email = '');

-- 5. Update the trigger function to capture email on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, role, email)
  VALUES (
    new.id,
    CASE
      WHEN new.email = 'admin@seme.ai' THEN 'ADMIN'::public.user_role
      ELSE 'MERCHANT'::public.user_role
    END,
    new.email
  )
  ON CONFLICT (id) DO UPDATE 
  SET email = EXCLUDED.email;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. Define the RPC for robust merchant data fetching
-- We drop it first to handle return type changes
DROP FUNCTION IF EXISTS public.get_merchant_details();

CREATE OR REPLACE FUNCTION public.get_merchant_details()
RETURNS TABLE (
    id UUID,
    user_id UUID,
    business_name TEXT,
    email TEXT,
    tin_number TEXT,
    status TEXT,
    license_url TEXT,
    rejection_reason TEXT,
    created_at TIMESTAMPTZ
) AS $$
BEGIN
    -- Check if the caller is an admin
    IF NOT EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE profiles.id = auth.uid() AND (role = 'ADMIN' OR email = 'admin@seme.ai')
    ) THEN
        RAISE EXCEPTION 'Access denied. Admin only.';
    END IF;

    RETURN QUERY
    SELECT 
        mp.id,
        p.id as user_id,
        COALESCE(mp.business_name, 'New Registration') as business_name,
        p.email,
        mp.tin_number,
        COALESCE(mp.status::text, 'INCOMPLETE') as status,
        mp.license_url,
        mp.rejection_reason,
        COALESCE(mp.created_at, p.created_at) as created_at
    FROM 
        public.profiles p
    LEFT JOIN 
        public.merchant_profiles mp ON p.id = mp.user_id
    WHERE 
        p.role = 'MERCHANT'
    ORDER BY 
        COALESCE(mp.created_at, p.created_at) DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;