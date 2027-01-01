/* ==========================================================================
   AASHIYANA DECOR - SHARED SCRIPT
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {

  /* --- Clean Smooth Scroll for In-Page Anchors (prevents URL hash pollution) --- */
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      const targetId = this.getAttribute('href');
      if (targetId && targetId !== '#' && targetId.length > 1) {
        const targetEl = document.querySelector(targetId);
        if (targetEl) {
          e.preventDefault();
          targetEl.scrollIntoView({ behavior: 'smooth' });
        }
      }
    });
  });

  /* --- Mobile Navigation --- */
  const hamburger = document.getElementById('hamburger');
  const mobileNav = document.getElementById('mobileNav');
  if (hamburger && mobileNav) {
    const closeMenu = () => {
      hamburger.classList.remove('active');
      mobileNav.classList.remove('open');
      hamburger.setAttribute('aria-expanded', 'false');
    };

    hamburger.addEventListener('click', () => {
      const isOpen = mobileNav.classList.toggle('open');
      hamburger.classList.toggle('active', isOpen);
      hamburger.setAttribute('aria-expanded', String(isOpen));
    });

    mobileNav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileNav.classList.contains('open')) {
        closeMenu();
      }
    });
  }

  /* --- Scroll Progress & Header Shadow & Back to Top --- */
  const scrollProgress = document.getElementById('scrollProgress');
  const header = document.getElementById('header');
  const backToTop = document.getElementById('backToTop');

  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (scrollProgress && docHeight > 0) {
      const progress = (scrollY / docHeight) * 100;
      scrollProgress.style.width = progress + '%';
    }

    if (header) {
      if (scrollY > 50) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
    }

    if (backToTop) {
      if (scrollY > 400) {
        backToTop.classList.add('visible');
      } else {
        backToTop.classList.remove('visible');
      }
    }
  }, { passive: true });

  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* --- Tiles Showcase Search & Category Filter --- */
  const filterBtns = document.querySelectorAll('.tile-filter-btn');
  const tileCards = document.querySelectorAll('.tile-card');
  const tileSearch = document.getElementById('tileSearch');
  const tileCount = document.getElementById('tileCount');

  let activeCategory = 'all';
  let activeQuery = '';

  function applyTileFilters() {
    let visibleCount = 0;
    tileCards.forEach(card => {
      const cat = card.getAttribute('data-cat') || '';
      const name = (card.getAttribute('data-name') || '').toLowerCase();
      const sub = (card.getAttribute('data-sub') || '').toLowerCase();

      const matchesCat = (activeCategory === 'all' || cat === activeCategory || (activeCategory === 'bathroom' && (cat === 'leather120' || sub.includes('bathroom') || sub.includes('non-slip'))));
      const matchesSearch = !activeQuery || name.includes(activeQuery) || sub.includes(activeQuery);

      if (matchesCat && matchesSearch) {
        card.classList.remove('hidden');
        visibleCount++;
      } else {
        card.classList.add('hidden');
      }
    });

    if (tileCount) {
      tileCount.textContent = `Displaying ${visibleCount} tile${visibleCount === 1 ? '' : 's'}`;
    }
  }

  /* Cards glide to their new places when a filter is picked */
  function animateTileFilters() {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still || !document.startViewTransition || tileCards.length > 48) {
      applyTileFilters();
      return;
    }
    const nearby = Array.from(tileCards).filter(c => c.getBoundingClientRect().top < window.innerHeight * 2);
    nearby.forEach((c, i) => { c.style.viewTransitionName = `stone-${i}`; });
    const done = () => nearby.forEach(c => { c.style.viewTransitionName = ''; });
    document.startViewTransition(applyTileFilters).finished.then(done, done);
  }

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.getAttribute('data-filter');
      animateTileFilters();
    });
  });

  if (tileSearch) {
    tileSearch.addEventListener('input', (e) => {
      activeQuery = e.target.value.trim().toLowerCase();
      applyTileFilters();
    });
  }

  /* --- Interactive Lightbox Modal --- */
  const lightboxModal = document.getElementById('lightboxModal');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxTitle = document.getElementById('lightboxTitle');
  const lightboxSub = document.getElementById('lightboxSub');
  const lightboxWaBtn = document.getElementById('lightboxWaBtn');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');

  const inspectableSelector = '.tile-card, .granite-item, .swatch-item, .quartz-item, .gallery-item';
  let inspectableItems = [];
  let currentLightboxIdx = 0;

  function refreshInspectableItems() {
    inspectableItems = Array.from(document.querySelectorAll(inspectableSelector))
      .filter(el => !el.classList.contains('hidden'));
  }

  function openLightbox(index) {
    refreshInspectableItems();
    if (index < 0 || index >= inspectableItems.length) return;
    currentLightboxIdx = index;
    const item = inspectableItems[index];

    const src = item.getAttribute('data-src') || (item.querySelector('img') ? item.querySelector('img').src : '');
    const title = item.getAttribute('data-name') || item.querySelector('.tile-title, .granite-name, .swatch-label, .gallery-caption')?.textContent || 'Stone Sample';
    const sub = item.getAttribute('data-sub') || item.querySelector('.tile-subtitle, .granite-application')?.textContent || 'Aashiyana Decor Collection';

    if (lightboxImg) lightboxImg.src = src;
    if (lightboxTitle) lightboxTitle.textContent = title;
    if (lightboxSub) lightboxSub.textContent = sub;

    if (lightboxWaBtn) {
      const waMsg = encodeURIComponent(`Hi Aashiyana Decor, I am interested in availability and a quote for: ${title} (${sub}).`);
      lightboxWaBtn.href = `https://wa.me/919468634597?text=${waMsg}`;
    }

    if (typeof updateShortlistToggle === 'function') {
      updateShortlistToggle(title, sub);
    }

    if (lightboxModal) {
      lightboxModal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  }

  function closeLightbox() {
    if (lightboxModal) {
      lightboxModal.classList.remove('active');
      document.body.style.overflow = '';
    }
  }

  function nextLightbox() {
    refreshInspectableItems();
    if (!inspectableItems.length) return;
    currentLightboxIdx = (currentLightboxIdx + 1) % inspectableItems.length;
    openLightbox(currentLightboxIdx);
  }

  function prevLightbox() {
    refreshInspectableItems();
    if (!inspectableItems.length) return;
    currentLightboxIdx = (currentLightboxIdx - 1 + inspectableItems.length) % inspectableItems.length;
    openLightbox(currentLightboxIdx);
  }

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest(inspectableSelector);
    if (trigger) {
      refreshInspectableItems();
      const idx = inspectableItems.indexOf(trigger);
      if (idx !== -1) {
        openLightbox(idx);
      }
    }
  });

  if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
  if (lightboxPrev) lightboxPrev.addEventListener('click', prevLightbox);
  if (lightboxNext) lightboxNext.addEventListener('click', nextLightbox);

  if (lightboxModal) {
    lightboxModal.addEventListener('click', (e) => {
      if (e.target === lightboxModal) closeLightbox();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (lightboxModal && lightboxModal.classList.contains('active')) {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowRight') nextLightbox();
      if (e.key === 'ArrowLeft') prevLightbox();
    }
  });

  /* --- Persistent WhatsApp Sample Shortlist --- */
  const SHORTLIST_KEY = 'ad_shortlist_v1';
  let currentLightboxMeta = { title: '', sub: '' };

  function loadShortlist() {
    try {
      const raw = localStorage.getItem(SHORTLIST_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveShortlist(items) {
    try {
      localStorage.setItem(SHORTLIST_KEY, JSON.stringify(items));
    } catch (_) {
      /* Ignore storage quota/privacy errors */
    }
  }

  function ensureShortlistUI() {
    if (document.getElementById('adShortlistPill')) return;

    if (!document.getElementById('adShortlistStyle')) {
      const st = document.createElement('style');
      st.id = 'adShortlistStyle';
      st.textContent =
        '#adShortlistPill{position:fixed;left:24px;bottom:24px;z-index:999990;display:none;align-items:center;gap:8px;background:#15191A;color:#F5F6F4;border:1px solid #5C6566;border-radius:2px;padding:12px 18px;font:600 0.9rem/1 "Plus Jakarta Sans",sans-serif;box-shadow:0 8px 24px rgba(0,0,0,0.22);cursor:pointer;}' +
        '#adShortlistDrawer{position:fixed;inset:0;z-index:1000001;display:none;align-items:center;justify-content:center;background:rgba(17,17,19,0.62);padding:16px;}' +
        '@media (max-width:768px){#adShortlistPill{left:12px;bottom:calc(88px + env(safe-area-inset-bottom,0px));padding:10px 15px;}#adShortlistDrawer{align-items:flex-end;padding:12px 12px calc(92px + env(safe-area-inset-bottom,0px));}}';
      document.head.appendChild(st);
    }

    const pill = document.createElement('button');
    pill.type = 'button';
    pill.id = 'adShortlistPill';
    pill.setAttribute('aria-label', 'Open shortlisted samples');
    document.body.appendChild(pill);

    const drawer = document.createElement('div');
    drawer.id = 'adShortlistDrawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-label', 'Shortlisted stone and tile samples');
    drawer.innerHTML =
      '<div style="width:100%;max-width:480px;max-height:80vh;overflow-y:auto;background:#FFFFFF;border:1px solid #D3D9D5;border-radius:8px;padding:20px;box-shadow:0 16px 40px rgba(0,0,0,0.28);color:#15191A;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #D3D9D5;padding-bottom:12px;margin-bottom:12px;">' +
          '<h3 style="margin:0;font-size:1.15rem;">Sample Shortlist</h3>' +
          '<button type="button" id="adShortlistClose" aria-label="Close shortlist" style="background:none;border:none;font-size:1.4rem;line-height:1;cursor:pointer;color:#15191A;">&times;</button>' +
        '</div>' +
        '<div id="adShortlistList" style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px;"></div>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;">' +
          '<a id="adShortlistWa" href="#" target="_blank" rel="noopener" style="flex:1;min-width:200px;text-align:center;background:#1E7E45;color:#FFFFFF;text-decoration:none;font-weight:600;font-size:0.9rem;padding:12px 16px;border-radius:4px;">Send Shortlist on WhatsApp &rarr;</a>' +
          '<button type="button" id="adShortlistClear" style="background:#F5F6F4;color:#4C5556;border:1px solid #D3D9D5;font-size:0.85rem;padding:12px 14px;border-radius:4px;cursor:pointer;">Clear</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(drawer);

    pill.addEventListener('click', () => {
      renderShortlistDrawer();
      drawer.style.display = 'flex';
    });
    drawer.addEventListener('click', (e) => {
      if (e.target === drawer) drawer.style.display = 'none';
    });
    drawer.querySelector('#adShortlistClose').addEventListener('click', () => {
      drawer.style.display = 'none';
    });
    drawer.querySelector('#adShortlistClear').addEventListener('click', () => {
      saveShortlist([]);
      renderShortlistPill();
      renderShortlistDrawer();
      if (currentLightboxMeta.title) updateShortlistToggle(currentLightboxMeta.title, currentLightboxMeta.sub);
      document.dispatchEvent(new CustomEvent('ad:shortlist-changed'));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.style.display === 'flex') {
        drawer.style.display = 'none';
      }
    });
  }

  function renderShortlistPill() {
    ensureShortlistUI();
    const pill = document.getElementById('adShortlistPill');
    const items = loadShortlist();
    if (!items.length) {
      pill.style.display = 'none';
      return;
    }
    pill.style.display = 'inline-flex';
    pill.textContent = 'Shortlist (' + items.length + ')';
  }

  function renderShortlistDrawer() {
    const listEl = document.getElementById('adShortlistList');
    const waEl = document.getElementById('adShortlistWa');
    const items = loadShortlist();
    listEl.innerHTML = '';

    if (!items.length) {
      const empty = document.createElement('p');
      empty.style.cssText = 'margin:0;color:#4C5556;font-size:0.9rem;';
      empty.textContent = 'No samples shortlisted yet. Open any tile, marble, granite, or quartz preview and tap "+ Add to Shortlist".';
      listEl.appendChild(empty);
      waEl.style.display = 'none';
      return;
    }

    waEl.style.display = 'inline-block';
    const lines = ['Hi Aashiyana Decor, I shortlisted these samples on your website:'];
    items.forEach((it, idx) => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;background:#F5F6F4;border:1px solid #D3D9D5;border-radius:4px;';
      const info = document.createElement('div');
      const strong = document.createElement('div');
      strong.style.cssText = 'font-weight:600;font-size:0.9rem;';
      strong.textContent = it.title;
      const sub = document.createElement('div');
      sub.style.cssText = 'font-size:0.8rem;color:#4C5556;';
      sub.textContent = it.sub;
      info.appendChild(strong);
      info.appendChild(sub);

      const rm = document.createElement('button');
      rm.type = 'button';
      rm.textContent = 'Remove';
      rm.style.cssText = 'background:none;border:none;color:#8B2635;font-size:0.8rem;cursor:pointer;white-space:nowrap;';
      rm.addEventListener('click', () => {
        const next = loadShortlist().filter((x) => !(x.title === it.title && x.sub === it.sub));
        saveShortlist(next);
        renderShortlistPill();
        renderShortlistDrawer();
        if (currentLightboxMeta.title) updateShortlistToggle(currentLightboxMeta.title, currentLightboxMeta.sub);
        document.dispatchEvent(new CustomEvent('ad:shortlist-changed'));
      });

      row.appendChild(info);
      row.appendChild(rm);
      listEl.appendChild(row);
      lines.push((idx + 1) + '. ' + it.title + (it.sub ? ' (' + it.sub + ')' : ''));
    });

    lines.push('');
    lines.push('Please share availability and live quotes at your Gopalpura Bypass showroom.');
    waEl.href = 'https://wa.me/919468634597?text=' + encodeURIComponent(lines.join('\n'));
  }

  function updateShortlistToggle(title, sub) {
    currentLightboxMeta = { title: title || '', sub: sub || '' };
    if (!lightboxWaBtn || !lightboxWaBtn.parentElement) return;
    let btn = document.getElementById('lightboxShortlistBtn');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'lightboxShortlistBtn';
      btn.style.cssText = 'padding:10px 16px;font-size:0.85rem;font-weight:600;border-radius:4px;border:1px solid #A3432C;cursor:pointer;background:#F5F6F4;color:#15191A;';
      lightboxWaBtn.parentElement.insertBefore(btn, lightboxWaBtn);
      btn.addEventListener('click', () => {
        const cur = currentLightboxMeta;
        if (!cur.title) return;
        const items = loadShortlist();
        const exists = items.some((x) => x.title === cur.title && x.sub === cur.sub);
        const next = exists
          ? items.filter((x) => !(x.title === cur.title && x.sub === cur.sub))
          : items.concat([{ title: cur.title, sub: cur.sub }]);
        saveShortlist(next);
        renderShortlistPill();
        updateShortlistToggle(cur.title, cur.sub);
        showToast(exists ? 'Removed from your shortlist.' : 'Added to your WhatsApp shortlist.');
      });
    }
    const saved = loadShortlist().some((x) => x.title === title && x.sub === sub);
    btn.textContent = saved ? '✓ Shortlisted' : '+ Add to Shortlist';
    btn.style.background = saved ? '#15191A' : '#F5F6F4';
    btn.style.color = saved ? '#F5F6F4' : '#15191A';
  }

  renderShortlistPill();

  /* --- FAQ Accordion Toggle --- */
  document.querySelectorAll('.faq-question').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const isOpen = item.classList.contains('active');

      // Close all other FAQs in same accordion
      const accordion = item.closest('.faq-accordion');
      if (accordion) {
        accordion.querySelectorAll('.faq-item').forEach(other => {
          if (other !== item) other.classList.remove('active');
        });
      }

      item.classList.toggle('active', !isOpen);
      btn.setAttribute('aria-expanded', !isOpen);
    });
  });

  /* --- Shrinkable / Collapsible Footer (All Pages) --- */
  const siteFooter = document.querySelector('footer.site-footer, footer.atelier-footer, footer#footer');
  if (siteFooter && !siteFooter.dataset.collapsibleInit) {
    siteFooter.dataset.collapsibleInit = '1';
    const isAtelier = siteFooter.classList.contains('atelier-footer');

    const topStrip = siteFooter.querySelector('.footer-top-strip');
    const grid = siteFooter.querySelector('.atelier-footer-grid, .footer-grid');

    if (grid) {
      if (topStrip) topStrip.classList.add('footer-collapsible-part');
      grid.classList.add('footer-collapsible-part');

      const compactBar = document.createElement('div');
      compactBar.className = 'footer-compact-bar';
      compactBar.innerHTML = `
        <div class="footer-compact-info">
          <span class="footer-compact-brand">Aashiyana Decor &middot; Jaipur</span>
          <span class="footer-compact-meta">
            <span>Plot 8, Gopalpura Bypass, Mansarovar</span>
            <span>&middot;</span>
            <a href="tel:+919468634597">+91 94686 34597</a>
            <span>&middot;</span>
            <a href="https://wa.me/919468634597?text=Hi%20Aashiyana%20Decor%2C%20I%20am%20looking%20for%20a%20stone%20or%20tile%20quote." target="_blank" rel="noopener">WhatsApp</a>
          </span>
        </div>
        <div class="footer-compact-nav" aria-label="Quick footer links">
          <a href="/tiles">Tiles</a>
          <a href="/granite">Granite</a>
          <a href="/marble">Marble</a>
          <a href="/quartz">Specta Quartz</a>
          <a href="/blog">Blog</a>
          <a href="/sitemap">Directory</a>
          <a href="/contact">Contact</a>
        </div>
        <button type="button" class="footer-toggle-btn" aria-expanded="false">
          <span class="footer-toggle-label">Full Directory &amp; Showroom Info</span>
          <i class="fa-svg" aria-hidden="true"><svg focusable="false"><use href="#i-chevron-down"></use></svg></i>
        </button>
      `;

      const containerTarget = isAtelier
        ? siteFooter.querySelector('.atelier-footer-container')
        : (siteFooter.querySelector('.footer-main .container') || siteFooter);
      const bottomEl = siteFooter.querySelector('.atelier-footer-bottom, .footer-bottom');

      if (containerTarget) {
        if (bottomEl && bottomEl.parentElement === containerTarget) {
          containerTarget.insertBefore(compactBar, bottomEl);
        } else {
          containerTarget.appendChild(compactBar);
        }
      }

      siteFooter.classList.add('footer-is-collapsible');

      const toggleBtn = compactBar.querySelector('.footer-toggle-btn');
      const toggleLabel = compactBar.querySelector('.footer-toggle-label');
      if (toggleBtn && toggleLabel) {
        toggleBtn.addEventListener('click', () => {
          const expanded = siteFooter.classList.toggle('footer-expanded');
          toggleBtn.setAttribute('aria-expanded', String(expanded));
          toggleLabel.textContent = expanded ? 'Shrink Footer' : 'Full Directory & Showroom Info';
        });
      }
    }
  }

  /* --- Scroll-linked motion: sets --p from 0 to 1 on [data-scroll] blocks --- */
  const scrollBlocks = document.querySelectorAll('[data-scroll]');
  if (scrollBlocks.length && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let ticking = false;
    const updateScrollBlocks = () => {
      ticking = false;
      const vh = window.innerHeight;
      scrollBlocks.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) return;
        const pan = el.dataset.scroll === 'pan';
        const p = pan ? (vh - r.top) / (vh + r.height) : (vh * 0.9 - r.top) / (vh * 0.72);
        el.style.setProperty('--p', Math.min(Math.max(p, 0), 1).toFixed(3));
      });
    };
    const queueScrollBlocks = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateScrollBlocks);
      }
    };
    window.addEventListener('scroll', queueScrollBlocks, { passive: true });
    window.addEventListener('resize', queueScrollBlocks);
    updateScrollBlocks();
  }

  /* --- Scroll-Triggered Staggered Reveal Animations (Zero-CLS) --- */
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!prefersReduced && 'IntersectionObserver' in window) {
    const revealSelectors = [
      '.atelier-section-header',
      '.section-header',
      '.atelier-swatch-card',
      '.yard-city',
      '.buyer-card',
      '.buyer-table-wrap',
      '.granite-item',
      '.quartz-item',
      '.atelier-card',
      '.atelier-service-card',
      '.blog-card',
      '.tile-card',
      '.post-cta-banner',
      '.post-nav-card',
      '.sidebar-widget',
      '.post-callout',
      'details'
    ];
    const targets = document.querySelectorAll(revealSelectors.join(', '));
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const toObserve = [];

    targets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top > vh * 0.94) {
        // Stagger siblings inside the same grid/container
        const parent = el.parentElement;
        if (parent) {
          const idx = Array.prototype.indexOf.call(parent.children, el);
          const delay = Math.min(Math.max(idx, 0) % 4, 3) * 70;
          el.style.setProperty('--reveal-delay', `${delay}ms`);
        }
        el.classList.add('reveal-pending');
        toObserve.push(el);
      }
    });

    if (toObserve.length) {
      const show = (el, obs) => {
        el.classList.remove('reveal-pending');
        el.classList.add('reveal-visible');
        obs.unobserve(el);
        // Hand hover effects back to the card once it has arrived
        setTimeout(() => el.classList.remove('reveal-visible'), 1400);
      };
      const revealObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) show(entry.target, obs);
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
      // Fast scrolls and in-page jumps can skip past blocks: never leave those hidden
      window.addEventListener('scrollend', () => {
        document.querySelectorAll('.reveal-pending').forEach((el) => {
          if (el.getBoundingClientRect().top < window.innerHeight) show(el, revealObserver);
        });
      }, { passive: true });

      toObserve.forEach((el) => revealObserver.observe(el));
    }
  }
});

