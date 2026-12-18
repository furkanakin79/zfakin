(function () {
  'use strict';

  const READ_KEY = 'zf_comics_read_v1';

  // Yeni ders eklemek için bu listeye 1 nesne eklemen yeterli!
  const DOCS = [
    {
      id: 'l1',
      num: 1,
      title: 'Ders 1 — Feyza & Mırmır: Okul Yolu',
      subtitle: 'İngilizce Kelime Macerası · 6 sayfa',
      pages: 6,
      size: '1,26 MB',
      cover: 'pdfs/covers/L1.jpg',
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
      url: 'pdfs/L3.pdf',
      filename: 'L3.pdf'
    }
  ];

  let activeDocId = 'l1';
  let viewMode = 'catalog'; // 'catalog' | 'reader'
  let filterMode = 'all';   // 'all' | 'unread' | 'read'
  let searchQuery = '';
  let readSet = loadReadSet();
  let initialized = false;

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

  function updateProgressBadge() {
    const badge = document.getElementById('notesProgressBadge');
    if (badge) {
      badge.textContent = `Okunan: ${readSet.size} / ${DOCS.length}`;
    }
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
    const openBtn = document.getElementById('notesOpenNewTabBtn');
    const dlBtn = document.getElementById('notesDownloadBtn');
    const readBtn = document.getElementById('notesReaderReadBtn');
    const prevBtn = document.getElementById('notesPrevBtn');
    const nextBtn = document.getElementById('notesNextBtn');
    const frame = document.getElementById('notesPdfFrame');

    if (titleEl) titleEl.textContent = doc.title;
    if (subEl) subEl.textContent = `${doc.subtitle} · ${doc.size}`;
    if (openBtn) openBtn.href = doc.url;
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

    if (frame && frame.dataset.loadedUrl !== doc.url) {
      frame.dataset.loadedUrl = doc.url;
      frame.src = doc.url + '#view=FitH';
    }

    updateProgressBadge();
  }

  function syncViews() {
    const catEl = document.getElementById('notesCatalogView');
    const readEl = document.getElementById('notesReaderView');
    if (catEl) catEl.style.display = viewMode === 'catalog' ? 'block' : 'none';
    if (readEl) readEl.style.display = viewMode === 'reader' ? 'block' : 'none';

    if (viewMode === 'catalog') {
      renderCatalog();
    } else {
      renderReader();
    }
  }

  window.initNotesPage = function () {
    if (!initialized) {
      initialized = true;
    }
    syncViews();
  };

  window.NOTES = {
    openDoc(id) {
      activeDocId = id;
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
        renderReader();
      }
    },
    nextDoc() {
      const idx = getDocIndex(activeDocId);
      if (idx < DOCS.length - 1) {
        activeDocId = DOCS[idx + 1].id;
        renderReader();
      }
    },
    toggleRead(id) {
      const targetId = id || activeDocId;
      if (readSet.has(targetId)) {
        readSet.delete(targetId);
      } else {
        readSet.add(targetId);
        if (window.confetti) window.confetti({ particleCount: 45, spread: 65, origin: { y: 0.6 } });
      }
      saveReadSet();
      if (viewMode === 'catalog') renderCatalog();
      else renderReader();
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
