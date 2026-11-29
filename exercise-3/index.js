import OpenAI from 'openai';
import fs from 'fs/promises';
import dotenv from 'dotenv'
dotenv.config()

const openai = new OpenAI({ apiKey: process.env.API_KEY, baseURL: 'https://openrouter.ai/api/v1' });

// Generate speech from text
const textToSpeech = async (text, voice = 'alloy') => {
  const response = await openai.audio.speech.create({
    model: "gpt-4o-mini-tts",
    voice: voice, // 'alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'
    input: text,
    response_format: 'mp3'
  });

  const buffer = Buffer.from(await response.arrayBuffer());
  return buffer;
};

// Save audio to file
const saveAudio = async (audioBuffer, filename) => {
  await fs.writeFile(filename, audioBuffer);
  console.log(`Audio saved as: ${filename}`);
};

// Usage
const text = "Welcome to our AI-powered application. This is generated speech!";
const audioBuffer = await textToSpeech(text, 'nova');
await saveAudio(audioBuffer, 'openai-speech.mp3');
