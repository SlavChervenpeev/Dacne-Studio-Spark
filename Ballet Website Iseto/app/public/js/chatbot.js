// ============================================
// Chatbot Engine — Dance Studio Spark
// AI-powered (Gemini) with rule-based fallback
// ============================================

(function () {
  'use strict';

  // --- Fallback Knowledge Base (used when AI is unavailable) ---
  const knowledgeBase = [
    { keywords: ['график', 'разписание', 'часове на', 'schedule', 'понеделник', 'вторник', 'сряда', 'четвъртък', 'петък', 'кога има балет', 'кога са часовете', 'кога е тренировка', 'в колко часа'],
      answer: `Графикът на Dance Studio Spark е следният:<br><br>🟠 <strong>Начинаещи деца (3–7 г.)</strong>: Пон / Сряда / Петък — 17:30–18:30<br>🔵 <strong>Напреднали деца (8–11 г.)</strong>: Пон / Сряда / Петък — 18:30–20:00<br>🟣 <strong>Възрастни (16+)</strong>: Вторник / Четвъртък — 18:30–20:00<br><br>Подробности ще намерите на страницата <a href="/schedule">📅 График</a>.`, priority: 10 },
    { keywords: ['групи', 'група', 'възрасти', 'възрастова', 'деца', 'възрастни', 'клас', 'класове', 'нива'],
      answer: `Имаме три основни групи:<br><br>🧒 <a href="/groups/beginners">Начинаещи деца</a> (3–7 г.)<br>⭐ <a href="/groups/advanced">Напреднали деца</a> (8–11 г.)<br>🧑 <a href="/groups/adults">Възрастни</a> (16+)<br><br>Кликнете на всяка група за повече информация!`, priority: 9 },
    { keywords: ['контакт', 'контакти', 'свържа', 'обадя', 'телефон', 'имейл', 'email'],
      answer: `Можете да се свържете с нас:<br><br>📞 <a href="tel:+359888502289">+359 888 502 289</a><br>✉️ <a href="mailto:dancestudiospark@gmail.com">dancestudiospark@gmail.com</a><br><br>Или попълнете формата на <a href="/contacts">📬 Контакт</a>.`, priority: 10 },
    { keywords: ['цена', 'цени', 'колко струва', 'такса', 'абонамент', 'плащане', 'price'],
      answer: `За цените, моля свържете се директно:<br>📞 <a href="tel:+359888502289">+359 888 502 289</a><br>✉️ <a href="mailto:dancestudiospark@gmail.com">dancestudiospark@gmail.com</a>`, priority: 9 },
    { keywords: ['преподавател', 'учител', 'учителка', 'треньор', 'teacher'],
      answer: `Нашият екип има 10+ години опит, 200+ ученици и 50+ участия!<br><br>Научете повече на <a href="/teacher">👩‍🏫 Преподавател</a>.`, priority: 7 },
    { keywords: ['запиша', 'записване', 'регистрация', 'акаунт', 'вход', 'пробна'],
      answer: `1️⃣ <a href="/auth/register">Създайте акаунт</a><br>2️⃣ Добавете детето си<br>3️⃣ Свържете се за пробна тренировка чрез <a href="/contacts">📬 Контакт</a>`, priority: 7 },
    { keywords: ['здравей', 'здрасти', 'привет', 'здравейте', 'hi', 'hello', 'добър ден'],
      answer: `Здравейте! 👋 Аз съм AI помощникът на Dance Studio Spark. Питайте ме за:<br>📅 График • 👥 Групи • 📞 Контакти • 🏆 Постижения`, priority: 3 },
    { keywords: ['благодаря', 'мерси', 'thanks'],
      answer: `Няма за какво! 😊 Приятен ден! 🩰`, priority: 3 },
    { keywords: ['какво можеш', 'помощ', 'help'],
      answer: `Мога да помогна с:<br>📅 График • 👥 Групи • 📞 Контакти • 👩‍🏫 Преподавател • 🏆 Постижения • 🔑 Акаунт`, priority: 4 }
  ];

  const fallbackResponse = `Не съм сигурен, че разбирам. 🤔 Опитайте за:<br>📅 График • 👥 Групи • 📞 Контакти<br><br>Или се свържете: 📞 <a href="tel:+359888502289">+359 888 502 289</a>`;

  const defaultSuggestions = [
    { label: '📅 График', query: 'Какъв е графикът?' },
    { label: '👥 Групи', query: 'Какви групи има?' },
    { label: '📞 Контакти', query: 'Как да се свържа с вас?' },
    { label: '💰 Цени', query: 'Какви са цените?' }
  ];

  let aiAvailable = true; // Will be set to false if API returns fallback:true

  // --- Fallback: rule-based matching ---
  function normalize(text) {
    return text.toLowerCase().replace(/[.,!?;:'"()\-–—]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function findAnswerLocal(userInput) {
    const normalized = normalize(userInput);
    let bestMatch = null;
    let bestScore = 0;
    for (const entry of knowledgeBase) {
      let score = 0;
      for (const kw of entry.keywords) {
        if (normalized.includes(kw)) score += kw.length + entry.priority;
      }
      if (score > bestScore) { bestScore = score; bestMatch = entry; }
    }
    return (bestMatch && bestScore >= 9) ? bestMatch.answer : fallbackResponse;
  }

  // --- AI API call ---
  async function getAIResponse(userMessage) {
    if (!aiAvailable) return null;
    try {
      const resp = await fetch('/api/chatbot/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage })
      });
      const data = await resp.json();
      if (data.fallback) { aiAvailable = false; return null; }
      if (data.reply) return data.reply;
      return null;
    } catch (e) {
      return null;
    }
  }

  // --- DOM Creation ---
  function createChatbotDOM() {
    const toggleBtn = document.createElement('button');
    toggleBtn.className = 'chatbot-toggle';
    toggleBtn.id = 'chatbotToggle';
    toggleBtn.setAttribute('aria-label', 'Отворете чатбот');
    toggleBtn.innerHTML = `<span class="toggle-icon-open">💬</span><span class="toggle-icon-close">✕</span>`;

    const chatWindow = document.createElement('div');
    chatWindow.className = 'chatbot-window';
    chatWindow.id = 'chatbotWindow';
    chatWindow.innerHTML = `
      <div class="chatbot-header">
        <div class="chatbot-avatar">🩰</div>
        <div class="chatbot-header-info">
          <h3>Spark Помощник</h3>
          <p class="chatbot-status-text">Онлайн</p>
        </div>
      </div>
      <div class="chatbot-messages" id="chatbotMessages"></div>
      <div class="chatbot-suggestions" id="chatbotSuggestions"></div>
      <div class="chatbot-input-area">
        <input type="text" class="chatbot-input" id="chatbotInput" placeholder="Напишете въпрос..." autocomplete="off">
        <button class="chatbot-send-btn" id="chatbotSend" aria-label="Изпрати">
          <i class="fas fa-paper-plane"></i>
        </button>
      </div>
    `;

    document.body.appendChild(toggleBtn);
    document.body.appendChild(chatWindow);
    return { toggleBtn, chatWindow };
  }

  // --- Chatbot Controller ---
  function initChatbot() {
    const { toggleBtn, chatWindow } = createChatbotDOM();
    const messagesContainer = document.getElementById('chatbotMessages');
    const suggestionsContainer = document.getElementById('chatbotSuggestions');
    const input = document.getElementById('chatbotInput');
    const sendBtn = document.getElementById('chatbotSend');

    let isOpen = false;
    let hasGreeted = false;

    toggleBtn.addEventListener('click', () => {
      isOpen = !isOpen;
      chatWindow.classList.toggle('open', isOpen);
      toggleBtn.classList.toggle('active', isOpen);
      if (isOpen) {
        if (!hasGreeted) { showWelcome(); hasGreeted = true; }
        setTimeout(() => input.focus(), 400);
      }
    });

    function showWelcome() {
      addBotMessage('Здравейте! 👋 Аз съм <strong>Spark Помощник</strong> — асистентът на Dance Studio Spark.<br><br>Мога да отговоря на въпроси за студиото, графика, групите и много повече. Просто питайте! 🩰');
      showSuggestions(defaultSuggestions);
    }

    function addBotMessage(html) {
      const msg = document.createElement('div');
      msg.className = 'chat-message bot';
      msg.innerHTML = html;
      messagesContainer.appendChild(msg);
      scrollToBottom();
    }

    function addUserMessage(text) {
      const msg = document.createElement('div');
      msg.className = 'chat-message user';
      msg.textContent = text;
      messagesContainer.appendChild(msg);
      scrollToBottom();
    }

    function showTyping() {
      const typing = document.createElement('div');
      typing.className = 'typing-indicator';
      typing.id = 'typingIndicator';
      typing.innerHTML = '<span></span><span></span><span></span>';
      messagesContainer.appendChild(typing);
      scrollToBottom();
    }

    function hideTyping() {
      const el = document.getElementById('typingIndicator');
      if (el) el.remove();
    }

    function showSuggestions(suggestions) {
      suggestionsContainer.innerHTML = '';
      suggestions.forEach(s => {
        const chip = document.createElement('button');
        chip.className = 'chatbot-suggestion-chip';
        chip.textContent = s.label;
        chip.addEventListener('click', () => handleUserInput(s.query));
        suggestionsContainer.appendChild(chip);
      });
    }

    function clearSuggestions() { suggestionsContainer.innerHTML = ''; }

    function scrollToBottom() {
      setTimeout(() => { messagesContainer.scrollTop = messagesContainer.scrollHeight; }, 50);
    }

    async function handleUserInput(text) {
      const trimmed = text.trim();
      if (!trimmed) return;

      addUserMessage(trimmed);
      clearSuggestions();
      input.value = '';
      input.disabled = true;
      sendBtn.disabled = true;
      showTyping();

      let answer;
      // Try AI first, fallback to local rules
      const aiReply = await getAIResponse(trimmed);
      if (aiReply) {
        answer = aiReply;
      } else {
        // Simulate small delay for local fallback
        await new Promise(r => setTimeout(r, 300 + Math.random() * 400));
        answer = findAnswerLocal(trimmed);
      }

      hideTyping();
      addBotMessage(answer);
      input.disabled = false;
      sendBtn.disabled = false;
      input.focus();

      setTimeout(() => showSuggestions(defaultSuggestions), 300);
    }

    sendBtn.addEventListener('click', () => handleUserInput(input.value));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); handleUserInput(input.value); }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initChatbot);
  } else {
    initChatbot();
  }
})();
