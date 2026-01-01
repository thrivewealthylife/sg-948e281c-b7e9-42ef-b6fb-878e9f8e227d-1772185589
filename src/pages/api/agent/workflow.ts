import type { NextApiRequest, NextApiResponse } from "next";
import { z } from "zod";
import { runWorkflow } from "@/services/twlAgentWorkflow";

const BodySchema = z.object({
  text: z.string().min(1),
  userId: z.string().optional(),
  userName: z.string().optional(),
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const parsed = BodySchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid request body",
        details: parsed.error.errors,
      });
    }

    const { text } = parsed.data;

    const result = await runWorkflow({ input_as_text: text });

    const category =
      typeof (result as any).output_parsed?.category === "string"
        ? (result as any).output_parsed.category
        : undefined;

    const reasoning =
      typeof (result as any).output_parsed?.reasoning === "string"
        ? (result as any).output_parsed.reasoning
        : undefined;

    const textOutput =
      typeof (result as any).output_text === "string"
        ? (result as any).output_text
        : JSON.stringify(result);

    return res.status(200).json({
      category,
      reasoning,
      text: textOutput,
    });
  } catch (error: any) {
    console.error("Workflow error:", error);
    return res.status(500).json({
      error: "Failed to process workflow",
      details: error?.message ?? "Unknown error",
    });
  }
}