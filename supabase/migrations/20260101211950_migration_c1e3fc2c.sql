-- Drop existing INSERT policy and recreate it with proper checks
DROP POLICY IF EXISTS "Users can insert their own threads" ON ai_coach_threads;

-- Create a more permissive INSERT policy that allows authenticated users to create threads
CREATE POLICY "Users can insert their own threads" 
ON ai_coach_threads 
FOR INSERT 
TO public 
WITH CHECK (
  auth.uid() IS NOT NULL 
  AND user_id = auth.uid()
);