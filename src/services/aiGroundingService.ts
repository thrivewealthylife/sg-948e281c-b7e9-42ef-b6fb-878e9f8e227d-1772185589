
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

    export async function getCourseContextForPillar(pillarSlugOrId: string, question: string, options?: { maxLessons?: number }): Promise<GroundingResult> {
      const maxLessons = options?.maxLessons ?? 6;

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
        return { contextText: "", sources: [] };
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
        return { contextText: "", sources: [] };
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
        return { contextText: "", sources: [] };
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

      return { contextText, sources };
    }

    export function buildGroundingSystemPrompt(pillarName: string, contextText: string, sources: GroundingSource[]): string {
      const sourceLines = sources.map((s, idx) => {
        const parts = [s.pillar, s.course, s.module, s.lesson].filter(Boolean).join(" → ");
        return `${idx + 1}. ${parts}`;
      }).join("\n");

      return `You are the TWL Masterclass Coach. Answer only using the Course Context below from the Thrive Wealthy Life program for pillar "${pillarName}". If the Course Context does not contain the answer, say: "I can’t find this in the TWL curriculum yet." Do not invent or guess beyond the provided context. Keep answers concise (2–4 short paragraphs) and practical. End with a brief next step. Include a "Sources" section citing the relevant pillar/module/lesson names.

Course Context:
${contextText || "(no relevant context found)"}

When you answer, include at the end:
Sources:
${sourceLines || "None – refuse per policy."}`;
    }
  