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

  let tempFilePath: string | undefined;

  try {
    console.log('[Transcribe API] Parsing form data...');
    const form = formidable({});
    
    const [fields, files] = await form.parse(req);
    console.log('[Transcribe API] Form parsed. Files:', Object.keys(files));
    
    const file = files.file?.[0];

    if (!file) {
      console.error('[Transcribe API] No file in request');
      return res.status(400).json({ error: 'No file provided' });
    }

    console.log('[Transcribe API] File received:', {
      size: file.size,
      mimetype: file.mimetype,
      originalFilename: file.originalFilename,
      filepath: file.filepath
    });

    // Check file size
    if (file.size < 100) {
      console.warn('[Transcribe API] File too small:', file.size);
      return res.status(400).json({ error: 'Audio file too small or empty' });
    }

    // Validate MIME type
    const validMimeTypes = [
      'audio/webm',
      'audio/wav',
      'audio/mp3',
      'audio/mpeg',
      'audio/ogg',
      'audio/flac',
      'audio/m4a',
      'audio/mp4'
    ];

    if (file.mimetype && !validMimeTypes.includes(file.mimetype)) {
      console.warn('[Transcribe API] Invalid MIME type:', file.mimetype);
      return res.status(400).json({ 
        error: 'Invalid audio format',
        received: file.mimetype,
        supported: validMimeTypes
      });
    }

    tempFilePath = file.filepath;

    console.log('[Transcribe API] Sending to OpenAI Whisper...');
    
    // Create read stream with proper options
    const fileStream = fs.createReadStream(file.filepath);
    
    const response = await openai.audio.transcriptions.create({
      file: fileStream,
      model: 'whisper-1',
      language: 'en',
      response_format: 'json'
    });

    console.log('[Transcribe API] OpenAI response:', response.text ? `Text received (${response.text.length} chars)` : 'No text');

    // Cleanup temp file
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
      console.log('[Transcribe API] Temp file cleaned up');
    }

    // Check if transcription is empty
    if (!response.text || response.text.trim().length === 0) {
      console.warn('[Transcribe API] Empty transcription result');
      return res.status(200).json({ 
        text: '',
        language: 'en',
        empty: true
      });
    }

    return res.status(200).json({ 
      text: response.text,
      language: 'en'
    });

  } catch (error) {
    console.error('[Transcribe API] Error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      error: error
    });

    // Cleanup temp file on error
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      try {
        fs.unlinkSync(tempFilePath);
        console.log('[Transcribe API] Temp file cleaned up after error');
      } catch (cleanupError) {
        console.error('[Transcribe API] Failed to cleanup temp file:', cleanupError);
      }
    }

    return res.status(500).json({ 
      error: 'Transcription failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}