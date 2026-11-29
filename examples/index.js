import OpenAI from 'openai'
import dotenv from 'dotenv'
dotenv.config()

// Streaming text generation

// const openai = new OpenAI({
//     apiKey: process.env.API_KEY,
//     baseURL: "https://openrouter.ai/api/v1"
// })
// const streamText = async (prompt) => {
//     const stram = await openai.chat.completions.create({
//         model: 'gpt-4',
//         messages: [{role: 'user',content: prompt}],
//         max_tokens: 300,
//         stream: true
//     })
//     let fullResponse = ''
//     for await (const chunk of stram){
//         const content = chunk.choices[0]?.delta?.content || '';
//         if(content){
//             process.stdout.write(content)
//             fullResponse += content
//         }
//     }
//     console.log('\\n---Stream Complete----')
//     return fullResponse;
// }
// const result = await streamText("waa maxay javascript")

// Text summarization

// const openai = new OpenAI({
//     apiKey: process.env.API_KEY,
//     baseURL: "https://openrouter.ai/api/v1"
// })
// const summarizeText = async (text, length = 'short') => {
//     const lengthInstructions = {
//         short: 'in 2-3 sentences',
//         medium: 'in 1-2 paragraphs',
//         long: 'in 3-4 paragraphs'
//     }
//     const response = await openai.chat.completions.create({
//         model: 'gpt-4',
//         messages: [{role: 'user', content: `Please summarize this text ${lengthInstructions[length]}: \\n\\n ${text}`}],
//     })
//     return response.choices[0].message.content
// }
// const longArticle = `
// Artificial intelligence has transformed the way we interact with technology Artificial intelligence shifts human-computer interaction from rigid, manual commands to natural, context-aware conversations and automation. Instead of clicking through menus or writing step-by-step instructions, people can state goals using text, voice, or images and let AI systems plan, draft, and execute tasks.

// Key Shifts in Interaction

// • Natural Language & Voice: Assistants and chat interfaces understand context, follow-ups, and everyday speech rather than relying strictly on fixed keywords or rigid commands.
// • Content & Code Creation: Generative tools produce drafts, images, audio, video, and code from simple prompts, speeding up early-stage work.
// • Personalization & Prediction: Platforms tailor feeds, shopping suggestions, navigation routes, and spam filters using patterns learned from data.
// • Task Automation & Agents: AI systems can handle multi-step workflows, analyze large datasets quickly, and assist across coding, customer support, and research.
// • Healthcare & Physical Systems: AI supports medical image screening and helps power robotics and driver-assistance or autonomous navigation systems.

// Trade-offs & Challenges

// • Accuracy & Reliability: Generative models predict likely outputs rather than looking up guaranteed facts, so they can sound convincing while being wrong.
// • Privacy, Bias & Governance: Systems raise concerns around data privacy, algorithmic bias, accountability for mistakes, energy use, and copyright or job shifts.
// `
// const summary = await summarizeText(longArticle, 'long')
// console.log("Summary:", summary)

//Question and answering system

// const openai = new OpenAI({
//     apiKey: process.env.API_KEY,
//     baseURL: "https://openrouter.ai/api/v1"
// })

// const answerQuestion = async (context, question) => {
//     const response = await openai.chat.completions.create({
//       model: 'gpt-4',
//       messages: [
//         {
//           role: 'system',
//           content: 'You are a helpful assistant that answers questions based on the provided context. If the answer is not in the context, say so.'
//         },
//         {
//           role: 'user',
//           content: `Context: ${context}\\n\\nQuestion: ${question}`
//         }
//       ],
//       max_tokens: 200
//     });
  
//     return response.choices[0].message.content;
//   };
  
//   const context = `
//   JavaScript is a programming language that enables interactive web pages.
//   It was created by Brendan Eich in 1995. JavaScript is used for both
//   frontend and backend development with Node.js.
//   `;

//   const answer = await answerQuestion(context, "what are the uses of javascript?");
//   console.log("Answer:", answer)

// image generation

// import fs from 'fs/promises';


// const openai = new OpenAI({
//     apiKey: process.env.API_KEY,
//     baseURL: "https://openrouter.ai/api/v1"
// });

// const generateImage = async (prompt) => {
//     const response = await openai.images.generate({
//         model: 'openai/gpt-image-2.5-sunburst',
//         prompt: prompt,
//         size: '1024x1024',
//         quality: 'high'
//     });

//     const imageData = response.data[0];

//     return {
//         b64: imageData.b64_json,
//         url: imageData.url,
//         revisedPrompt: imageData.revised_prompt ?? prompt
//     };
// };

// const saveImage = async (imageResult, filename) => {
//     let buffer;

//     if (imageResult.b64) {
//         // Handle base64 output (default for gpt-image models)
//         buffer = Buffer.from(imageResult.b64, 'base64');
//     } else if (imageResult.url) {
//         // Fallback if a URL is returned
//         const response = await fetch(imageResult.url);
//         buffer = Buffer.from(await response.arrayBuffer());
//     } else {
//         throw new Error('No image data (b64_json or url) found in API response.');
//     }

//     await fs.writeFile(filename, buffer);
//     console.log(`Image saved as: ${filename}`);
// };

// const result = await generateImage("a women in kitchen preparing lunch for her husband and kids");
// console.log('Prompt used:', result.revisedPrompt);

// await saveImage(result, 'women.png');

//  Basic OpenAI Text-to-Speech
 
import fs from 'fs/promises';


const openai = new OpenAI({
    apiKey: process.env.API_KEY,
    baseURL: 'https://openrouter.ai/api/v1',
});

const textToSpeech = async (text, filename = 'speech.mp3') => {
    console.log('Generating audio...');
    const response = await openai.chat.completions.create({
        model: 'openai/gpt-audio',
        modalities: ['text', 'audio'],
        audio: {
            voice: 'alloy',
            format: 'mp3',
        },
        messages: [
            {
                role: 'user',
                content: `Repeat the following text aloud word-for-word without adding anything else: "${text}"`,
            },
        ],
    });

    const audioBase64 = response.choices[0]?.message?.audio?.data;
    if (!audioBase64) {
        throw new Error('No audio data returned from OpenRouter.');
    }

    await fs.writeFile(filename, Buffer.from(audioBase64, 'base64'));
    console.log(`Audio saved as: ${filename}`);
};

// Call the function to execute it
const speechText = "Welcome to our AI-powered application. This is generated speech!";
await textToSpeech(speechText, 'speech.mp3');
