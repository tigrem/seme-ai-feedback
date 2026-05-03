-- Allow admins to delete merchant profiles
CREATE POLICY "Admins can delete any merchant profile." ON public.merchant_profiles
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role = 'ADMIN'
        )
    );

-- Allow admins to delete any feedback (though cascade handles it, explicit delete is good)
CREATE POLICY "Admins can delete any feedback." ON public.feedback
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role = 'ADMIN'
        )
    );