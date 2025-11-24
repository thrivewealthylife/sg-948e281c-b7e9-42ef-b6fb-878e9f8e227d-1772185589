-- Create a function that calls the Edge Function when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user_signup()
RETURNS TRIGGER AS $$
DECLARE
  function_url TEXT;
  service_role_key TEXT;
  payload JSONB;
  http_response JSONB;
BEGIN
  -- Get the Supabase project URL and service role key from environment
  function_url := current_setting('app.settings.supabase_url', true) || '/functions/v1/handle-new-user';
  service_role_key := current_setting('app.settings.service_role_key', true);
  
  -- Build the webhook payload
  payload := jsonb_build_object(
    'type', TG_OP,
    'table', TG_TABLE_NAME,
    'schema', TG_TABLE_SCHEMA,
    'record', row_to_json(NEW),
    'old_record', NULL
  );
  
  -- Call the Edge Function asynchronously using pg_net (if available)
  -- If pg_net is not available, we'll use a simpler approach
  BEGIN
    -- Try to use pg_net for async HTTP call
    PERFORM net.http_post(
      url := function_url,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || service_role_key
      ),
      body := payload
    );
  EXCEPTION
    WHEN OTHERS THEN
      -- If pg_net is not available, log the error but don't fail the transaction
      RAISE WARNING 'Could not trigger Edge Function: %', SQLERRM;
  END;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create the trigger on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user_signup();

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION public.handle_new_user_signup() TO service_role;