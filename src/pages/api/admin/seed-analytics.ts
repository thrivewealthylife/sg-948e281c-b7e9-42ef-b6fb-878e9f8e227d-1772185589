import type { NextApiRequest, NextApiResponse } from "next";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

interface SeedOptions {
  eventCount?: number;
  daysBack?: number;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    // Verify admin access
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const token = authHeader.substring(7);
    const {
      data: { user },
      error: authError
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return res.status(401).json({ error: "Invalid token" });
    }

    // Check if user is admin
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin" && profile?.role !== "super_admin") {
      return res.status(403).json({ error: "Admin access required" });
    }

    const options: SeedOptions = req.body;
    const eventCount = options.eventCount || 500;
    const daysBack = options.daysBack || 30;

    // Get all content IDs
    const [meditationsRes, affirmationsRes, gratitudeRes, visualizationsRes] = await Promise.all([
      supabase.from("meditation_library").select("id").eq("is_active", true).limit(50),
      supabase.from("affirmation_library").select("id").eq("is_active", true).limit(50),
      supabase.from("gratitude_library").select("id").eq("is_active", true).limit(50),
      supabase.from("visualization_library").select("id").eq("is_active", true).limit(50)
    ]);

    const contentPool = [
      ...(meditationsRes.data || []).map(m => ({ id: m.id, type: 'meditation' as const })),
      ...(affirmationsRes.data || []).map(a => ({ id: a.id, type: 'affirmation' as const })),
      ...(gratitudeRes.data || []).map(g => ({ id: g.id, type: 'gratitude' as const })),
      ...(visualizationsRes.data || []).map(v => ({ id: v.id, type: 'visualization' as const }))
    ];

    if (contentPool.length === 0) {
      return res.status(400).json({ 
        error: "No content found. Please create some content first." 
      });
    }

    // Language distribution (realistic)
    const languages = ['en', 'fr', 'es', 'ar'];
    const languageWeights = [0.60, 0.25, 0.10, 0.05]; // 60% EN, 25% FR, 10% ES, 5% AR

    // Event types with realistic distribution
    const eventTypes = ['view', 'play', 'complete', 'favorite', 'skip'];
    const eventWeights = [1.0, 0.6, 0.4, 0.15, 0.1];

    // Generate events
    const events = [];
    const now = new Date();

    for (let i = 0; i < eventCount; i++) {
      // Random content
      const content = contentPool[Math.floor(Math.random() * contentPool.length)];
      
      // Random timestamp within last N days
      const daysAgo = Math.random() * daysBack;
      const timestamp = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
      
      // Weighted random language
      const langRand = Math.random();
      let langIndex = 0;
      let cumWeight = 0;
      for (let j = 0; j < languageWeights.length; j++) {
        cumWeight += languageWeights[j];
        if (langRand <= cumWeight) {
          langIndex = j;
          break;
        }
      }
      const language = languages[langIndex];

      // Weighted random event type
      const eventRand = Math.random();
      let eventIndex = 0;
      let cumEventWeight = 0;
      for (let j = 0; j < eventWeights.length; j++) {
        cumEventWeight += eventWeights[j];
        if (eventRand <= cumEventWeight) {
          eventIndex = j;
          break;
        }
      }
      const eventType = eventTypes[eventIndex];

      // Realistic duration and completion for play/complete events
      let duration = null;
      let completion = null;
      
      if (eventType === 'play' || eventType === 'complete') {
        // Duration between 1-20 minutes
        duration = Math.floor(Math.random() * 1200) + 60;
        
        if (eventType === 'complete') {
          // Complete events have 85-100% completion
          completion = 0.85 + Math.random() * 0.15;
        } else {
          // Play events have 20-85% completion
          completion = 0.20 + Math.random() * 0.65;
        }
      }

      events.push({
        content_id: content.id,
        content_type: content.type,
        user_id: user.id, // Use admin user for test data
        event_type: eventType,
        language: language,
        duration_seconds: duration,
        completion_percentage: completion,
        metadata: {
          test_data: true,
          generated_at: new Date().toISOString()
        },
        created_at: timestamp.toISOString()
      });
    }

    // Insert events in batches of 100
    const batchSize = 100;
    let inserted = 0;
    
    for (let i = 0; i < events.length; i += batchSize) {
      const batch = events.slice(i, i + batchSize);
      const { error: insertError } = await supabase
        .from("content_analytics")
        .insert(batch);
      
      if (insertError) {
        console.error("Batch insert error:", insertError);
        // Continue with other batches
      } else {
        inserted += batch.length;
      }
    }

    // Update performance summaries for affected content
    const uniqueContent = [...new Set(events.map(e => `${e.content_id}:${e.content_type}`))];
    
    for (const contentKey of uniqueContent) {
      const [contentId, contentType] = contentKey.split(':');
      
      // Aggregate stats for this content
      const { data: analytics } = await supabase
        .from("content_analytics")
        .select("event_type, language, completion_percentage")
        .eq("content_id", contentId)
        .eq("content_type", contentType);

      if (analytics && analytics.length > 0) {
        const views = analytics.filter(a => a.event_type === 'view').length;
        const plays = analytics.filter(a => a.event_type === 'play').length;
        const completions = analytics.filter(a => a.event_type === 'complete').length;
        const favorites = analytics.filter(a => a.event_type === 'favorite').length;
        const unfavorites = analytics.filter(a => a.event_type === 'unfavorite').length;

        const completionPercentages = analytics
          .filter(a => a.completion_percentage !== null)
          .map(a => a.completion_percentage as number);
        const avgCompletion = completionPercentages.length > 0
          ? completionPercentages.reduce((sum, pct) => sum + pct, 0) / completionPercentages.length
          : 0;

        const viewsByLanguage: Record<string, number> = {};
        analytics.forEach(a => {
          const lang = a.language || 'en';
          viewsByLanguage[lang] = (viewsByLanguage[lang] || 0) + 1;
        });

        await supabase
          .from("content_performance_summary")
          .upsert({
            content_id: contentId,
            content_type: contentType,
            total_views: views,
            total_plays: plays,
            total_completions: completions,
            total_favorites: Math.max(0, favorites - unfavorites),
            avg_completion_percentage: Math.round(avgCompletion * 100) / 100,
            views_by_language: viewsByLanguage,
            last_updated: new Date().toISOString()
          }, {
            onConflict: 'content_id,content_type'
          });
      }
    }

    return res.status(200).json({
      success: true,
      message: `Successfully generated ${inserted} analytics events`,
      stats: {
        events_generated: inserted,
        content_items: uniqueContent.length,
        date_range: `${daysBack} days back`,
        languages: languages.join(', ')
      }
    });
  } catch (error) {
    console.error("Seed analytics error:", error);
    return res.status(500).json({
      error: "Failed to generate test data",
      details: error instanceof Error ? error.message : "Unknown error"
    });
  }
}