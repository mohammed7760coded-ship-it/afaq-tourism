(function () {
  const destinations = Array.isArray(window.AFAQ_DESTINATIONS) ? window.AFAQ_DESTINATIONS : [];
  const featured = destinations.filter((d) => d.featured);
  const utils = window.AFAQ_UTILS;

  const state = {
    activeSlide: 0,
    autoplay: true,
    filter: 'all',
    search: '',
    onlyFavorites: false,
    timer: null,
    touchStartX: 0
  };

  const els = {
    navbar: document.getElementById('navbar'),
    slidesViewport: document.getElementById('slidesViewport'),
    heroText: document.getElementById('heroText'),
    thumbsStrip: document.getElementById('thumbsStrip'),
    slideCounter: document.getElementById('slideCounter'),
    progressFill: document.getElementById('progressFill'),
    prevSlideBtn: document.getElementById('prevSlideBtn'),
    nextSlideBtn: document.getElementById('nextSlideBtn'),
    toggleAutoplayBtn: document.getElementById('toggleAutoplayBtn'),
    autoplayIcon: document.getElementById('autoplayIcon'),
    filterPills: document.getElementById('filterPills'),
    searchInput: document.getElementById('searchInput'),
    destinationsGrid: document.getElementById('destinationsGrid'),
    galleryStrip: document.getElementById('galleryStrip'),
    favBadge: document.getElementById('favBadge'),
    favoritesFilterBtn: document.getElementById('favoritesFilterBtn'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    year: document.getElementById('year'),
    hero: document.getElementById('hero')
  };

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function updateFavBadge() {
    const count = utils.getFavorites().length;
    els.favBadge.textContent = count > 0 ? String(count) : '0';
    els.favBadge.dataset.count = String(count);
  }

  function renderSlides() {
    if (!featured.length) return;
    els.slidesViewport.innerHTML = featured.map((item, idx) => `
      <div class="slide ${idx === state.activeSlide ? 'is-active' : ''}" data-index="${idx}">
        <img class="slide-img" src="${item.coverImage}" alt="${utils.escapeHtml(item.title)}" ${idx === 0 ? 'loading="eager"' : 'loading="lazy"'} />
        <div class="slide-overlay"></div>
      </div>
    `).join('');

    els.slidesViewport.querySelectorAll('img').forEach((img) => {
      img.addEventListener('error', () => utils.applyFallback(img), { once: true });
    });

    els.thumbsStrip.innerHTML = featured.map((item, idx) => `
      <button class="thumb-card ${idx === state.activeSlide ? 'is-active' : ''}" type="button" data-slide="${idx}" aria-label="عرض ${utils.escapeHtml(item.title)}">
        <img src="${item.coverImage}" alt="${utils.escapeHtml(item.title)}" loading="lazy" />
        <span class="thumb-label">${utils.escapeHtml(item.title)}</span>
      </button>
    `).join('');

    els.thumbsStrip.querySelectorAll('img').forEach((img) => {
      img.addEventListener('error', () => utils.applyFallback(img), { once: true });
    });

    els.thumbsStrip.querySelectorAll('.thumb-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        goToSlide(Number(btn.dataset.slide));
      });
    });

    renderHeroContent();
    restartProgress();
  }

  function renderHeroContent() {
    const item = featured[state.activeSlide];
    if (!item) return;

    els.heroText.innerHTML = `
      <span class="eyebrow">✦ ${utils.escapeHtml(item.categoryLabel)} · ${utils.escapeHtml(item.country)}</span>
      <h1 class="hero-title">${utils.escapeHtml(item.title)}</h1>
      <p class="hero-subtitle">${utils.escapeHtml(item.summary)}</p>
      <div class="hero-meta">
        <span class="meta-pill">★ ${utils.escapeHtml(item.rating)} (${utils.escapeHtml(item.reviewsCount)})</span>
        <span class="meta-pill">${utils.escapeHtml(item.bestSeason)}</span>
        <span class="meta-pill">${utils.escapeHtml(item.temperature)}</span>
      </div>
      <div class="hero-cta-row">
        <a class="btn btn-primary" href="./details.html?id=${encodeURIComponent(item.id)}">
          استعراض الصور والتفاصيل
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </a>
        <a class="btn btn-ghost" href="#destinations">اكتشف كل الوجهات</a>
      </div>
    `;

    els.slideCounter.textContent = `${pad(state.activeSlide + 1)} / ${pad(featured.length)}`;

    els.slidesViewport.querySelectorAll('.slide').forEach((slide, idx) => {
      slide.classList.toggle('is-active', idx === state.activeSlide);
    });
    els.thumbsStrip.querySelectorAll('.thumb-card').forEach((thumb, idx) => {
      thumb.classList.toggle('is-active', idx === state.activeSlide);
      if (idx === state.activeSlide) {
        thumb.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    });
  }

  function restartProgress() {
    clearInterval(state.timer);
    els.progressFill.classList.remove('is-running');
    void els.progressFill.offsetWidth;
    if (state.autoplay) {
      els.progressFill.classList.add('is-running');
      state.timer = setInterval(() => {
        goToSlide(state.activeSlide + 1);
      }, 6500);
    }
  }

  function goToSlide(index) {
    if (!featured.length) return;
    state.activeSlide = (index + featured.length) % featured.length;
    renderHeroContent();
    restartProgress();
  }

  function renderDestinations() {
    const favorites = utils.getFavorites();
    const q = state.search.trim().toLowerCase();

    const filtered = destinations.filter((item) => {
      if (state.onlyFavorites && !favorites.includes(item.id)) return false;
      if (state.filter !== 'all' && item.category !== state.filter) return false;
      if (!q) return true;
      return [item.title, item.country, item.region, item.categoryLabel, item.summary]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });

    if (!filtered.length) {
      els.destinationsGrid.innerHTML = `
        <div class="empty-state">
          <h3>${state.onlyFavorites ? 'لا توجد وجهات محفوظة حالياً' : 'لم نعثر على نتائج مطابقة'}</h3>
          <p>${state.onlyFavorites ? 'اضغط على أيقونة القلب في أي بطاقة لإضافتها إلى مفضلتك.' : 'جرّب البحث بكلمة أخرى أو إعادة ضبط التصنيف.'}</p>
          <button class="btn btn-primary" id="resetFiltersBtn" type="button">عرض جميع الوجهات</button>
        </div>
      `;
      const resetBtn = document.getElementById('resetFiltersBtn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          state.filter = 'all';
          state.search = '';
          state.onlyFavorites = false;
          els.searchInput.value = '';
          els.filterPills.querySelectorAll('.pill-btn').forEach((b) => {
            b.classList.toggle('is-active', b.dataset.filter === 'all');
          });
          renderDestinations();
        });
      }
      return;
    }

    els.destinationsGrid.innerHTML = filtered.map((item) => {
      const isFav = favorites.includes(item.id);
      return `
        <article class="dest-card">
          <div class="dest-media">
            <a href="./details.html?id=${encodeURIComponent(item.id)}" aria-label="عرض تفاصيل ${utils.escapeHtml(item.title)}">
              <img src="${item.coverImage}" alt="${utils.escapeHtml(item.title)}" loading="lazy" />
            </a>
            <div class="dest-badges">
              <span class="tag-badge">${utils.escapeHtml(item.categoryLabel)}</span>
              <button class="fav-btn ${isFav ? 'is-active' : ''}" type="button" data-fav="${utils.escapeHtml(item.id)}" aria-label="${isFav ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                </svg>
              </button>
            </div>
          </div>
          <div class="dest-body">
            <div class="dest-top">
              <h3 class="dest-title">${utils.escapeHtml(item.title)}</h3>
              <span class="rating">★ ${utils.escapeHtml(item.rating)}</span>
            </div>
            <span class="dest-location">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3"></circle>
              </svg>
              ${utils.escapeHtml(item.country)} · ${utils.escapeHtml(item.duration)}
            </span>
            <p class="dest-summary">${utils.escapeHtml(item.summary)}</p>
            <div class="dest-footer">
              <span>${utils.escapeHtml(item.bestSeason)}</span>
              <a class="dest-link" href="./details.html?id=${encodeURIComponent(item.id)}">
                عرض الصور
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="15 18 9 12 15 6"></polyline>
                </svg>
              </a>
            </div>
          </div>
        </article>
      `;
    }).join('');

    els.destinationsGrid.querySelectorAll('img').forEach((img) => {
      img.addEventListener('error', () => utils.applyFallback(img), { once: true });
    });

    els.destinationsGrid.querySelectorAll('[data-fav]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const id = btn.dataset.fav;
        const list = utils.toggleFavorite(id);
        updateFavBadge();
        utils.showToast(list.includes(id) ? 'تمت إضافة الوجهة إلى المفضلة' : 'تمت إزالة الوجهة من المفضلة');
        renderDestinations();
      });
    });
  }

  function renderGalleryStrip() {
    els.galleryStrip.innerHTML = destinations.map((item) => `
      <a class="strip-tile" href="./details.html?id=${encodeURIComponent(item.id)}" aria-label="عرض معرض ${utils.escapeHtml(item.title)}">
        <img src="${item.coverImage}" alt="${utils.escapeHtml(item.title)}" loading="lazy" />
        <div class="strip-caption">
          <strong>${utils.escapeHtml(item.title)}</strong>
          <span>${item.gallery.length} صور عالية الدقة</span>
        </div>
      </a>
    `).join('');

    els.galleryStrip.querySelectorAll('img').forEach((img) => {
      img.addEventListener('error', () => utils.applyFallback(img), { once: true });
    });
  }

  function bindEvents() {
    window.addEventListener('scroll', () => {
      els.navbar.classList.toggle('is-scrolled', window.scrollY > 40);
    }, { passive: true });

    els.prevSlideBtn.addEventListener('click', () => goToSlide(state.activeSlide - 1));
    els.nextSlideBtn.addEventListener('click', () => goToSlide(state.activeSlide + 1));

    els.toggleAutoplayBtn.addEventListener('click', () => {
      state.autoplay = !state.autoplay;
      els.autoplayIcon.innerHTML = state.autoplay
        ? '<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>'
        : '<polygon points="5 3 19 12 5 21 5 3"></polygon>';
      restartProgress();
    });

    // Touch swipe for mobile slider
    els.hero.addEventListener('touchstart', (e) => {
      state.touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });
    els.hero.addEventListener('touchend', (e) => {
      const diff = e.changedTouches[0].screenX - state.touchStartX;
      if (Math.abs(diff) > 50) {
        goToSlide(diff > 0 ? state.activeSlide - 1 : state.activeSlide + 1);
      }
    }, { passive: true });

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return;
      if (e.key === 'ArrowLeft') goToSlide(state.activeSlide + 1);
      if (e.key === 'ArrowRight') goToSlide(state.activeSlide - 1);
    });

    els.filterPills.querySelectorAll('.pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.onlyFavorites = false;
        state.filter = btn.dataset.filter;
        els.filterPills.querySelectorAll('.pill-btn').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
        });
        renderDestinations();
      });
    });

    els.searchInput.addEventListener('input', (e) => {
      state.search = e.target.value;
      renderDestinations();
    });

    els.favoritesFilterBtn.addEventListener('click', () => {
      state.onlyFavorites = !state.onlyFavorites;
      document.getElementById('destinations').scrollIntoView({ behavior: 'smooth' });
      renderDestinations();
      utils.showToast(state.onlyFavorites ? 'يتم الآن عرض الوجهات المحفوظة' : 'تم عرض جميع الوجهات');
    });

    els.themeToggleBtn.addEventListener('click', () => {
      const next = utils.getTheme() === 'dark' ? 'light' : 'dark';
      utils.setTheme(next);
      utils.showToast(next === 'light' ? 'تم تفعيل المظهر الفاتح' : 'تم تفعيل المظهر الداكن');
    });
  }

  utils.setTheme(utils.getTheme());
  els.year.textContent = String(new Date().getFullYear());
  updateFavBadge();
  renderSlides();
  renderDestinations();
  renderGalleryStrip();
  bindEvents();
})();
