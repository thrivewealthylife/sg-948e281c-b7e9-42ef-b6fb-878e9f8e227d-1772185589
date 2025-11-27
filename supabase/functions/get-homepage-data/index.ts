import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE',
};

// Simple in-memory cache with 30-second TTL
const cache = new Map<string, { data: any; expires: number }>();
const CACHE_TTL = 30000; // 30 seconds

function getCached(key: string) {
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) {
    return cached.data;
  }
  cache.delete(key);
  return null;
}

function setCache(key: string, data: any) {
  cache.set(key, {
    data,
    expires: Date.now() + CACHE_TTL
  });
}

// Cleanup expired cache entries every minute
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of cache.entries()) {
    if (value.expires < now) {
      cache.delete(key);
    }
  }
}, 60000);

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

    // Check cache first
    const cacheKey = `homepage:${user.id}`;
    const cached = getCached(cacheKey);
    if (cached) {
      return new Response(
        JSON.stringify({
          success: true,
          cached: true,
          data: cached
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        }
      );
    }

    // OPTIMIZED: Execute queries in parallel with minimal column selection
    const [
      goalsResult,
      pillarsResult,
      meditationsResult,
      quickFixesResult,
      affirmationsResult,
      gratitudeResult,
      shortsResult,
      streakResult
    ] = await Promise.allSettled([
      // User goals - only needed columns
      supabase
        .from('user_goals')
        .select('primary_focus_pillar_id')
        .eq('user_id', user.id)
        .single(),
      
      // Pillars - only essential data
      supabase
        .from('pillars')
        .select('id, name, icon, description')
        .order('name'),
      
      // Meditations - limit and select only display fields
      supabase
        .from('meditations')
        .select('id, title, category, duration, image_url, audio_url, video_url')
        .eq('is_published', true)
        .limit(5),
      
      // Quick fixes - minimal fields
      supabase
        .from('quick_fixes')
        .select('id, title, duration, image_url, audio_url, video_url, color_gradient')
        .eq('is_published', true)
        .limit(4),
      
      // Affirmations - only what's displayed
      supabase
        .from('affirmations')
        .select('id, content, category, image_url, audio_url')
        .eq('is_published', true)
        .limit(5),
      
      // Gratitude - minimal payload
      supabase
        .from('gratitude_prompts')
        .select('id, prompt, category, image_url, audio_url')
        .eq('is_published', true)
        .limit(5),
      
      // Shorts - only needed fields
      supabase
        .from('shorts')
        .select('id, message, author, image_url, video_url')
        .eq('is_published', true)
        .limit(3),
      
      // Streak calculation - last 30 days only
      supabase
        .from('user_progress')
        .select('completed_at')
        .eq('user_id', user.id)
        .gte('completed_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
        .order('completed_at', { ascending: false })
    ]);

    // Process results with error handling
    const goals = goalsResult.status === 'fulfilled' ? goalsResult.value.data : null;
    const pillars = pillarsResult.status === 'fulfilled' ? (pillarsResult.value.data || []) : [];
    const meditations = meditationsResult.status === 'fulfilled' ? (meditationsResult.value.data || []) : [];
    const quickFixes = quickFixesResult.status === 'fulfilled' ? (quickFixesResult.value.data || []) : [];
    const affirmations = affirmationsResult.status === 'fulfilled' ? (affirmationsResult.value.data || []) : [];
    const gratitude = gratitudeResult.status === 'fulfilled' ? (gratitudeResult.value.data || []) : [];
    const shorts = shortsResult.status === 'fulfilled' ? (shortsResult.value.data || []) : [];
    const progressData = streakResult.status === 'fulfilled' ? (streakResult.value.data || []) : [];

    // OPTIMIZED: Simple streak calculation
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
      : pillars[0] || null;

    // OPTIMIZED: Simple pillar progress calculation
    // We'll do this in a separate lightweight query
    let pillarProgress: any[] = [];
    try {
      const { data: progressCounts } = await supabase
        .from('user_progress')
        .select('practice_id')
        .eq('user_id', user.id)
        .eq('completed', true);

      const completedPracticeIds = new Set((progressCounts || []).map((p: any) => p.practice_id));

      const { data: allPractices } = await supabase
        .from('practices')
        .select('id, pillar_id, pillars!inner(id, name)');

      const practicesByPillar = new Map<string, { total: number; completed: number; name: string }>();
      
      (allPractices || []).forEach((practice: any) => {
        const pillarId = practice.pillar_id;
        const pillarName = practice.pillars?.name || 'Unknown';
        
        if (!practicesByPillar.has(pillarId)) {
          practicesByPillar.set(pillarId, { total: 0, completed: 0, name: pillarName });
        }
        
        const pillarData = practicesByPillar.get(pillarId)!;
        pillarData.total++;
        
        if (completedPracticeIds.has(practice.id)) {
          pillarData.completed++;
        }
      });

      pillarProgress = Array.from(practicesByPillar.entries()).map(([id, data]) => ({
        id,
        pillar_name: data.name,
        total_activities: data.total,
        completed_activities: data.completed,
        progress_percentage: data.total > 0 ? Math.round((data.completed / data.total) * 100) : 0
      }));
    } catch (error) {
      console.error('Error calculating pillar progress:', error);
      pillarProgress = [];
    }

    // OPTIMIZED: Quick AI recommendations (just pick top items)
    const recommendations = [];
    if (affirmations.length > 0) {
      recommendations.push({ ...affirmations[0], type: 'Affirmation' });
    }
    if (gratitude.length > 0) {
      recommendations.push({ ...gratitude[0], type: 'Gratitude' });
    }
    if (meditations.length > 1) {
      recommendations.push({ ...meditations[1], type: 'Meditation' });
    }

    // Prepare response data
    const responseData = {
      userGoals: goals,
      primaryPillar,
      currentStreak: streak,
      pillarProgress,
      todaysMeditations: meditations.slice(0, 3),
      quickResetTools: quickFixes.slice(0, 3),
      aiRecommendations: recommendations,
      dailyShorts: shorts
    };

    // Cache the result
    setCache(cacheKey, responseData);

    // Return all data in one response
    return new Response(
      JSON.stringify({
        success: true,
        cached: false,
        data: responseData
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
