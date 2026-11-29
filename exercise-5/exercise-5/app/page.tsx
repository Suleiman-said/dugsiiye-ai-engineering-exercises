'use client';

import { useState } from 'react';
import { useChat } from '@ai-sdk/react';

export default function ChatPage() {
  const [input, setInput] = useState('');
  const { messages, sendMessage, status } = useChat();

  const isLoading = status === 'submitted' || status === 'streaming';

  const samplePrompts = [
    'Show me all sci-fi movies',
    'Find users over 25',
    'Get movies with rating above 8.5',
    'Count total movies by genre',
    'Fetch details for The Matrix (1999)',
    'Tell me a dad joke about movies',
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    sendMessage({ text: input });
    setInput('');
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex flex-col items-center p-6">
      <div className="w-full max-w-3xl flex flex-col flex-1">
        <header className="border-b border-gray-800 pb-4 mb-6">
          <h1 className="text-2xl font-bold text-white">AI SDK Multi-Tool Assistant</h1>
          <p className="text-sm text-gray-400">
            MongoDB Compass Chat • OMDb Movie Database • Dad Jokes
          </p>
        </header>

        {/* Quick Sample Prompts */}
        <div className="flex flex-wrap gap-2 mb-6">
          {samplePrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => setInput(prompt)}
              className="text-xs bg-gray-800 hover:bg-gray-700 text-gray-200 px-3 py-1.5 rounded-full transition"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Chat Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto mb-6">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`p-4 rounded-xl ${
                m.role === 'user'
                  ? 'bg-blue-600 text-white ml-12'
                  : 'bg-gray-900 border border-gray-800 mr-12'
              }`}
            >
              <div className="text-xs font-semibold uppercase tracking-wider opacity-70 mb-1">
                {m.role === 'user' ? 'You' : 'AI Assistant'}
              </div>

              {/* Render message parts (AI SDK v5/v6 UIMessage format) */}
              {m.parts.map((part, index) => {
                if (part.type === 'text') {
                  return (
                    <div key={index} className="whitespace-pre-wrap text-sm leading-relaxed mt-1">
                      {part.text}
                    </div>
                  );
                }

                if (part.type.startsWith('tool-')) {
                  return (
                    <div
                      key={index}
                      className="text-xs bg-gray-800 text-emerald-400 px-2.5 py-1 rounded my-1 inline-block mr-2"
                    >
                      Used tool: {part.type.replace('tool-', '')}
                    </div>
                  );
                }

                return null;
              })}
            </div>
          ))}

          {isLoading && <div className="text-sm text-gray-400 animate-pulse">Thinking...</div>}
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about movies, database users, or a dad joke..."
            className="flex-1 bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 px-6 py-3 rounded-lg text-sm font-medium transition"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
