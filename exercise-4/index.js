import OpenAI from 'openai';
import fs from 'fs/promises';
import dotenv from 'dotenv'
dotenv.config()
const openai = new OpenAI({ apiKey: process.env.API_KEY, baseURL: 'https://openrouter.ai/api/v1'  });

// Transcribe audio to text
const speechToText = async (audioFilePath) => {
  const audioFile = await fs.readFile(audioFilePath);

  const response = await openai.audio.transcriptions.create({
    file: new File([audioFile], 'audio.mp3'),
    model: 'gpt-4o-transcribe', // Latest model for best accuracy
    response_format: 'json',
    language: 'en' // Optional: specify language
  });

  return {
    text: response.text,
    language: response.language,
    duration: response.duration
  };
};

// Usage
const transcription = await speechToText('./recording.mp3');
console.log('Transcription:', transcription.text);
console.log('Language:', transcription.language);
console.log('Duration:', transcription.duration, 'seconds');