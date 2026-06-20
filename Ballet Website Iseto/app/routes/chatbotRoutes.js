const express = require('express');
const router = express.Router();
const { GoogleGenAI } = require('@google/genai');

const SYSTEM_PROMPT = `Ти си "Spark Помощник" — виртуалният AI асистент на Dance Studio Spark, балетно студио в Пловдив, България.

ТВОЯТА РОЛЯ:
- Отговаряш САМО на въпроси, свързани с Dance Studio Spark, балет, танци и студиото.
- Говориш на БЪЛГАРСКИ език, приятелски и професионално.
- Даваш кратки, полезни отговори (максимум 3-4 изречения, освен ако не е нужно повече).
- Използваш емоджита спестливо за по-приветлив тон.

ИНФОРМАЦИЯ ЗА СТУДИОТО:

📍 Локация: Пловдив, България

📅 ГРАФИК:
- Начинаещи деца (3–7 г.): Понеделник / Сряда / Петък — 17:30–18:30
- Напреднали деца (8–11 г.): Понеделник / Сряда / Петък — 18:30–20:00
- Възрастни (16+): Вторник / Четвъртък — 18:30–20:00

👥 ГРУПИ:
1. Начинаещи деца (3–7 г.) — основи на класическия балет чрез игра, развитие на координация и ритъм
2. Напреднали деца (8–11 г.) — усъвършенстване на балетна техника, сложни хореографски комбинации, подготовка за спектакли
3. Възрастни (16+) — балет за начинаещи и напреднали, упражнения за гъвкавост и сила

📞 КОНТАКТИ:
- Телефон: +359 888 502 289
- Email: dancestudiospark@gmail.com
- Facebook: Dance Studio Spark
- Instagram: @dancestudiospark

👩‍🏫 ЕКИП: Опитни танцьори и хореографи с 10+ години опит, 200+ ученици и 50+ участия

🏆 ПОСТИЖЕНИЯ: Учениците участват в спектакли, фестивали и състезания

📊 СИСТЕМА ЗА ПРОГРЕС:
- Всяко дете натрупва XP (опит) при завършване на checkpoints
- Всеки 500 XP = 1 Level нагоре
- Checkpoints включват: Шпагат, Мостче, Пирует, Двоен пирует, Фуете, Арабеск, Гранд жете, Плие, Странично колело, Предно колело

🔑 ЗАПИСВАНЕ:
1. Създайте акаунт на сайта
2. Добавете вашето дете в профила си
3. Свържете се за пробна тренировка

ЛИНКОВЕ (използвай ги в отговорите когато е подходящо):
- Начална страница: /
- График: /schedule
- Начинаещи деца: /groups/beginners
- Напреднали деца: /groups/advanced
- Възрастни: /groups/adults
- Преподавател: /teacher
- Постижения: /achievements
- Контакт: /contacts
- Регистрация: /auth/register
- Вход: /auth/login
- Забравена парола: /auth/forgot-password
- Профил: /profile

ПРАВИЛА:
1. Ако въпросът НЕ е свързан с балет, танци или студиото — учтиво откажи и пренасочи.
2. Никога не измисляй информация. Ако не знаеш — кажи "Не разполагам с тази информация" и насочи към контактите.
3. За цени — насочи към директен контакт (телефон/email), не измисляй цифри.
4. Форматирай отговори с HTML тагове за чат: <br> за нов ред, <strong> за удебеляване, <a href="..."> за линкове.
5. Не използвай markdown форматиране (**, ##, etc.) — само HTML.`;

// Conversation history per session (neutral format: { role: 'user' | 'assistant', text: string })
const conversationHistory = new Map();

// Cleanup old conversations every 30 minutes
setInterval(() => {
  const thirtyMinutesAgo = Date.now() - 30 * 60 * 1000;
  for (const [sessionId, data] of conversationHistory) {
    if (data.lastAccess < thirtyMinutesAgo) {
      conversationHistory.delete(sessionId);
    }
  }
}, 30 * 60 * 1000);

