import { supabase } from "@/integrations/supabase/client";

export interface GroundingSource {
  pillar: string;
  course?: string | null;
  module?: string | null;
  lesson?: string | null;
}

export interface GroundingResult {
  contextText: string;
  sources: GroundingSource[];
  relevanceScore: number;
  shouldUseGrounding: boolean;
}

function normalizeText(t: string | null | undefined, max = 1200): string {
  if (!t) return "";
  const cleaned = t.replace(/\s+/g, " ").trim();
  return cleaned.length > max ? cleaned.slice(0, max) + "…" : cleaned;
}

function scoreRelevance(text: string, question: string): number {
  const q = question.toLowerCase();
  const words = q.split(/\W+/).filter(Boolean).slice(0, 10);
  const t = text.toLowerCase();
  let score = 0;
  for (const w of words) {
    if (w.length < 3) continue;
    if (t.includes(w)) score += 1;
  }
  return score;
}

/**
 * Determines if the question requires course-specific content or general coaching
 */
function shouldGroundToCourse(question: string, pillarSlug: string): boolean {
  const lower = question.toLowerCase();
  
  // Questions that require course content
  const courseIndicators = [
    /what (is|are|does) the/i,
    /explain/i,
    /teach me/i,
    /lesson/i,
    /module/i,
    /course/i,
    /according to/i,
    /in (the|this) (program|course|curriculum)/i
  ];
  
  // Questions that don't need course content
  const generalIndicators = [
    /how (do|can) i feel/i,
    /i (feel|am|want|need)/i,
    /help me with/i,
    /struggling/i,
    /stuck/i,
    /what should i do/i,
    /give me (advice|support|guidance)/i
  ];
  
  // Check for course-specific indicators
  for (const pattern of courseIndicators) {
    if (pattern.test(lower)) return true;
  }
  
  // Check for general coaching indicators
  for (const pattern of generalIndicators) {
    if (pattern.test(lower)) return false;
  }
  
  // Default: use grounding if pillar is specified
  return !!pillarSlug;
}

