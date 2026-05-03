-- Add a unique constraint to merchant_profiles to prevent duplicate business names for the same user
-- This also allows us to use upsert logic in the signup-bypass edge function
ALTER TABLE public.merchant_profiles 
ADD CONSTRAINT merchant_profiles_user_id_business_name_key UNIQUE (user_id, business_name);