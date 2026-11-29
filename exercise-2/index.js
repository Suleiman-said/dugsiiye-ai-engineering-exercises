import fs from 'fs/promises';
import path from 'path';
import readline from 'readline/promises';
import OpenAI from 'openai';
import 'dotenv/config';

const openai = new OpenAI({
    apiKey: process.env.API_KEY || process.env.OPENROUTER_API_KEY,
    baseURL: 'https://openrouter.ai',
});

const OUTPUT_DIR = './gallery_output';

// Save either a data URI / base64 string or HTTP URL to disk
async function saveImage(source, filename) {
    await fs.mkdir(OUTPUT_DIR, { recursive: true });
    const filePath = path.join(OUTPUT_DIR, filename);
    let buffer;

    if (source.startsWith('http')) {
        const res = await fetch(source);
        buffer = Buffer.from(await res.arrayBuffer());
    } else {
        const base64Data = source.replace(/^data:image\/\w+;base64,/, '');
        buffer = Buffer.from(base64Data, 'base64');
    }

    await fs.writeFile(filePath, buffer);
    console.log(`Saved: ${filePath}`);
    return { filename, filePath, buffer };
}

// Generate or edit an image via OpenRouter's /chat/completions endpoint
async function generateWithOpenRouter(modelId, label, prompt, filename, referenceDataUri = null) {
    console.log(`Generating with ${label} (${modelId})...`);

    const userContent = referenceDataUri
        ? [
              { type: 'text', text: prompt },
              { type: 'image_url', image_url: { url: referenceDataUri } },
          ]
        : prompt;

    const response = await openai.chat.completions.create({
        model: modelId,
        messages: [{ role: 'user', content: userContent }],
        modalities: ['image', 'text'],
    });

    const message = response.choices?.message;
    const imageUrl = message?.images?.image_url?.url;

    if (!imageUrl) {
        throw new Error(`No image returned by ${modelId}. Response: ${JSON.stringify(message)}`);
    }

    const saved = await saveImage(imageUrl, filename);
    return { provider: label, model: modelId, ...saved };
}

// BONUS: Compare images using GPT-4o Vision
async function pickBestImage(theme, images) {
    console.log('\nEvaluating image quality and prompt adherence...');

    const imageContents = images.map((img) => ({
        type: 'image_url',
        image_url: {
            url: `data:image/png;base64,${img.buffer.toString('base64')}`,
        },
    }));

    const response = await openai.chat.completions.create({
        model: 'openai/gpt-4o',
        response_format: { type: 'json_object' },
        messages: [
            {
                role: 'user',
                content: [
                    {
                        type: 'text',
                        text: `You are an art curator. Compare these 3 images generated for "${theme}" (0: ${images.provider}, 1: ${images.provider}, 2: ${images.provider}).
                        Return ONLY a JSON object with:
                        - "winnerIndex": integer (0, 1, or 2)
                        - "scores": array of 3 numbers (1-10)
                        - "reasoning": short explanation of why the winner is best`,
                    },
                    ...imageContents,
                ],
            },
        ],
    });

    return JSON.parse(response.choices.message.content);
}

// Create 2 variations of the winning image by passing it as a multimodal reference
async function createVariations(winner, theme, slug) {
    console.log(`\nCreating 2 variations of the winner (${winner.provider})...`);
    const dataUri = `data:image/png;base64,${winner.buffer.toString('base64')}`;
    const variations = [];

    const styles = [
        { label: 'cinematic', tweak: `Create a variation of this image depicting ${theme} with dramatic cinematic lighting and moody atmosphere` },
        { label: 'stylized', tweak: `Create a variation of this image depicting ${theme} as vibrant digital concept art with painterly brushstrokes` },
    ];

    for (let i = 0; i < styles.length; i++) {
        const saved = await generateWithOpenRouter(
            winner.model,
            `Variation ${i + 1} (${styles[i].label})`,
            styles[i].tweak,
            `${slug}_variation_${i + 1}_${styles[i].label}.png`,
            dataUri
        );
        variations.push({ label: `Variation ${i + 1} (${styles[i].label})`, ...saved });
    }

    return variations;
}

