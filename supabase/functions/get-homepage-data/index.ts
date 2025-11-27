import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE',
};

async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: authHeader },
        },
      }
    );

    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Execute all queries in parallel for maximum speed
    const [
      goalsResult,
      progressResult,
      pillarsResult,
      meditationsResult,
      quickFixesResult,
      affirmationsResult,
      gratitudeResult,
      shortsResult,
      personalizationResult,
      streakResult
    ] = await Promise.allSettled([
      supabase.from('user_goals').select('*').eq('user_id', user.id).single(),
      supabase.from('pillars').select(`
        id,
        name,
        icon,
        description,
        practices (
          id,
          completed:user_progress!inner(completed)
        )
      `),
      supabase.from('pillars').select('*').order('name'),
      supabase.from('meditations').select('*').eq('is_published', true).limit(10),
      supabase.from('quick_fixes').select('*').eq('is_published', true).limit(5),
      supabase.from('affirmations').select('*').eq('is_published', true).limit(10),
      supabase.from('gratitude_prompts').select('*').eq('is_published', true).limit(10),
      supabase.from('shorts').select('*').eq('is_published', true).limit(5),
      supabase.from('user_personalization').select('*').eq('user_id', user.id).single(),
      supabase.from('user_progress').select('completed_at').eq('user_id', user.id).order('completed_at', { ascending: false }).limit(30)
    ]);

    // Process results safely
    const goals = goalsResult.status === 'fulfilled' ? goalsResult.value.data : null;
    const pillars = pillarsResult.status === 'fulfilled' ? (pillarsResult.value.data || []) : [];
    const meditations = meditationsResult.status === 'fulfilled' ? (meditationsResult.value.data || []) : [];
    const quickFixes = quickFixesResult.status === 'fulfilled' ? (quickFixesResult.value.data || []) : [];
    const affirmations = affirmationsResult.status === 'fulfilled' ? (affirmationsResult.value.data || []) : [];
    const gratitude = gratitudeResult.status === 'fulfilled' ? (gratitudeResult.value.data || []) : [];
    const shorts = shortsResult.status === 'fulfilled' ? (shortsResult.value.data || []) : [];
    const personalization = personalizationResult.status === 'fulfilled' ? personalizationResult.value.data : null;
    const progressData = streakResult.status === 'fulfilled' ? (streakResult.value.data || []) : [];

    // Calculate pillar progress
    const pillarProgress = (progressResult.status === 'fulfilled' ? (progressResult.value.data || []) : []).map((pillar: any) => {
      const total = pillar.practices?.length || 0;
      const completed = pillar.practices?.filter((p: any) => p.completed).length || 0;
      return {
        id: pillar.id,
        pillar_name: pillar.name,
        total_activities: total,
        completed_activities: completed,
        progress_percentage: total > 0 ? Math.round((completed / total) * 100) : 0
      };
    });

    // Calculate streak (consecutive days with completed activities)
    let streak = 0;
    if (progressData.length > 0) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const uniqueDays = new Set(
        progressData.map((p: any) => {
          const date = new Date(p.completed_at);
          date.setHours(0, 0, 0, 0);
          return date.getTime();
        })
      );
      
      const sortedDays = Array.from(uniqueDays).sort((a, b) => b - a);
      
      for (let i = 0; i < sortedDays.length; i++) {
        const expectedDay = new Date(today.getTime() - (i * 24 * 60 * 60 * 1000)).getTime();
        if (sortedDays[i] === expectedDay) {
          streak++;
        } else {
          break;
        }
      }
    }

    // Get primary pillar
    const primaryPillar = goals?.primary_focus_pillar_id 
      ? pillars.find((p: any) => String(p.id) === String(goals.primary_focus_pillar_id))
      : null;

    // Personalize content based on user preferences
    const hour = new Date().getHours();
    const timeOfDay = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
    
    // Simple personalization: filter by time of day and user preferences
    const personalizedMeditations = meditations
      .filter((m: any) => !personalization?.excluded_categories?.includes(m.category))
      .slice(0, 3);

    // Create AI recommendations
    const recommendations = [];
    if (affirmations.length > 0) {
      recommendations.push({ ...affirmations[0], type: 'Affirmation' });
    }
    if (gratitude.length > 0) {
      recommendations.push({ ...gratitude[0], type: 'Gratitude' });
    }
    if (personalizedMeditations.length > 1) {
      recommendations.push({ ...personalizedMeditations[1], type: 'Meditation' });
    }

    // Return all data in one response
    return new Response(
      JSON.stringify({
        success: true,
        data: {
          userGoals: goals,
          primaryPillar,
          currentStreak: streak,
          pillarProgress,
          todaysMeditations: personalizedMeditations,
          quickResetTools: quickFixes.slice(0, 3),
          aiRecommendations: recommendations,
          dailyShorts: shorts.slice(0, 3),
          timeOfDay
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Edge function error:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
}

serve(handler);