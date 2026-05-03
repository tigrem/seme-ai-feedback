-- Drop the unique constraint on user_id to allow multiple businesses per merchant
ALTER TABLE public.merchant_profiles 
DROP CONSTRAINT IF EXISTS merchant_profiles_user_id_key;

-- Ensure rejection_reason exists (it should, but just in case)
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'merchant_profiles' AND column_name = 'rejection_reason'
    ) THEN
        ALTER TABLE public.merchant_profiles ADD COLUMN rejection_reason TEXT;
    END IF;
END $$;

-- Update merchant_status enum if needed (it already has REJECTED)
-- ALTER TYPE public.merchant_status ADD VALUE IF NOT EXISTS 'INCOMPLETE';
-- Note: INCOMPLETE was seen in list_tables, so it might have been added in a previous migration.
-- Let's double check the enum values.