// =============================================
// AI Costume Designer — Client-side Controller
// =============================================

(function () {
  'use strict';

  // State
  let selectedType = 'tutu-classic';
  let selectedTheme = 'swan-lake';
  let selectedColors = 'white and silver';
  let selectedMood = 'elegant';

  // DOM
  const generateBtn = document.getElementById('generateBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const regenerateBtn = document.getElementById('regenerateBtn');
  const retryBtn = document.getElementById('retryBtn');
  const detailsInput = document.getElementById('costumeDetails');
  const generatedImage = document.getElementById('generatedImage');
  const resultMeta = document.getElementById('resultMeta');

  const emptyState = document.getElementById('emptyState');
  const loadingState = document.getElementById('loadingState');
  const resultState = document.getElementById('resultState');
  const errorState = document.getElementById('errorState');

  if (!generateBtn) return; // Page not loaded

  // --- Option Grid Handlers ---
  function setupOptionGrid(gridId, callback) {
    const grid = document.getElementById(gridId);
    if (!grid) return;
    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('.costume-option, .color-preset, .mood-btn');
      if (!btn) return;
      // Deselect siblings
      grid.querySelectorAll('.costume-option, .color-preset, .mood-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      callback(btn.dataset.value);
    });
  }

  setupOptionGrid('costumeTypeGrid', val => { selectedType = val; });
  setupOptionGrid('themeGrid', val => { selectedTheme = val; });
  setupOptionGrid('colorPresets', val => { selectedColors = val; });
  setupOptionGrid('moodGrid', val => { selectedMood = val; });

  // --- State Transitions ---
  function showState(state) {
    emptyState.style.display = 'none';
    loadingState.style.display = 'none';
    resultState.style.display = 'none';
    errorState.style.display = 'none';

    if (state === 'empty') emptyState.style.display = 'flex';
    else if (state === 'loading') loadingState.style.display = 'flex';
    else if (state === 'result') resultState.style.display = 'flex';
    else if (state === 'error') errorState.style.display = 'flex';
  }

  function setButtonLoading(loading) {
    const content = generateBtn.querySelector('.btn-content');
    const loadingEl = generateBtn.querySelector('.btn-loading');
    if (loading) {
      content.style.display = 'none';
      loadingEl.style.display = 'flex';
      generateBtn.disabled = true;
    } else {
      content.style.display = 'flex';
      loadingEl.style.display = 'none';
      generateBtn.disabled = false;
    }
  }

  // --- Generate ---
  async function generate() {
    showState('loading');
    setButtonLoading(true);

    // Animate progress bar
    const progressFill = document.querySelector('.loading-progress-fill');
    if (progressFill) {
      progressFill.style.transition = 'none';
      progressFill.style.width = '0%';
      // Trigger reflow
      progressFill.offsetHeight;
      progressFill.style.transition = 'width 25s cubic-bezier(0.1, 0.5, 0.1, 1)';
      progressFill.style.width = '85%';
    }

    try {
      const resp = await fetch('/api/costume/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          costumeType: selectedType,
          theme: selectedTheme,
          colors: selectedColors,
          details: detailsInput ? detailsInput.value.trim() : '',
          mood: selectedMood
        })
      });

      const data = await resp.json();

      if (!resp.ok) {
        throw new Error(data.error || 'Генерирането не успя');
      }

      // Success — show image
      if (progressFill) {
        progressFill.style.transition = 'width 0.3s ease';
        progressFill.style.width = '100%';
      }

      setTimeout(() => {
        generatedImage.src = data.image;
        generatedImage.onload = () => {
          showState('result');
          setButtonLoading(false);
          // Show meta info
          if (resultMeta) {
            resultMeta.innerHTML = `<i class="fas fa-microchip"></i> Модел: ${data.model || 'AI'}`;
          }
        };
        generatedImage.onerror = () => {
          showError('Получената картинка не може да бъде заредена.');
          setButtonLoading(false);
        };
      }, 400);

    } catch (err) {
      showError(err.message);
      setButtonLoading(false);
    }
  }

  function showError(message) {
    const errorTitle = document.getElementById('errorTitle');
    const errorMessage = document.getElementById('errorMessage');
    if (errorTitle) errorTitle.textContent = 'Грешка при генерирането';
    if (errorMessage) errorMessage.textContent = message;
    showState('error');
  }

  // --- Download ---
  function downloadImage() {
    if (!generatedImage.src || generatedImage.src === window.location.href) return;
    const link = document.createElement('a');
    link.href = generatedImage.src;
    link.download = `spark-costume-${Date.now()}.png`;
    link.click();
  }

  // --- Event Listeners ---
  generateBtn.addEventListener('click', generate);
  if (downloadBtn) downloadBtn.addEventListener('click', downloadImage);
  if (regenerateBtn) regenerateBtn.addEventListener('click', generate);
  if (retryBtn) retryBtn.addEventListener('click', generate);

  // Enter key in details input
  if (detailsInput) {
    detailsInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); generate(); }
    });
  }

})();
