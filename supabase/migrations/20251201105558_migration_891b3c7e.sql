-- Drop existing policies first
DROP POLICY IF EXISTS "Users can view their own journey sessions" ON public.user_journey_sessions;
DROP POLICY IF EXISTS "Users can insert their own journey sessions" ON public.user_journey_sessions;
DROP POLICY IF EXISTS "Users can update their own journey sessions" ON public.user_journey_sessions;
DROP POLICY IF EXISTS "Users can delete their own journey sessions" ON public.user_journey_sessions;

-- Now create fresh policies
CREATE POLICY "Users can view their own journey sessions" 
  ON public.user_journey_sessions 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own journey sessions" 
  ON public.user_journey_sessions 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own journey sessions" 
  ON public.user_journey_sessions 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own journey sessions" 
  ON public.user_journey_sessions 
  FOR DELETE 
  USING (auth.uid() = user_id);