export async function getCourseContextForPillar(
  pillarSlugOrId: string, 
  question: string, 
  options?: { maxLessons?: number; enforceGrounding?: boolean }
): Promise<GroundingResult> {
  const maxLessons = options?.maxLessons ?? 6;
  const shouldGround = options?.enforceGrounding ?? shouldGroundToCourse(question, pillarSlugOrId);

  if (!shouldGround) {
    return {
      contextText: "",
      sources: [],
      relevanceScore: 0,
      shouldUseGrounding: false
    };
  }

  // Resolve pillar (by slug or id)
  const { data: pillar, error: pillarErr } = await supabase
    .from("pillars")
    .select("*")
    .or(`id.eq.${pillarSlugOrId},slug.eq.${pillarSlugOrId}`)
    .maybeSingle();

  if (pillarErr) {
    console.error("[aiGroundingService] Pillar fetch error:", pillarErr);
  }
  if (!pillar) {
    return {
      contextText: "",
      sources: [],
      relevanceScore: 0,
      shouldUseGrounding: false
    };
  }

  // Find published course for pillar
  const { data: course, error: courseErr } = await supabase
    .from("courses")
    .select("*")
    .eq("pillar_id", pillar.id)
    .eq("is_published", true)
    .maybeSingle();

  if (courseErr) {
    console.error("[aiGroundingService] Course fetch error:", courseErr);
  }
  if (!course) {
    return {
      contextText: "",
      sources: [],
      relevanceScore: 0,
      shouldUseGrounding: false
    };
  }

  // Fetch modules and lessons
  const { data: modules, error: modulesErr } = await supabase
    .from("course_modules")
    .select("id,title,order_index")
    .eq("course_id", course.id)
    .order("order_index", { ascending: true });

  if (modulesErr) {
    console.error("[aiGroundingService] Module fetch error:", modulesErr);
  }

  const moduleIds = (modules || []).map((m) => m.id);
  if (moduleIds.length === 0) {
    return {
      contextText: "",
      sources: [],
      relevanceScore: 0,
      shouldUseGrounding: false
    };
  }

  const { data: lessons, error: lessonsErr } = await supabase
    .from("course_lessons")
    .select("id,title,description,content,module_id,order_index")
    .in("module_id", moduleIds)
    .order("order_index", { ascending: true });

  if (lessonsErr) {
    console.error("[aiGroundingService] Lesson fetch error:", lessonsErr);
  }

  const lessonItems = (lessons || []).map((l) => {
    const moduleTitle = modules?.find((m) => m.id === l.module_id)?.title || null;
    const textBlob = normalizeText(`${l.title || ""}. ${l.description || ""}. ${l.content || ""}`, 2400);
    const relevance = scoreRelevance(textBlob, question);
    return {
      id: l.id,
      title: l.title,
      moduleTitle,
      textBlob,
      relevance,
    };
  });

  // Pick top-k by relevance; if all relevance 0, fall back to first lessons
  let selected = lessonItems
    .slice()
    .sort((a, b) => b.relevance - a.relevance)
    .slice(0, maxLessons);

  const avgRelevance = selected.reduce((sum, s) => sum + s.relevance, 0) / selected.length;

  if (selected.every((s) => s.relevance === 0)) {
    selected = lessonItems.slice(0, Math.min(maxLessons, lessonItems.length));
  }

  const blocks: string[] = [];
  const sources: GroundingSource[] = [];

  for (const s of selected) {
    blocks.push(
      `Lesson: ${s.title}${s.moduleTitle ? `  (Module: ${s.moduleTitle})` : ""}\nSummary:\n${s.textBlob}`
    );
    sources.push({
      pillar: pillar.name || pillar.slug || "Unknown Pillar",
      course: course.title,
      module: s.moduleTitle,
      lesson: s.title || null,
    });
  }

  const contextText = blocks.join("\n\n---\n\n");

  return {
    contextText,
    sources,
    relevanceScore: avgRelevance,
    shouldUseGrounding: true
  };
}

export function buildGroundingSystemPrompt(
  pillarName: string, 
  contextText: string, 
  sources: GroundingSource[], 
  options?: { allowGeneralCoaching?: boolean }
): string {
  const sourceLines = sources.map((s, idx) => {
    const parts = [s.pillar, s.course, s.module, s.lesson].filter(Boolean).join(" → ");
    return `${idx + 1}. ${parts}`;
  }).join("\n");

  if (!contextText || contextText.trim().length === 0) {
    if (options?.allowGeneralCoaching) {
      return `You are the TWL Coach for the "${pillarName}" pillar. While there's no specific curriculum content available yet for this query, you can provide general coaching wisdom aligned with the Thrive Wealthy Life philosophy. Focus on practical guidance, encouragement, and actionable steps. Keep responses concise (2-4 paragraphs) and end with a clear next step.`;
    }
    
    return `You are the TWL Coach for the "${pillarName}" pillar. I don't have curriculum content available to answer this specific question yet. Let the user know: "I don't have course material on this specific topic yet, but I'm here to support your journey. Would you like to explore related areas, or shall we focus on your current practices?"`;
  }

  return `You are the TWL Masterclass Coach for the "${pillarName}" pillar. Answer using the Course Context below from the Thrive Wealthy Life program. 

**Response Guidelines:**
- When course content is highly relevant: Ground your answer in the provided context and cite sources
- When content is partially relevant: Use it as foundation but adapt to their specific situation
- When it's a personal/emotional question: Blend course principles with empathetic coaching
- Keep answers concise (2-4 short paragraphs) and actionable
- End with a brief next step or reflective question
- Include a "Sources" section citing the relevant pillar/module/lesson names

Course Context:
${contextText}

Sources Available:
${sourceLines}`;
}