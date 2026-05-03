-- Create storage bucket for licenses if not exists
INSERT INTO storage.buckets (id, name, public)
VALUES ('licenses', 'licenses', true) -- Set to true for easier initial testing, but policies will control access
ON CONFLICT (id) DO NOTHING;

-- Storage Policies

-- 1. Allow authenticated users to upload to their own folder
CREATE POLICY "Merchants can upload their own licenses"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'licenses' AND 
    (storage.foldername(name))[1] = auth.uid()::text
);

-- 2. Allow merchants to view their own licenses
CREATE POLICY "Merchants can view their own licenses"
ON storage.objects FOR SELECT TO authenticated
USING (
    bucket_id = 'licenses' AND 
    (storage.foldername(name))[1] = auth.uid()::text
);

-- 3. Allow admins to view all licenses
CREATE POLICY "Admins can view all licenses"
ON storage.objects FOR SELECT TO authenticated
USING (
    bucket_id = 'licenses' AND (
      EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'ADMIN'
      )
    )
);

-- 4. Allow admins to manage (delete/update) all licenses
CREATE POLICY "Admins can manage all licenses"
ON storage.objects FOR ALL TO authenticated
USING (
    bucket_id = 'licenses' AND (
      EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'ADMIN'
      )
    )
);