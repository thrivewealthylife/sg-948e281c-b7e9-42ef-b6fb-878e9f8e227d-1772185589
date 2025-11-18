
import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { eventName, payload, userId, email } = req.body;

  if (!eventName || !payload) {
    return res.status(400).json({ error: "Missing eventName or payload" });
  }

  const ninjaPipeApiKey = process.env.NINJAPIPE_API_KEY;

  if (!ninjaPipeApiKey) {
    console.warn("[NinjaPipe] NINJAPIPE_API_KEY is not set. Skipping event tracking.");
    // Return a success response to not break the frontend flow
    return res.status(200).json({ message: "Event received, but CRM tracking is disabled." });
  }

  try {
    const response = await fetch("https://api.ninjapipe.com/v1/events", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${ninjaPipeApiKey}`,
      },
      body: JSON.stringify({
        event: eventName,
        data: payload,
        user: {
          id: userId,
          email: email,
        },
        source: "ThriveWealthyLifeApp",
        timestamp: new Date().toISOString(),
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("[NinjaPipe] Failed to track event:", errorData);
      return res.status(response.status).json({ error: "Failed to send event to CRM" });
    }

    const responseData = await response.json();
    return res.status(200).json(responseData);
  } catch (error) {
    console.error("[NinjaPipe] Internal error tracking event:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
}
