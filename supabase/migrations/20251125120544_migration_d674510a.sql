-- Add a more flexible constraint that allows temporary emails
ALTER TABLE public.profiles
ADD CONSTRAINT profiles_email_valid 
CHECK (email IS NOT NULL AND length(email) > 0);