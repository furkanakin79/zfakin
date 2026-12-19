(function () {
  'use strict';

  const READ_KEY = 'zf_comics_read_v1';

  // comics.json yüklenemezse (ör. file:// ile açılış) yedek liste kullanılır
  const FALLBACK_DOCS = [
    {
      id: 'l1',
      num: 1,
      title: 'Ders 1 — Feyza & Mırmır: Okul Yolu',
      subtitle: 'İngilizce Kelime Macerası · 6 sayfa',
      pages: 6,
      size: '1,26 MB',
      cover: 'pdfs/covers/L1.jpg',
      pagesDir: 'pdfs/pages/L1',
      url: 'pdfs/L1.pdf',
      filename: 'L1.pdf'
    },
    {
      id: 'l2',
      num: 2,
      title: 'Ders 2 — Feyza & Mırmır: Güzel Bir Sabah',
      subtitle: 'İngilizce Kelime Macerası · 5 sayfa',
      pages: 5,
      size: '1,00 MB',
      cover: 'pdfs/covers/L2.jpg',
      pagesDir: 'pdfs/pages/L2',
      url: 'pdfs/L2.pdf',
      filename: 'L2.pdf'
    },
    {
      id: 'l3',
      num: 3,
      title: 'Ders 3 — Feyza & Mırmır: Sürpriz Harita Macerası',
      subtitle: 'İngilizce Kelime Macerası · 6 sayfa',
      pages: 6,
      size: '1,16 MB',
      cover: 'pdfs/covers/L3.jpg',
      pagesDir: 'pdfs/pages/L3',
      url: 'pdfs/L3.pdf',
      filename: 'L3.pdf'
    },
    {
      id: 'l4',
      num: 4,
      title: 'Ders 4 — Feyza & Mırmır: Kayıp Dolma Kalem',
      subtitle: 'İngilizce Kelime Macerası · 5 sayfa',
      pages: 5,
      size: '1,05 MB',
      cover: 'pdfs/covers/L4.jpg',
      pagesDir: 'pdfs/pages/L4',
      url: 'pdfs/L4.pdf',
      filename: 'L4.pdf'
    },
    {
      id: 'l5',
      num: 5,
      title: 'Ders 5 — Feyza & Mırmır: Park Macerası',
      subtitle: 'İngilizce Kelime Macerası · 6 sayfa',
      pages: 6,
      size: '1,31 MB',
      cover: 'pdfs/covers/L5.jpg',
      pagesDir: 'pdfs/pages/L5',
      url: 'pdfs/L5.pdf',
      filename: 'L5.pdf'
    },
    {
      id: 'l6',
      num: 6,
      title: 'Ders 6 — Feyza & Mırmır: Nehir Kenarındaki Dükkan',
      subtitle: 'İngilizce Kelime Macerası · 5 sayfa',
      pages: 5,
      size: '1,08 MB',
      cover: 'pdfs/covers/L6.jpg',
      pagesDir: 'pdfs/pages/L6',
      url: 'pdfs/L6.pdf',
      filename: 'L6.pdf'
    },
    {
      id: 'l7',
      num: 7,
      title: 'Ders 7 — Feyza & Mırmır: Sinema Macerası',
      subtitle: 'İngilizce Kelime Macerası · 5 sayfa',
      pages: 5,
      size: '1,03 MB',
      cover: 'pdfs/covers/L7.jpg',
      pagesDir: 'pdfs/pages/L7',
      url: 'pdfs/L7.pdf',
      filename: 'L7.pdf'
    },
    {
      id: 'l8',
      num: 8,
      title: 'Ders 8 — Feyza & Mırmır: Soğuk Bir Kış Günü',
      subtitle: 'İngilizce Kelime Macerası · 6 sayfa',
      pages: 6,
      size: '1,28 MB',
      cover: 'pdfs/covers/L8.jpg',
      pagesDir: 'pdfs/pages/L8',
      url: 'pdfs/L8.pdf',
      filename: 'L8.pdf'
    },
    {
      id: 'l9',
      num: 9,
      title: 'Ders 9 — Feyza & Mırmır: Parlak Kırmızı Taş',
      subtitle: 'İngilizce Kelime Macerası · 6 sayfa',
      pages: 6,
      size: '1,37 MB',
      cover: 'pdfs/covers/L9.jpg',
      pagesDir: 'pdfs/pages/L9',
      url: 'pdfs/L9.pdf',
      filename: 'L9.pdf'
    },
    {
      id: 'l10',
      num: 10,
      title: 'Ders 10 — Feyza & Mırmır: Kayıp Sayfa Macerası',
      subtitle: 'İngilizce Kelime Macerası · 6 sayfa',
      pages: 6,
      size: '1,28 MB',
      cover: 'pdfs/covers/L10.jpg',
      pagesDir: 'pdfs/pages/L10',
      url: 'pdfs/L10.pdf',
      filename: 'L10.pdf'
    }
  ];

  let DOCS = FALLBACK_DOCS.slice();
  let comicsLoaded = false;

  let activeDocId = 'l1';
  let currentPage = 1;
  let viewMode = 'catalog'; // 'catalog' | 'reader'
  let readLayout = 'single'; // 'single' | 'scroll'
  let filterMode = 'all';   // 'all' | 'unread' | 'read'
  let searchQuery = '';
  let isFullscreen = false;
  let readSet = loadReadSet();
  let initialized = false;
  let touchStartX = null;

  function loadReadSet() {
    try {
      const raw = localStorage.getItem(READ_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch (e) {
      return new Set();
    }
  }

  function saveReadSet() {
    try {
      localStorage.setItem(READ_KEY, JSON.stringify(Array.from(readSet)));
    } catch (e) {}
  }

  function getDoc(id) {
    return DOCS.find(d => d.id === id) || DOCS[0];
  }

  function getDocIndex(id) {
    const idx = DOCS.findIndex(d => d.id === id);
    return idx >= 0 ? idx : 0;
  }

  function pageUrl(doc, pageNum) {
    return `${doc.pagesDir}/${pageNum}.jpg`;
  }

  function updateProgressBadge() {
    const badge = document.getElementById('notesProgressBadge');
    if (badge) {
      badge.textContent = `Okunan: ${readSet.size} / ${DOCS.length}`;
    }
  }

  function buildPagesHtml(doc, inFullscreen) {
    if (readLayout === 'scroll') {
      let imgs = '';
      for (let p = 1; p <= doc.pages; p++) {
        imgs += `
          <div class="notes-scroll-page">
            <img src="${pageUrl(doc, p)}" alt="${doc.title} - Sayfa ${p}" class="notes-page-img" loading="lazy">
            <span class="notes-page-chip">Sayfa ${p} / ${doc.pages}</span>
          </div>
        `;
      }
      return `<div class="notes-scroll-strip">${imgs}</div>`;
    }

    const prevDisabled = currentPage <= 1 ? 'disabled' : '';
    const nextDisabled = currentPage >= doc.pages ? 'disabled' : '';
    return `
      <div class="notes-single-stage ${inFullscreen ? 'fs' : ''}">
        <img src="${pageUrl(doc, currentPage)}" alt="${doc.title} - Sayfa ${currentPage}" class="notes-page-img single">
        <div class="notes-page-controls">
          <button class="btn btn-secondary notes-page-btn" onclick="NOTES.prevPage()" ${prevDisabled}>◀ Önceki Sayfa</button>
          <span class="notes-page-indicator">Sayfa ${currentPage} / ${doc.pages}</span>
          <button class="btn btn-primary notes-page-btn" onclick="NOTES.nextPage()" ${nextDisabled}>Sonraki Sayfa ▶</button>
        </div>
      </div>
    `;
  }

  function attachSwipeHandlers(el) {
    if (!el) return;
    el.ontouchstart = (e) => {
      if (readLayout !== 'single' || !e.touches || e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
    };
    el.ontouchend = (e) => {
      if (readLayout !== 'single' || touchStartX === null || !e.changedTouches || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) > 55) {
        if (dx < 0) window.NOTES.nextPage();
        else window.NOTES.prevPage();
      }
    };
  }

  function renderCatalog() {
    const grid = document.getElementById('notesCatalogGrid');
    if (!grid) return;

    const q = searchQuery.trim().toLowerCase();
    const filtered = DOCS.filter(d => {
      const isRead = readSet.has(d.id);
      if (filterMode === 'read' && !isRead) return false;
      if (filterMode === 'unread' && isRead) return false;
      if (q) {
        const hay = `${d.num} ${d.title} ${d.subtitle} ${d.filename}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      grid.innerHTML = `<div class="notes-empty-state">Aradığın kriterlere uygun çizgi roman bulunamadı. 🔍</div>`;
      return;
    }

    grid.innerHTML = filtered.map(d => {
      const isRead = readSet.has(d.id);
      return `
        <article class="notes-comic-card ${isRead ? 'is-read' : ''}">
          <div class="notes-cover-wrap" onclick="NOTES.openDoc('${d.id}')">
            <img src="${d.cover}" alt="${d.title}" class="notes-cover-img" loading="lazy">
            <span class="notes-num-badge">Ders ${d.num}</span>
            ${isRead ? `<span class="notes-read-ribbon">✅ Okundu</span>` : ''}
          </div>
          <div class="notes-card-body">
            <h4 class="notes-card-title" onclick="NOTES.openDoc('${d.id}')">${d.title}</h4>
            <div class="notes-card-meta">${d.pages} sayfa · ${d.size}</div>
            <div class="notes-card-actions">
              <button class="btn btn-primary notes-open-btn" onclick="NOTES.openDoc('${d.id}')">📖 Oku</button>
              <button class="notes-check-btn ${isRead ? 'checked' : ''}" onclick="NOTES.toggleRead('${d.id}')" title="Okundu olarak işaretle">
                ${isRead ? '✅ Okudum' : '○ Okudum'}
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    updateProgressBadge();
  }

  function renderReader() {
    const doc = getDoc(activeDocId);
    const idx = getDocIndex(doc.id);
    const isRead = readSet.has(doc.id);

    const titleEl = document.getElementById('notesDocTitle');
    const subEl = document.getElementById('notesDocSub');
    const dlBtn = document.getElementById('notesDownloadBtn');
    const readBtn = document.getElementById('notesReaderReadBtn');
    const prevBtn = document.getElementById('notesPrevBtn');
    const nextBtn = document.getElementById('notesNextBtn');
    const stageEl = document.getElementById('notesPagesStage');

    if (titleEl) titleEl.textContent = doc.title;
    if (subEl) subEl.textContent = `${doc.subtitle} · ${doc.size}`;
    if (dlBtn) {
      dlBtn.href = doc.url;
      dlBtn.download = doc.filename;
    }
    if (readBtn) {
      readBtn.textContent = isRead ? '✅ Okudum' : '○ Okudum İşaretle';
      readBtn.classList.toggle('checked', isRead);
    }
    if (prevBtn) prevBtn.disabled = idx <= 0;
    if (nextBtn) nextBtn.disabled = idx >= DOCS.length - 1;

    document.querySelectorAll('#viewNotes .notes-layout-btn, #notesFullscreenOverlay .notes-layout-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.layout === readLayout);
    });

    if (stageEl) {
      stageEl.innerHTML = buildPagesHtml(doc, false);
      attachSwipeHandlers(stageEl);
    }

    if (isFullscreen) {
      renderFullscreen();
    }

    updateProgressBadge();
  }

  function renderFullscreen() {
    const overlay = document.getElementById('notesFullscreenOverlay');
    const body = document.getElementById('notesFsBody');
    const title = document.getElementById('notesFsTitle');
    const readBtn = document.getElementById('notesFsReadBtn');
    if (!overlay || !body) return;

    const doc = getDoc(activeDocId);
    const isRead = readSet.has(doc.id);

    overlay.classList.toggle('open', isFullscreen);
    document.body.style.overflow = isFullscreen ? 'hidden' : '';

    if (title) title.textContent = `${doc.title}`;
    if (readBtn) {
      readBtn.textContent = isRead ? '✅ Okudum' : '○ Okudum';
      readBtn.classList.toggle('checked', isRead);
    }

    if (isFullscreen) {
      body.innerHTML = buildPagesHtml(doc, true);
      body.scrollTop = 0;
      attachSwipeHandlers(body);
    }
  }

  function syncViews() {
    const catEl = document.getElementById('notesCatalogView');
    const readEl = document.getElementById('notesReaderView');
    if (catEl) catEl.style.display = viewMode === 'catalog' ? 'block' : 'none';
    if (readEl) readEl.style.display = viewMode === 'reader' ? 'block' : 'none';

    if (viewMode === 'catalog') {
      isFullscreen = false;
      renderFullscreen();
      renderCatalog();
    } else {
      renderReader();
    }
  }

  document.addEventListener('keydown', (e) => {
    if (!isFullscreen) return;
    if (e.key === 'Escape') {
      window.NOTES.closeFullscreen();
    } else if (readLayout === 'single' && e.key === 'ArrowRight') {
      window.NOTES.nextPage();
    } else if (readLayout === 'single' && e.key === 'ArrowLeft') {
      window.NOTES.prevPage();
    }
  });

  function loadComicsCatalog() {
    if (comicsLoaded) return;
    comicsLoaded = true;
    fetch('./comics.json?v=6.1')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          DOCS = data;
          if (!DOCS.some(d => d.id === activeDocId)) activeDocId = DOCS[0].id;
          syncViews();
          if (window.ZFStats && window.ZFStats.refresh) window.ZFStats.refresh();
        }
      })
      .catch(() => {});
  }

  window.initNotesPage = function () {
    if (!initialized) {
      initialized = true;
      loadComicsCatalog();
    }
    syncViews();
  };

  window.NOTES = {
    openDoc(id) {
      activeDocId = id;
      currentPage = 1;
      viewMode = 'reader';
      syncViews();
    },
    backToCatalog() {
      viewMode = 'catalog';
      syncViews();
    },
    prevDoc() {
      const idx = getDocIndex(activeDocId);
      if (idx > 0) {
        activeDocId = DOCS[idx - 1].id;
        currentPage = 1;
        renderReader();
      }
    },
    nextDoc() {
      const idx = getDocIndex(activeDocId);
      if (idx < DOCS.length - 1) {
        activeDocId = DOCS[idx + 1].id;
        currentPage = 1;
        renderReader();
      }
    },
    prevPage() {
      if (currentPage > 1) {
        currentPage--;
        renderReader();
      }
    },
    nextPage() {
      const doc = getDoc(activeDocId);
      if (currentPage < doc.pages) {
        currentPage++;
        renderReader();
      }
    },
    setLayout(layout) {
      readLayout = layout;
      renderReader();
    },
    openFullscreen() {
      isFullscreen = true;
      renderFullscreen();
    },
    closeFullscreen() {
      isFullscreen = false;
      renderFullscreen();
    },
    toggleRead(id) {
      const targetId = id || activeDocId;
      if (readSet.has(targetId)) {
        readSet.delete(targetId);
      } else {
        readSet.add(targetId);
        if (window.ZFStats && window.ZFStats.addStar) window.ZFStats.addStar(2);
        if (window.confetti) window.confetti({ particleCount: 45, spread: 65, origin: { y: 0.6 } });
      }
      saveReadSet();
      if (window.ZFStats && window.ZFStats.refresh) window.ZFStats.refresh();
      if (viewMode === 'catalog') renderCatalog();
      else renderReader();
    },
    openLessonVocab() {
      const doc = getDoc(activeDocId);
      if (isFullscreen) {
        isFullscreen = false;
        renderFullscreen();
      }
      if (window.openVocabForLesson && doc && doc.num) {
        window.openVocabForLesson(doc.num);
      }
    },
    reloadFromStorage() {
      readSet = loadReadSet();
      if (initialized) syncViews();
    },
    setFilter(f) {
      filterMode = f;
      document.querySelectorAll('#viewNotes .notes-filter-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.filter === f);
      });
      renderCatalog();
    },
    onSearch(val) {
      searchQuery = val || '';
      renderCatalog();
    }
  };
})();
