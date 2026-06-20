const express = require('express');
const router = express.Router();

// Rate limiting: max 5 requests per minute per session
const rateLimits = new Map();
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX = 5;

function checkRateLimit(sessionId) {
  const now = Date.now();
  if (!rateLimits.has(sessionId)) {
    rateLimits.set(sessionId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return true;
  }
  const entry = rateLimits.get(sessionId);
  if (now > entry.resetAt) {
    entry.count = 1;
    entry.resetAt = now + RATE_LIMIT_WINDOW;
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) return false;
  entry.count++;
  return true;
}

// Cleanup rate limits every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [id, entry] of rateLimits) {
    if (now > entry.resetAt) rateLimits.delete(id);
  }
}, 5 * 60 * 1000);

// Build a high-quality prompt from user parameters
function buildPrompt(params) {
  const { costumeType, theme, colors, details, mood } = params;

  const typeMap = {
    'tutu-classic': 'classical ballet tutu, short stiff skirt, structured bodice',
    'tutu-romantic': 'romantic ballet tutu, long flowing soft tulle skirt reaching below the knees',
    'leotard': 'elegant ballet leotard with artistic design elements',
    'modern-dress': 'modern contemporary dance dress, flowing fabric',
    'male-costume': 'male ballet costume, fitted vest and tights with ornate details',
    'full-ensemble': 'complete ballet performance ensemble with headpiece and accessories'
  };

  const themeMap = {
    'swan-lake': 'Swan Lake inspired, ethereal white feathers, swan motifs, pearl accents',
    'nutcracker': 'The Nutcracker inspired, festive holiday theme, gold and red ornaments',
    'sleeping-beauty': 'Sleeping Beauty inspired, royal and regal, rose and thorn motifs',
    'giselle': 'Giselle inspired, delicate romantic era, ghostly ethereal quality',
    'don-quixote': 'Don Quixote inspired, Spanish flamenco influence, bold and passionate',
    'fairy-tale': 'enchanted fairy tale, magical sparkle, whimsical fantasy elements',
    'nature': 'nature inspired, organic flowing forms, botanical floral elements',
    'celestial': 'celestial space theme, stars and galaxies, cosmic shimmer',
    'fire': 'fire and flame inspired, dynamic energy, warm ember glow',
    'ocean': 'ocean and water inspired, fluid waves, marine blue depths'
  };

  const moodMap = {
    'elegant': 'elegant and refined, haute couture quality',
    'dramatic': 'dramatic and bold, high contrast, theatrical impact',
    'ethereal': 'ethereal and dreamy, soft diffused lighting',
    'powerful': 'powerful and strong, structured silhouette, commanding presence',
    'playful': 'playful and whimsical, joyful movement, light-hearted charm'
  };

  const parts = [
    'Professional fashion illustration of a ballet costume design',
    typeMap[costumeType] || 'ballet costume',
    themeMap[theme] || '',
    colors ? `color palette: ${colors}` : '',
    details ? `with ${details}` : '',
    moodMap[mood] || '',
    'full body mannequin display, studio lighting, white background, high fashion editorial style, detailed fabric texture, 4k quality'
  ];

  return parts.filter(Boolean).join(', ');
}

router.post('/generate', async (req, res) => {
  const apiKey = process.env.HF_API_KEY;

  if (!apiKey) {
    return res.status(503).json({ error: 'AI Designer не е конфигуриран. Добавете HF_API_KEY в .env файла.' });
  }

  const sessionId = req.sessionID || 'anonymous';
  if (!checkRateLimit(sessionId)) {
    return res.status(429).json({ error: 'Твърде много заявки. Моля, изчакайте минута преди следващия опит.' });
  }

  const { costumeType, theme, colors, details, mood } = req.body;

  if (!costumeType || !theme) {
    return res.status(400).json({ error: 'Моля, изберете тип костюм и тема.' });
  }

  const prompt = buildPrompt({ costumeType, theme, colors, details, mood });
  console.log('🎨 Costume Designer prompt:', prompt);

  // Models to try in order (all free on HF Inference API)
  const models = [
    'black-forest-labs/FLUX.1-schnell',
    'stabilityai/stable-diffusion-xl-base-1.0'
  ];

  for (const model of models) {
    try {
      console.log(`🖌️ Trying model: ${model}...`);

      const response = await fetch(`https://router.huggingface.co/hf-inference/models/${model}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'x-wait-for-model': 'true'
        },
        body: JSON.stringify({
          inputs: prompt,
          parameters: {
            num_inference_steps: model.includes('FLUX') ? 4 : 30,
            width: 768,
            height: 1024
          }
        })
      });

      if (response.ok) {
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('image')) {
          const buffer = Buffer.from(await response.arrayBuffer());
          const base64 = buffer.toString('base64');
          const mimeType = contentType.split(';')[0];
          console.log(`✅ Model ${model} generated image successfully`);
          return res.json({
            image: `data:${mimeType};base64,${base64}`,
            prompt: prompt,
            model: model.split('/').pop()
          });
        }

        // If response is JSON (error from HF)
        const data = await response.json();
        console.warn(`⚠️ Model ${model} returned non-image:`, JSON.stringify(data).slice(0, 200));
        continue;
      }

      const errText = await response.text();
      console.warn(`⚠️ Model ${model} HTTP ${response.status}:`, errText.slice(0, 300));

      // If model is loading, wait and retry once
      if (response.status === 503) {
        try {
          const errData = JSON.parse(errText);
          if (errData.estimated_time) {
            const waitTime = Math.min(errData.estimated_time * 1000, 30000);
            console.log(`⏳ Model loading, waiting ${Math.round(waitTime / 1000)}s...`);
            await new Promise(resolve => setTimeout(resolve, waitTime));

            const retryResp = await fetch(`https://router.huggingface.co/hf-inference/models/${model}`, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
                'x-wait-for-model': 'true'
              },
              body: JSON.stringify({ inputs: prompt, parameters: { num_inference_steps: model.includes('FLUX') ? 4 : 30, width: 768, height: 1024 } })
            });

            if (retryResp.ok) {
              const retryContentType = retryResp.headers.get('content-type');
              if (retryContentType && retryContentType.includes('image')) {
                const retryBuffer = Buffer.from(await retryResp.arrayBuffer());
                const retryBase64 = retryBuffer.toString('base64');
                console.log(`✅ Model ${model} generated image on retry`);
                return res.json({
                  image: `data:${retryContentType.split(';')[0]};base64,${retryBase64}`,
                  prompt: prompt,
                  model: model.split('/').pop()
                });
              }
            }
          }
        } catch (parseErr) {
          // Continue to next model
        }
      }

    } catch (err) {
      console.warn(`⚠️ Model ${model} error:`, err.message);
    }
  }

  return res.status(500).json({
    error: 'Генерирането на изображение не успя. Моля, опитайте отново след малко.'
  });
});

module.exports = router;
