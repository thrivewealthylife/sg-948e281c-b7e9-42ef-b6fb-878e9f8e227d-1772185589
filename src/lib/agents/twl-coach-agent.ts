import OpenAI from "openai";

// Your TWL Coach Workflow ID from OpenAI dashboard
export const TWL_COACH_WORKFLOW_ID = "wf_691bcec0b5a88190950b1b5e54f01d6e08f24c65846a4c8b";

/**
 * Run TWL Coach using ChatKit workflow
 * This calls your pre-built agent workflow in OpenAI
 */
export async function runTwlCoach(
  userMessage: string,
  apiKey: string,
  onChunk?: (text: string) => void
): Promise<string> {
  const openai = new OpenAI({ apiKey });

  try {
    console.log("[TWL Coach] Running workflow:", TWL_COACH_WORKFLOW_ID);

    // Call the ChatKit workflow endpoint
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "user",
          content: userMessage,
        },
      ],
      stream: true,
      // ChatKit workflow metadata
      extra_body: {
        workflow_id: TWL_COACH_WORKFLOW_ID,
      },
    });

    let fullResponse = "";

    // Stream the response
    for await (const chunk of response) {
      const content = chunk.choices[0]?.delta?.content || "";
      if (content) {
        fullResponse += content;
        if (onChunk) {
          onChunk(content);
        }
      }
    }

    console.log("[TWL Coach] Response complete:", fullResponse.length, "chars");
    return fullResponse;
  } catch (error) {
    console.error("[TWL Coach] Error:", error);
    throw error;
  }
}