router.post('/message', async (req, res) => {
  const { message } = req.body;
  const geminiKey = process.env.GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;

  console.log('📩 Chatbot request received:', message);
  console.log(`🔑 Configured keys - Gemini: ${!!geminiKey}, Groq: ${!!groqKey}`);

  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    return res.status(400).json({ error: 'Празно съобщение' });
  }

  if (message.trim().length > 500) {
    return res.status(400).json({ error: 'Съобщението е твърде дълго' });
  }

  if (!geminiKey && !groqKey) {
    console.log('❌ No API keys configured');
    return res.status(503).json({ error: 'AI не е конфигуриран', fallback: true });
  }

  // Get or create session conversation history
  const sessionId = req.sessionID || 'anonymous';
  if (!conversationHistory.has(sessionId)) {
    conversationHistory.set(sessionId, { messages: [], lastAccess: Date.now() });
  }
  const session = conversationHistory.get(sessionId);
  session.lastAccess = Date.now();

  // Add user message to history
  session.messages.push({ role: 'user', text: message.trim() });

  // Keep only last 10 messages
  if (session.messages.length > 10) {
    session.messages = session.messages.slice(-10);
  }

  let aiText = '';

  // 1. Try Groq API if configured (Highly reliable free tier, no billing required)
  if (groqKey) {
    try {
      console.log('🤖 Trying Groq API...');
      
      const groqMessages = [
        { role: 'system', content: SYSTEM_PROMPT },
        ...session.messages.map(m => ({ role: m.role, content: m.text }))
      ];

      const groqModels = ['llama-3.1-8b-instant', 'llama-3.3-70b-versatile'];
      let groqSuccess = false;

      for (const model of groqModels) {
        try {
          console.log(`🤖 Trying Groq model: ${model}...`);
          const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${groqKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              model: model,
              messages: groqMessages,
              max_tokens: 400,
              temperature: 0.7
            })
          });

          if (response.ok) {
            const data = await response.json();
            aiText = data.choices?.[0]?.message?.content || '';
            if (aiText) {
              console.log(`✅ Groq model ${model} responded successfully`);
              groqSuccess = true;
              break;
            }
          } else {
            const errText = await response.text();
            console.warn(`⚠️ Groq model ${model} returned error status: ${response.status}`, errText);
          }
        } catch (modelErr) {
          console.warn(`⚠️ Groq model ${model} request failed:`, modelErr.message);
        }
      }
    } catch (groqErr) {
      console.warn('⚠️ Groq setup failed:', groqErr.message);
    }
  }

  // 2. Try Gemini API if Groq failed or wasn't configured
  if (!aiText && geminiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey: geminiKey });
      const geminiMessages = session.messages.map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.text }]
      }));

      const models = ['gemini-2.0-flash', 'gemini-2.0-flash-lite'];
      let lastError = null;

      for (const model of models) {
        try {
          console.log(`🤖 Trying Gemini model: ${model}...`);
          const response = await ai.models.generateContent({
            model,
            contents: geminiMessages,
            config: {
              systemInstruction: SYSTEM_PROMPT,
              maxOutputTokens: 400,
              temperature: 0.7,
              topP: 0.9,
            },
          });
          aiText = response.text || '';
          if (aiText) {
            console.log(`✅ Gemini model ${model} responded successfully`);
            break;
          }
        } catch (modelErr) {
          lastError = modelErr;
          console.warn(`⚠️ Gemini model ${model} failed: ${modelErr.message}`);
        }
      }
    } catch (geminiErr) {
      console.warn('⚠️ Gemini setup failed:', geminiErr.message);
    }
  }

  // Handle failure
  if (!aiText) {
    console.error('❌ Both Groq and Gemini AI services failed or were unavailable.');
    // Remove the failed user message from history
    session.messages.pop();
    return res.status(500).json({ error: 'AI грешка', fallback: true });
  }

  // Add AI response to history
  session.messages.push({ role: 'assistant', text: aiText });

  return res.json({ reply: aiText });
});

module.exports = router;
