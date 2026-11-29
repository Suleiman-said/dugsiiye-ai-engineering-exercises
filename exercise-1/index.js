import OpenAI from 'openai';
import readline from 'readline/promises';
import dotenv from 'dotenv'
dotenv.config()

const openai = new OpenAI({ apiKey: process.env.API_KEY,baseURL: "https://openrouter.ai/api/v1" });
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });


const generateStream = async (messages, options = {}) => {
  const stream = await openai.chat.completions.create({
    model: options.model || 'gpt-4o-mini',
    messages: messages,
    max_tokens: options.maxTokens || 500,
    temperature: options.temperature || 0.7,
    stream: true // Enables real-time typing effect
  });

  let fullText = '';

  for await (const chunk of stream) {
    const content = chunk.choices[0]?.delta?.content || '';
    process.stdout.write(content); // Prints each word as it arrives
    fullText += content;
  }

  console.log('\n');
  return fullText;
};

// Main app flow
const runAssistant = async () => {
  // 1. Take user input for a topic
  const topic = await rl.question('Enter a blog post topic: ');

  // Keep track of the conversation history
  const messages = [
    {
      role: 'system',
      content: 'You are a helpful blog writing assistant.'
    },
    {
      role: 'user',
      content: `Write a clear blog post outline about: ${topic}`
    }
  ];

  // 2 & 3. Generate outline using streaming
  console.log('\n--- Blog Post Outline ---\n');
  const outline = await generateStream(messages, {
    temperature: 0.7, // Balanced creativity
    maxTokens: 500
  });
  messages.push({ role: 'assistant', content: outline });

  // 4. Summarize the outline in 2 sentences
  console.log('--- 2-Sentence Summary ---\n');
  messages.push({
    role: 'user',
    content: 'Summarize the outline above in exactly 2 sentences.'
  });
  const summary = await generateStream(messages, {
    temperature: 0.3, // More focused and factual
    maxTokens: 150
  });
  messages.push({ role: 'assistant', content: summary });

  // 5. Answer follow-up questions about the topic
  console.log('--- Ask Follow-up Questions (type "exit" to quit) ---\n');
  while (true) {
    const question = await rl.question('Your question: ');

    if (question.toLowerCase() === 'exit') {
      console.log('Goodbye!');
      break;
    }

    console.log('');
    messages.push({ role: 'user', content: question });
    const answer = await generateStream(messages, {
      temperature: 0.5,
      maxTokens: 300
    });
    messages.push({ role: 'assistant', content: answer });
  }

  rl.close();
};

// Run the application
runAssistant();