// Build the HTML Gallery
async function buildHtmlGallery(theme, originals, evaluation, variations) {
    const winner = originals[evaluation.winnerIndex];

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>AI Art Gallery: ${theme}</title>
    <style>
        body { font-family: system-ui, sans-serif; background: #111; color: #eee; max-width: 1100px; margin: 0 auto; padding: 2rem; }
        h1, h2 { border-bottom: 1px solid #333; padding-bottom: 0.5rem; }
        .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1.5rem; margin-bottom: 3rem; }
        .card { background: #1c1c1c; border-radius: 10px; overflow: hidden; border: 2px solid #333; }
        .card.winner { border-color: #f59e0b; box-shadow: 0 0 20px rgba(245, 158, 11, 0.3); }
        .card img { width: 100%; display: block; }
        .info { padding: 1rem; }
        .badge { background: #f59e0b; color: #000; font-weight: bold; padding: 2px 8px; border-radius: 4px; font-size: 0.8rem; margin-left: 8px; }
        .judge-box { background: #1e293b; padding: 1.25rem; border-radius: 8px; margin-bottom: 2rem; border-left: 4px solid #38bdf8; }
    </style>
</head>
<body>
    <h1>AI Art Gallery: "${theme}"</h1>
    
    <div class="judge-box">
        <strong>AI Curator Verdict:</strong> ${evaluation.reasoning}
    </div>

    <h2>1. Model Comparison (via OpenRouter)</h2>
    <div class="grid">
        ${originals.map((img, idx) => `
            <div class="card ${idx === evaluation.winnerIndex ? 'winner' : ''}">
                <img src="${img.filename}" alt="${img.provider}">
                <div class="info">
                    <strong>${img.provider}</strong>
                    ${idx === evaluation.winnerIndex ? '<span class="badge">WINNER</span>' : ''}
                    <p>Quality Score: ${evaluation.scores[idx]}/10</p>
                </div>
            </div>
        `).join('')}
    </div>

    <h2>2. Variations of Winner (${winner.provider})</h2>
    <div class="grid">
        ${variations.map((v) => `
            <div class="card">
                <img src="${v.filename}" alt="${v.label}">
                <div class="info">
                    <strong>${v.label}</strong>
                </div>
            </div>
        `).join('')}
    </div>
</body>
</html>`;

    const htmlPath = path.join(OUTPUT_DIR, 'index.html');
    await fs.writeFile(htmlPath, html);
    console.log(`\nGallery ready! Open ${htmlPath} in your browser.`);
}

// Main Execution
async function main() {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const theme = (await rl.question('Enter an art theme (e.g., "space exploration"): ')).trim() || 'space exploration';
    rl.close();

    const slug = theme.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const prompt = `Generate a breathtaking, high-detail masterpiece illustrating ${theme}`;

    // 3 distinct image-output models on OpenRouter
    const models = [
        { id: 'google/gemini-2.5-flash-image', name: 'Google Gemini 2.5 Flash Image' },
        { id: 'black-forest-labs/flux.2-klein-4b', name: 'Black Forest FLUX.2 Klein' },
        { id: 'bytedance-seed/seedream-4.5', name: 'ByteDance Seedream 4.5' },
    ];

    const originals = await Promise.all(
        models.map((m, idx) =>
            generateWithOpenRouter(m.id, m.name, prompt, `${slug}_${idx + 1}_${m.id.split('/')}.png`)
        )
    );

    const evaluation = await pickBestImage(theme, originals);
    const winner = originals[evaluation.winnerIndex];
    console.log(`Winner: ${winner.provider} — ${evaluation.reasoning}`);

    const variations = await createVariations(winner, theme, slug);
    await buildHtmlGallery(theme, originals, evaluation, variations);
}

main().catch(console.error);