/* --- Lead Tracking (GA4) ---
   Blog share links (wa.me without our number) are not leads and are skipped.
   Sends whatsapp_click, call_click and directions_click for every matching link,
   and generate_lead for the contact form. Never include names, numbers or message text. */
function trackLead(eventName, params) {
  if (typeof window.gtag !== 'function') return;
  window.gtag('event', eventName, Object.assign({ page_path: window.location.pathname }, params));
}

document.addEventListener('click', (e) => {
  const link = e.target.closest && e.target.closest('a[href]');
  if (!link) return;
  const href = link.href;
  let eventName = '';
  if (href.startsWith('https://wa.me/919468634597')) eventName = 'whatsapp_click';
  else if (href.startsWith('tel:')) eventName = 'call_click';
  else if (/^https:\/\/(maps\.google\.com|(www\.)?google\.com\/maps|maps\.app\.goo\.gl)/.test(href)) eventName = 'directions_click';
  if (!eventName) return;
  trackLead(eventName, { link_text: link.textContent.trim().replace(/\s+/g, ' ').slice(0, 80) });
}, true);

/* --- WhatsApp Form Integration --- */
function sendViaWhatsApp() {
  const nameEl = document.getElementById('fName');
  const phoneEl = document.getElementById('fPhone');
  const emailEl = document.getElementById('fEmail');
  const catEl = document.getElementById('fCategory');
  const msgEl = document.getElementById('fMsg');

  const name = nameEl ? nameEl.value.trim() : '';
  const phone = phoneEl ? phoneEl.value.trim() : '';
  const email = emailEl ? emailEl.value.trim() : '';
  const category = catEl ? catEl.value : 'General Enquiry';
  const msg = msgEl ? msgEl.value.trim() : '';

  if (!name || !phone) {
    showToast('Please enter your Name and Mobile Number.');
    return;
  }

  let text = `*New Stone & Tile Enquiry - Aashiyana Decor*\n`;
  text += `👤 *Name:* ${name}\n`;
  text += `📞 *Phone:* ${phone}\n`;
  if (email) text += `✉️ *Email:* ${email}\n`;
  text += `🏷️ *Category:* ${category}\n`;
  if (msg) text += `📝 *Requirements:* ${msg}\n`;

  const waUrl = `https://wa.me/919468634597?text=${encodeURIComponent(text)}`;
  window.open(waUrl, '_blank', 'noopener,noreferrer');
  trackLead('generate_lead', { method: 'whatsapp_form', material: category });
  showEnquiryFollowUp(waUrl);
  showToast('Opening WhatsApp with your enquiry details...');
}

