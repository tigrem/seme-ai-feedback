-- Add unique constraint to merchant_profiles(user_id) if not exists
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'merchant_profiles_user_id_key'
    ) THEN
        ALTER TABLE public.merchant_profiles 
        ADD CONSTRAINT merchant_profiles_user_id_key UNIQUE (user_id);
    END IF;
END $$;

-- Update handle_new_user function to be idempotent
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, role)
  VALUES (
    new.id,
    CASE
      WHEN new.email = 'admin@seme.ai' THEN 'ADMIN'::public.user_role
      ELSE 'MERCHANT'::public.user_role
    END
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;