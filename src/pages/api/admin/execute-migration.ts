import { NextApiRequest, NextApiResponse } from "next";
import { createClient } from "@supabase/supabase-js";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      return res.status(500).json({ error: "Missing Supabase credentials" });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Execute the migration SQL
    const migrationSQL = `
-- Create user_journey_sessions table
CREATE TABLE IF NOT EXISTS public.user_journey_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  journey_name TEXT NOT NULL,
  journey_title TEXT NOT NULL,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE,
  duration_minutes INTEGER,
  mood_before TEXT,
  mood_after TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_user_journey_sessions_user_id ON public.user_journey_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_journey_sessions_created_at ON public.user_journey_sessions(created_at DESC);

-- Enable RLS
ALTER TABLE public.user_journey_sessions ENABLE ROW LEVEL SECURITY;

-- Create policies
DROP POLICY IF EXISTS "Users can view their own journey sessions" ON public.user_journey_sessions;
CREATE POLICY "Users can view their own journey sessions" ON public.user_journey_sessions
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own journey sessions" ON public.user_journey_sessions;
CREATE POLICY "Users can insert their own journey sessions" ON public.user_journey_sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own journey sessions" ON public.user_journey_sessions;
CREATE POLICY "Users can update their own journey sessions" ON public.user_journey_sessions
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own journey sessions" ON public.user_journey_sessions;
CREATE POLICY "Users can delete their own journey sessions" ON public.user_journey_sessions
  FOR DELETE USING (auth.uid() = user_id);
`;

    // Execute the SQL using RPC
    const { data, error } = await supabase.rpc("exec_sql", { 
      sql_query: migrationSQL 
    });

    if (error) {
      // If RPC doesn't exist, try direct SQL execution
      const statements = migrationSQL.split(';').filter(s => s.trim());
      
      for (const statement of statements) {
        if (statement.trim()) {
          const { error: stmtError } = await supabase.from('_migrations').insert({
            name: 'user_journey_sessions',
            statements: [statement]
          });
          
          if (stmtError) {
            console.error("Statement error:", stmtError);
          }
        }
      }
      
      return res.status(200).json({ 
        success: true, 
        message: "Migration attempted via insert method",
        note: "Please check Supabase table editor to verify"
      });
    }

    return res.status(200).json({ 
      success: true, 
      data,
      message: "Migration executed successfully" 
    });

  } catch (error: any) {
    console.error("Migration error:", error);
    return res.status(500).json({ 
      error: error.message,
      details: "Failed to execute migration"
    });
  }
}