/* The enquiry only arrives once the visitor presses send in WhatsApp, so say so
   and offer another way through if WhatsApp did not open. */
function showEnquiryFollowUp(waUrl) {
  const form = document.getElementById('enquiryForm');
  if (!form) return;
  let box = document.getElementById('enquiryFollowUp');
  if (!box) {
    box = document.createElement('div');
    box.id = 'enquiryFollowUp';
    box.setAttribute('role', 'status');
    box.style.cssText = 'margin-top:20px;padding:18px 20px;background:#F5F6F4;border:1px solid #A3432C;border-radius:6px;color:#15191A;font-size:0.92rem;line-height:1.6;';
    form.appendChild(box);
  }
  box.innerHTML =
    '<strong>One more step: press send in WhatsApp.</strong>' +
    '<p style="margin:6px 0 14px;">We receive your enquiry only after you send the message. If WhatsApp did not open, use one of these:</p>' +
    '<div style="display:flex;gap:10px;flex-wrap:wrap;">' +
      '<a id="enquiryRetry" target="_blank" rel="noopener" style="flex:1;min-width:170px;text-align:center;background:#1E7E45;color:#FFFFFF;text-decoration:none;font-weight:600;padding:12px 16px;border-radius:4px;">Open WhatsApp again</a>' +
      '<a href="tel:+919468634597" style="flex:1;min-width:170px;text-align:center;background:#FFFFFF;color:#15191A;border:1px solid #D3D9D5;text-decoration:none;font-weight:600;padding:12px 16px;border-radius:4px;">Call +91 94686 34597</a>' +
    '</div>';
  box.querySelector('#enquiryRetry').href = waUrl;
  box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function handleFormSubmit(e) {
  e.preventDefault();
  sendViaWhatsApp();
}

function showToast(message) {
  const toast = document.getElementById('toastNotice');
  const toastMsg = document.getElementById('toastMsg');
  if (toast && toastMsg) {
    toastMsg.textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 4000);
  }
}

/* --- Vercel Web Analytics Fallback Initializer --- */
window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
if (!document.querySelector('script[src*="/_vercel/insights/script.js"]')) {
  const vaScript = document.createElement('script');
  vaScript.defer = true;
  vaScript.src = '/_vercel/insights/script.js';
  document.head.appendChild(vaScript);
}

/* --- Service Worker Registration (PWA & Offline Performance) --- */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* Silently ignore registration failure */
    });
  });
}
