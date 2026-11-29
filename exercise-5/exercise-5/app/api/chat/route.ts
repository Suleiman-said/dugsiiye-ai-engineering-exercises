import { openai } from '@ai-sdk/openai';
import { streamText, convertToModelMessages, stepCountIs } from 'ai';
import { databaseChatTool, movieDatabaseTool, dadJokesTool } from '@/lib/tools';

export async function POST(req: Request) {
  const { messages } = await req.json();

  const result = streamText({
    model: openai('gpt-4o-mini'),
    system: `You are an intelligent AI assistant equipped with three tools:
1. databaseChatTool: Query local MongoDB collections (movies, users, reviews) for natural language database questions.
2. movieDatabaseTool: Search OMDb API for movie details (plot, cast, ratings, poster, runtime), partial title searches, and recommendations.
3. dadJokesTool: Tell random or topic-based dad jokes.

Always format responses clearly. If a user asks for movie recommendations by genre/year, check cached movies or search OMDb with partialSearch=true and then fetch details for top matches.`,
    messages: await convertToModelMessages(messages),
    tools: {
      queryDatabase: databaseChatTool,
      searchOMDbMovie: movieDatabaseTool,
      getDadJoke: dadJokesTool,
    },
    stopWhen: stepCountIs(5),
  });

  return result.toUIMessageStreamResponse();
}
