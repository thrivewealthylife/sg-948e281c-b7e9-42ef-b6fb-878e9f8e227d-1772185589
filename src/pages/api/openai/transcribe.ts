import { NextApiRequest, NextApiResponse } from 'next';
import formidable from 'formidable';
import fs from 'fs';
import OpenAI from 'openai';

// Disable default body parser to handle file upload
export const config = {
  api: {
    bodyParser: false,
  },
};

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const form = formidable({});
    
    const [fields, files] = await form.parse(req);
    const file = files.file?.[0];

    if (!file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const response = await openai.audio.transcriptions.create({
      file: fs.createReadStream(file.filepath),
      model: 'whisper-1',
      language: 'en', // Could be dynamic based on fields
    });

    // Cleanup temp file
    // fs.unlinkSync(file.filepath); // formidable might handle this, but good practice

    return res.status(200).json({ 
      text: response.text,
      language: 'en' // Whisper doesn't always return language in simple response, assume en for now or request verbose_json
    });

  } catch (error) {
    console.error('[Transcription API] Error:', error);
    return res.status(500).json({ error: 'Transcription failed' });
  }
}