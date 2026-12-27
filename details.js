(function () {
  const destinations = Array.isArray(window.AFAQ_DESTINATIONS) ? window.AFAQ_DESTINATIONS : [];
  const utils = window.AFAQ_UTILS;

  const params = new URLSearchParams(window.location.search);
  const requestedId = params.get('id');
  const destination = destinations.find((d) => d.id === requestedId) || destinations[0];

  const state = {
    activePhoto: 0,
    isZoomed: false,
    touchStartX: 0
  };

  const els = {
    backdropImg: document.getElementById('backdropImg'),
    mainStageImg: document.getElementById('mainStageImg'),
    stageViewport: document.getElementById('stageViewport'),
    stageCounter: document.getElementById('stageCounter'),
    stageCaption: document.getElementById('stageCaption'),
    stageCamera: document.getElementById('stageCamera'),
    detailThumbs: document.getElementById('detailThumbs'),
    infoPanel: document.getElementById('infoPanel'),
    relatedGrid: document.getElementById('relatedGrid'),
    saveDetailBtn: document.getElementById('saveDetailBtn'),
    saveDetailLabel: document.getElementById('saveDetailLabel'),
    shareDetailBtn: document.getElementById('shareDetailBtn'),
    openLightboxBtn: document.getElementById('openLightboxBtn'),
    lightbox: document.getElementById('lightbox'),
    lightboxImg: document.getElementById('lightboxImg'),
    lightboxCounter: document.getElementById('lightboxCounter'),
    lightboxCaption: document.getElementById('lightboxCaption'),
    lightboxMeta: document.getElementById('lightboxMeta'),
    lightboxPrevBtn: document.getElementById('lightboxPrevBtn'),
    lightboxNextBtn: document.getElementById('lightboxNextBtn'),
    lightboxZoomBtn: document.getElementById('lightboxZoomBtn'),
    closeLightboxBtn: document.getElementById('closeLightboxBtn'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    year: document.getElementById('year')
  };

  if (!destination) {
    document.getElementById('detailsLayout').innerHTML = `
      <div class="empty-state">
        <h3>تعذّر تحميل بيانات الوجهة</h3>
        <p>الرجاء العودة إلى الصفحة الرئيسية واختيار وجهة أخرى.</p>
        <a class="btn btn-primary" href="./index.html">العودة إلى الرئيسية</a>
      </div>
    `;
    return;
  }

  document.title = `${destination.title} | تفاصيل الصور - آفاق`;

  function updateSaveState() {
    const saved = utils.isFavorite(destination.id);
    els.saveDetailLabel.textContent = saved ? 'محفوظة' : 'حفظ';
    const svg = els.saveDetailBtn.querySelector('svg');
    if (svg) svg.setAttribute('fill', saved ? '#f43f5e' : 'none');
    if (svg) svg.setAttribute('stroke', saved ? '#f43f5e' : 'currentColor');
  }

  function renderPhoto(index) {
    const photos = destination.gallery || [];
    if (!photos.length) return;
    state.activePhoto = (index + photos.length) % photos.length;
    const current = photos[state.activePhoto];

    els.mainStageImg.style.opacity = '0.35';
    els.mainStageImg.dataset.fallbackApplied = 'false';
    els.mainStageImg.src = current.url;
    els.mainStageImg.alt = current.caption;
    els.mainStageImg.onload = () => {
      els.mainStageImg.style.opacity = '1';
    };
    els.mainStageImg.onerror = () => {
      utils.applyFallback(els.mainStageImg);
      els.mainStageImg.style.opacity = '1';
    };

    els.backdropImg.dataset.fallbackApplied = 'false';
    els.backdropImg.src = current.url;
    els.backdropImg.onerror = () => utils.applyFallback(els.backdropImg);

    els.stageCounter.textContent = `${state.activePhoto + 1} / ${photos.length}`;
    els.stageCaption.textContent = current.caption;
    els.stageCamera.textContent = `${current.camera}`;
    const locEl = document.getElementById('photoLocationMeta');
    if (locEl) locEl.textContent = current.location || destination.country;
    const camEl = document.getElementById('photoCameraMeta');
    if (camEl) camEl.textContent = current.camera || '';

    els.detailThumbs.querySelectorAll('.detail-thumb').forEach((btn, idx) => {
      btn.classList.toggle('is-active', idx === state.activePhoto);
    });

    if (els.lightbox.classList.contains('is-open')) {
      syncLightbox();
    }
  }

  function renderThumbs() {
    els.detailThumbs.innerHTML = destination.gallery.map((photo, idx) => `
      <button class="detail-thumb ${idx === state.activePhoto ? 'is-active' : ''}" type="button" data-photo="${idx}" aria-label="عرض صورة ${idx + 1}">
        <img src="${photo.url}" alt="${utils.escapeHtml(photo.caption)}" loading="lazy" />
      </button>
    `).join('');

    els.detailThumbs.querySelectorAll('img').forEach((img) => {
      img.addEventListener('error', () => utils.applyFallback(img), { once: true });
    });

    els.detailThumbs.querySelectorAll('.detail-thumb').forEach((btn) => {
      btn.addEventListener('click', () => renderPhoto(Number(btn.dataset.photo)));
    });
  }

  function renderInfoPanel() {
    const activePhoto = destination.gallery[state.activePhoto] || {};
    els.infoPanel.innerHTML = `
      <span class="section-kicker">${utils.escapeHtml(destination.categoryLabel)} · ${utils.escapeHtml(destination.country)}</span>
      <h1 class="info-title">${utils.escapeHtml(destination.title)}</h1>
      <p class="info-subtitle">${utils.escapeHtml(destination.subtitle)}</p>

      <div class="stats-grid">
        <div class="stat-box">
          <span class="stat-label">التقييم العالمي</span>
          <span class="stat-value">★ ${utils.escapeHtml(destination.rating)} (${utils.escapeHtml(destination.reviewsCount)})</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">أفضل موسم للزيارة</span>
          <span class="stat-value">${utils.escapeHtml(destination.bestSeason)}</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">المدة المقترحة</span>
          <span class="stat-value">${utils.escapeHtml(destination.duration)}</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">متوسط الحرارة</span>
          <span class="stat-value">${utils.escapeHtml(destination.temperature)}</span>
        </div>
      </div>

      <div class="tabs-bar" role="tablist" aria-label="تفاصيل الوجهة">
        <button class="tab-btn is-active" data-tab="overview" type="button" role="tab">نظرة عامة</button>
        <button class="tab-btn" data-tab="highlights" type="button" role="tab">أبرز التجارب</button>
        <button class="tab-btn" data-tab="tips" type="button" role="tab">نصائح السفر</button>
        <button class="tab-btn" data-tab="photo" type="button" role="tab">بيانات الصورة</button>
      </div>

      <div class="tab-panel is-active" data-panel="overview">
        <p style="color: var(--text-muted); line-height: 1.85; font-size: 0.98rem;">
          ${utils.escapeHtml(destination.description)}
        </p>
      </div>

      <div class="tab-panel" data-panel="highlights">
        <ul class="feature-list">
          ${destination.highlights.map((h) => `<li><span class="feature-dot"></span><span>${utils.escapeHtml(h)}</span></li>`).join('')}
        </ul>
      </div>

      <div class="tab-panel" data-panel="tips">
        <ul class="feature-list">
          ${destination.tips.map((t) => `<li><span class="feature-dot"></span><span>${utils.escapeHtml(t)}</span></li>`).join('')}
        </ul>
      </div>

      <div class="tab-panel" data-panel="photo">
        <ul class="feature-list">
          <li><span class="feature-dot"></span><span><strong>الموقع الجغرافي:</strong> <span id="photoLocationMeta">${utils.escapeHtml(activePhoto.location || destination.country)}</span></span></li>
          <li><span class="feature-dot"></span><span><strong>الإحداثيات:</strong> <span dir="ltr">${utils.escapeHtml(destination.coordinates)}</span></span></li>
          <li><span class="feature-dot"></span><span><strong>إعدادات العدسة:</strong> <span id="photoCameraMeta" dir="ltr">${utils.escapeHtml(activePhoto.camera || '')}</span></span></li>
        </ul>
      </div>
    `;

    els.infoPanel.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.tab;
        els.infoPanel.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
        els.infoPanel.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('is-active', p.dataset.panel === target));
      });
    });
  }

  function renderRelated() {
    const related = destinations.filter((d) => d.id !== destination.id).slice(0, 3);
    els.relatedGrid.innerHTML = related.map((item) => `
      <article class="dest-card">
        <div class="dest-media">
          <a href="./details.html?id=${encodeURIComponent(item.id)}">
            <img src="${item.coverImage}" alt="${utils.escapeHtml(item.title)}" loading="lazy" />
          </a>
          <div class="dest-badges">
            <span class="tag-badge">${utils.escapeHtml(item.categoryLabel)}</span>
          </div>
        </div>
        <div class="dest-body">
          <div class="dest-top">
            <h3 class="dest-title">${utils.escapeHtml(item.title)}</h3>
            <span class="rating">★ ${utils.escapeHtml(item.rating)}</span>
          </div>
          <p class="dest-summary">${utils.escapeHtml(item.summary)}</p>
          <div class="dest-footer">
            <span>${utils.escapeHtml(item.country)}</span>
            <a class="dest-link" href="./details.html?id=${encodeURIComponent(item.id)}">عرض التفاصيل ←</a>
          </div>
        </div>
      </article>
    `).join('');

    els.relatedGrid.querySelectorAll('img').forEach((img) => {
      img.addEventListener('error', () => utils.applyFallback(img), { once: true });
    });
  }

  function syncLightbox() {
    const current = destination.gallery[state.activePhoto];
    if (!current) return;
    state.isZoomed = false;
    els.lightboxImg.classList.remove('is-zoomed');
    els.lightboxImg.dataset.fallbackApplied = 'false';
    els.lightboxImg.src = current.url;
    els.lightboxImg.alt = current.caption;
    els.lightboxImg.onerror = () => utils.applyFallback(els.lightboxImg);
    els.lightboxCounter.textContent = `${state.activePhoto + 1} / ${destination.gallery.length}`;
    els.lightboxCaption.textContent = current.caption;
    els.lightboxMeta.textContent = `${current.location} · ${current.camera}`;
  }

  function openLightbox() {
    syncLightbox();
    els.lightbox.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    els.lightbox.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  function toggleZoom() {
    state.isZoomed = !state.isZoomed;
    els.lightboxImg.classList.toggle('is-zoomed', state.isZoomed);
  }

  function bindEvents() {
    els.stageViewport.addEventListener('click', openLightbox);
    els.stageViewport.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLightbox();
      }
    });
    els.openLightboxBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openLightbox();
    });
    els.closeLightboxBtn.addEventListener('click', closeLightbox);
    els.lightboxPrevBtn.addEventListener('click', () => renderPhoto(state.activePhoto - 1));
    els.lightboxNextBtn.addEventListener('click', () => renderPhoto(state.activePhoto + 1));
    els.lightboxZoomBtn.addEventListener('click', toggleZoom);
    els.lightboxImg.addEventListener('click', toggleZoom);

    els.lightbox.addEventListener('click', (e) => {
      if (e.target === els.lightbox) closeLightbox();
    });

    els.lightbox.addEventListener('touchstart', (e) => {
      state.touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });
    els.lightbox.addEventListener('touchend', (e) => {
      const diff = e.changedTouches[0].screenX - state.touchStartX;
      if (Math.abs(diff) > 50) {
        renderPhoto(diff > 0 ? state.activePhoto - 1 : state.activePhoto + 1);
      }
    }, { passive: true });

    document.addEventListener('keydown', (e) => {
      if (!els.lightbox.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') renderPhoto(state.activePhoto + 1);
      if (e.key === 'ArrowRight') renderPhoto(state.activePhoto - 1);
    });

    els.saveDetailBtn.addEventListener('click', () => {
      const list = utils.toggleFavorite(destination.id);
      updateSaveState();
      utils.showToast(list.includes(destination.id) ? 'تم حفظ الوجهة في المفضلة' : 'تمت إزالة الوجهة من المفضلة');
    });

    els.shareDetailBtn.addEventListener('click', async () => {
      const shareData = { title: destination.title, text: destination.summary, url: window.location.href };
      try {
        if (navigator.share) {
          await navigator.share(shareData);
        } else if (navigator.clipboard) {
          await navigator.clipboard.writeText(window.location.href);
          utils.showToast('تم نسخ رابط الوجهة بنجاح');
        } else {
          utils.showToast('يمكنك نسخ الرابط من شريط العنوان');
        }
      } catch {
        // User canceled share dialog
      }
    });

    els.themeToggleBtn.addEventListener('click', () => {
      const next = utils.getTheme() === 'dark' ? 'light' : 'dark';
      utils.setTheme(next);
      utils.showToast(next === 'light' ? 'تم تفعيل المظهر الفاتح' : 'تم تفعيل المظهر الداكن');
    });
  }

  utils.setTheme(utils.getTheme());
  els.year.textContent = String(new Date().getFullYear());
  renderThumbs();
  renderPhoto(0);
  renderInfoPanel();
  renderRelated();
  updateSaveState();
  bindEvents();
})();
