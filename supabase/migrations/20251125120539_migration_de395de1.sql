-- Drop the overly strict email constraint that's causing the issue
ALTER TABLE public.profiles 
DROP CONSTRAINT IF EXISTS profiles_email_not_null;