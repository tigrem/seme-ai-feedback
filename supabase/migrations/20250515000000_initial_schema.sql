-- Create custom types
CREATE TYPE public.user_role AS ENUM ('ADMIN', 'MERCHANT');
CREATE TYPE public.merchant_status AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');

-- Create profiles table (User table equivalent)
CREATE TABLE public.profiles (
    id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
    role public.user_role NOT NULL DEFAULT 'MERCHANT',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create MerchantProfile table
CREATE TABLE public.merchant_profiles (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL UNIQUE,
    business_name TEXT NOT NULL,
    status public.merchant_status NOT NULL DEFAULT 'PENDING',
    license_url TEXT,
    tin_number TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create Feedback table
CREATE TABLE public.feedback (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    merchant_id UUID REFERENCES public.merchant_profiles(id) ON DELETE CASCADE NOT NULL,
    text_content TEXT NOT NULL,
    translation TEXT,
    sentiment TEXT,
    urgency_score INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchant_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

-- Policies for profiles
CREATE POLICY "Public profiles are viewable by everyone." ON public.profiles
    FOR SELECT USING (true);

CREATE POLICY "Users can update their own profile." ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

-- Policies for merchant_profiles
CREATE POLICY "Merchant profiles are viewable by everyone." ON public.merchant_profiles
    FOR SELECT USING (true);

CREATE POLICY "Merchants can insert their own profile." ON public.merchant_profiles
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Merchants can update their own profile." ON public.merchant_profiles
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Admins can update any merchant profile." ON public.merchant_profiles
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role = 'ADMIN'
        )
    );

-- Policies for feedback
CREATE POLICY "Feedback is viewable by the merchant and admins." ON public.feedback
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.merchant_profiles
            WHERE id = merchant_id AND user_id = auth.uid()
        )
        OR
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role = 'ADMIN'
        )
    );

CREATE POLICY "Anyone can insert feedback." ON public.feedback
    FOR INSERT WITH CHECK (true);

-- Function to handle new user signup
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

-- Trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Storage setup for license documents
-- Note: Bucket creation usually happens via API or Console, but we can document the intent.
-- We'll assume a bucket named 'licenses' exists.