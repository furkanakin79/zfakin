(function () {
  'use strict';

  const KNOWN_KEY = 'zf_vocab_known_v1';
  const REVIEW_KEY = 'zf_vocab_review_v1';

  let lessonFilter = '1';   // 'all' | 'review' | '1'..'50'
  let direction = 'en-tr';  // 'en-tr' | 'tr-en'
  let deck = [];
  let index = 0;
  let isFlipped = false;
  let knownSet = loadSet(KNOWN_KEY);
  let reviewSet = loadSet(REVIEW_KEY);
  let initialized = false;

  function loadSet(key) {
    try {
      const raw = localStorage.getItem(key);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr.map(Number) : []);
    } catch (e) {
      return new Set();
    }
  }

  function saveSet(key, set) {
    try {
      localStorage.setItem(key, JSON.stringify(Array.from(set)));
    } catch (e) {}
  }

  function getAllWords() {
    const raw = Array.isArray(window.VOCAB_DATA) ? window.VOCAB_DATA : [];
    return raw.map(([lesson, rank, en, tr]) => ({ lesson, rank, en, tr }));
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function buildLessonOptions() {
    const sel = document.getElementById('vocabLessonSelect');
    if (!sel) return;
    const prevVal = lessonFilter;
    let html = `
      <option value="all">🎲 Tüm Dersler Karışık (1000 Kelime)</option>
      <option value="review">📌 Tekrar Edilecekler (${reviewSet.size})</option>
    `;
    for (let l = 1; l <= 50; l++) {
      html += `<option value="${l}">Ders ${l} (L${l}) — 20 Kelime</option>`;
    }
    sel.innerHTML = html;
    sel.value = prevVal;
    if (sel.value !== prevVal) sel.value = '1';
  }

  function updateReviewOptionLabel() {
    const sel = document.getElementById('vocabLessonSelect');
    if (!sel) return;
    const opt = sel.querySelector('option[value="review"]');
    if (opt) {
      opt.textContent = `📌 Tekrar Edilecekler (${reviewSet.size})`;
    }
  }

  function buildDeck() {
    const all = getAllWords();
    if (lessonFilter === 'all') {
      deck = shuffleArray(all);
    } else if (lessonFilter === 'review') {
      deck = shuffleArray(all.filter(w => reviewSet.has(w.rank)));
    } else {
      const lNum = Number(lessonFilter);
      deck = all.filter(w => w.lesson === lNum);
    }
    index = 0;
    isFlipped = false;
  }

  function cleanEnglishForSpeech(text) {
    return String(text || '').replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  }

  function updateStatsUI() {
    const progressEl = document.getElementById('vocabProgressText');
    const knownEl = document.getElementById('vocabKnownBadge');
    const reviewEl = document.getElementById('vocabReviewBadge');

    if (progressEl) {
      progressEl.textContent = deck.length > 0 ? `Kart ${index + 1} / ${deck.length}` : '0 / 0';
    }
    if (knownEl) {
      knownEl.textContent = `✅ Bildim: ${knownSet.size}`;
    }
    if (reviewEl) {
      reviewEl.textContent = `🔁 Tekrar: ${reviewSet.size}`;
    }
    updateReviewOptionLabel();
  }

  function renderCard() {
    const cardInner = document.getElementById('vocabCardInner');
    const emptyEl = document.getElementById('vocabEmptyState');
    const wrapEl = document.getElementById('vocabSceneWrap');
    const prevBtn = document.getElementById('vocabPrevBtn');
    const nextBtn = document.getElementById('vocabNextBtn');
    const knownBtn = document.getElementById('vocabMarkKnownBtn');
    const reviewBtn = document.getElementById('vocabMarkReviewBtn');
    const flipBtn = document.getElementById('vocabFlipBtn');

    document.querySelectorAll('#viewVocab .vocab-dir-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.dir === direction);
    });

    if (deck.length === 0) {
      if (emptyEl) emptyEl.style.display = 'block';
      if (wrapEl) wrapEl.style.display = 'none';
      if (prevBtn) prevBtn.disabled = true;
      if (nextBtn) nextBtn.disabled = true;
      if (knownBtn) knownBtn.disabled = true;
      if (reviewBtn) reviewBtn.disabled = true;
      if (flipBtn) flipBtn.disabled = true;
      updateStatsUI();
      return;
    }

    if (emptyEl) emptyEl.style.display = 'none';
    if (wrapEl) wrapEl.style.display = 'flex';
    if (prevBtn) prevBtn.disabled = deck.length <= 1;
    if (nextBtn) nextBtn.disabled = deck.length <= 1;
    if (knownBtn) knownBtn.disabled = false;
    if (reviewBtn) reviewBtn.disabled = false;
    if (flipBtn) flipBtn.disabled = false;

    const word = deck[index];
    const isKnown = knownSet.has(word.rank);
    const isReview = reviewSet.has(word.rank);

    const frontLangEl = document.getElementById('vocabFrontLang');
    const backLangEl = document.getElementById('vocabBackLang');
    const frontWordEl = document.getElementById('vocabFrontWord');
    const backWordEl = document.getElementById('vocabBackWord');
    const frontMetaEl = document.getElementById('vocabFrontMeta');
    const backMetaEl = document.getElementById('vocabBackMeta');
    const frontStatusEl = document.getElementById('vocabFrontStatus');
    const frontSpeakBtn = document.getElementById('vocabFrontSpeakBtn');
    const backSpeakBtn = document.getElementById('vocabBackSpeakBtn');

    const isEnFront = direction === 'en-tr';
    if (frontLangEl) frontLangEl.textContent = isEnFront ? '🇬🇧 İngilizce' : '🇹🇷 Türkçe';
    if (backLangEl) backLangEl.textContent = isEnFront ? '🇹🇷 Türkçe Anlamı' : '🇬🇧 İngilizce Karşılığı';
    if (frontWordEl) frontWordEl.textContent = isEnFront ? word.en : word.tr;
    if (backWordEl) backWordEl.textContent = isEnFront ? word.tr : word.en;

    const metaText = `Ders ${word.lesson} (L${word.lesson}) · #${word.rank}`;
    if (frontMetaEl) frontMetaEl.textContent = metaText;
    if (backMetaEl) backMetaEl.textContent = `${metaText} · ${isEnFront ? word.en : word.tr}`;

    if (frontStatusEl) {
      if (isKnown) {
        frontStatusEl.textContent = '✅ Bildin';
        frontStatusEl.className = 'vocab-status-pill known';
      } else if (isReview) {
        frontStatusEl.textContent = '🔁 Tekrar';
        frontStatusEl.className = 'vocab-status-pill review';
      } else {
        frontStatusEl.textContent = 'Yeni';
        frontStatusEl.className = 'vocab-status-pill';
      }
    }

    if (frontSpeakBtn) frontSpeakBtn.style.display = isEnFront ? 'inline-flex' : 'none';
    if (backSpeakBtn) backSpeakBtn.style.display = isEnFront ? 'none' : 'inline-flex';

    if (cardInner) {
      cardInner.classList.toggle('flipped', isFlipped);
    }

    updateStatsUI();
  }

  function advanceNext() {
    if (deck.length === 0) return;
    isFlipped = false;
    if (index < deck.length - 1) {
      index++;
    } else {
      index = 0;
    }
    renderCard();
  }

  function setDirection(dir) {
    direction = dir === 'tr-en' ? 'tr-en' : 'en-tr';
    isFlipped = false;
    if (window.playSoftTone) window.playSoftTone(560, 'sine', 0.1, 0.08);
    renderCard();
  }

  function selectLesson(val) {
    lessonFilter = String(val || '1');
    const sel = document.getElementById('vocabLessonSelect');
    if (sel && sel.value !== lessonFilter) sel.value = lessonFilter;
    buildDeck();
    if (window.playSoftTone) window.playSoftTone(520, 'sine', 0.1, 0.08);
    renderCard();
  }

  function flipCard() {
    if (deck.length === 0) return;
    isFlipped = !isFlipped;
    const cardInner = document.getElementById('vocabCardInner');
    if (cardInner) cardInner.classList.toggle('flipped', isFlipped);
    if (window.playSoftTone) window.playSoftTone(isFlipped ? 640 : 480, 'triangle', 0.1, 0.08);
  }

  function prevCard() {
    if (deck.length === 0) return;
    isFlipped = false;
    index = (index - 1 + deck.length) % deck.length;
    if (window.playSoftTone) window.playSoftTone(460, 'sine', 0.08, 0.07);
    renderCard();
  }

  function nextCard() {
    if (deck.length === 0) return;
    if (window.playSoftTone) window.playSoftTone(540, 'sine', 0.08, 0.07);
    advanceNext();
  }

  function shuffleDeck() {
    if (deck.length <= 1) return;
    deck = shuffleArray(deck);
    index = 0;
    isFlipped = false;
    if (window.playSoftTone) window.playSoftTone(620, 'triangle', 0.12, 0.09);
    renderCard();
  }

  function speakCurrent(e) {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    if (deck.length === 0 || !window.speechSynthesis) return;
    const word = deck[index];
    const spoken = cleanEnglishForSpeech(word.en);
    if (!spoken) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(spoken);
      utter.lang = 'en-US';
      utter.rate = 0.9;
      window.speechSynthesis.speak(utter);
    } catch (err) {}
  }

  function markKnown() {
    if (deck.length === 0) return;
    const word = deck[index];
    const wasNew = !knownSet.has(word.rank);
    knownSet.add(word.rank);
    reviewSet.delete(word.rank);
    saveSet(KNOWN_KEY, knownSet);
    saveSet(REVIEW_KEY, reviewSet);

    if (window.playSoftTone) window.playSoftTone(760, 'triangle', 0.14, 0.1);
    if (wasNew && window.ZFStats && window.ZFStats.addStar) {
      window.ZFStats.addStar(1);
    } else if (window.ZFStats && window.ZFStats.refresh) {
      window.ZFStats.refresh();
    }
    if (window.confetti) {
      window.confetti({ particleCount: 35, origin: { y: 0.6 } });
    }

    if (lessonFilter === 'review') {
      deck = deck.filter(w => w.rank !== word.rank);
      if (index >= deck.length) index = 0;
      isFlipped = false;
      renderCard();
      return;
    }
    advanceNext();
  }

  function markReview() {
    if (deck.length === 0) return;
    const word = deck[index];
    reviewSet.add(word.rank);
    knownSet.delete(word.rank);
    saveSet(KNOWN_KEY, knownSet);
    saveSet(REVIEW_KEY, reviewSet);

    if (window.playSoftTone) window.playSoftTone(340, 'sine', 0.12, 0.08);
    if (window.ZFStats && window.ZFStats.refresh) {
      window.ZFStats.refresh();
    }
    advanceNext();
  }

  function openLesson(num) {
    lessonFilter = String(num || '1');
    if (!initialized) {
      initialized = true;
      buildLessonOptions();
    }
    const sel = document.getElementById('vocabLessonSelect');
    if (sel) sel.value = lessonFilter;
    buildDeck();
    renderCard();
  }

  function reloadFromStorage() {
    knownSet = loadSet(KNOWN_KEY);
    reviewSet = loadSet(REVIEW_KEY);
    if (initialized) {
      if (lessonFilter === 'review') buildDeck();
      renderCard();
    }
  }

  document.addEventListener('keydown', (e) => {
    const view = document.getElementById('viewVocab');
    if (!view || !view.classList.contains('active')) return;
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return;

    if (e.code === 'Space' || e.key === 'Enter') {
      e.preventDefault();
      flipCard();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      nextCard();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prevCard();
    }
  });

  window.initVocabPage = function () {
    if (!initialized) {
      initialized = true;
      buildLessonOptions();
      buildDeck();
    }
    renderCard();
  };

  window.VOCAB = {
    setDirection,
    selectLesson,
    flipCard,
    prevCard,
    nextCard,
    shuffleDeck,
    speakCurrent,
    markKnown,
    markReview,
    openLesson,
    reloadFromStorage
  };
})();
