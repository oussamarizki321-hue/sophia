import { api } from './api.js';
import { t, pickField, getLang, translateResourceType, translateLevel } from './i18n.js';
import {
  escapeHtml,
  showToast,
  openAuthModal,
  openBookingModal,
  bindLessonVideoPlayer,
  renderLessonVideoPlayer,
} from './components.js';

function getSiteLogoUrl(settings) {
  const configuredUrl = settings.logo_url;
  if (
    !configuredUrl ||
    ['/images/sofia-logo.jpg', '/images/sophia-logo-round.svg'].includes(configuredUrl)
  ) {
    return '/images/sophia-logo.jpg';
  }
  return configuredUrl;
}

function priceLabel(item) {
  return item.pricing_type === 'PAID'
    ? `${escapeHtml(t('price_label'))}: ${Number(item.price_mad || 0)} ${escapeHtml(t('currency_mad'))}`
    : `${escapeHtml(t('price_label'))}: ${escapeHtml(t('price_free'))}`;
}

function safeHttpUrl(value) {
  if (!value) return '';
  try {
    const url = new URL(value, window.location.origin);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch {
    return '';
  }
}

export function renderNavbar({ bootstrap, route, onNavigate, onChangeLang, onLogoClick, onOpenAuth, onLogout }) {
  const { settings, auth } = bootstrap;
  const currentLang = getLang();
  const siteName = settings.site_name || 'SOFIA LANGUAGES';
  const logoUrl = getSiteLogoUrl(settings);

  const authButtons = auth.authenticated
    ? `
      ${
        auth.role === 'admin'
          ? `<button class="btn btn-gold btn-sm" data-nav="/admin">${escapeHtml(t('btn_admin_panel'))}</button>`
          : `<button class="btn btn-primary btn-sm" data-nav="/dashboard">${escapeHtml(t('btn_dashboard'))}</button>`
      }
      <button class="btn btn-outline btn-sm" id="nav-logout-btn">${escapeHtml(t('btn_logout'))}</button>
    `
    : `
      <button class="btn btn-outline btn-sm" id="nav-login-btn">${escapeHtml(t('btn_login'))}</button>
      <button class="btn btn-primary btn-sm" id="nav-register-btn">${escapeHtml(t('btn_register'))}</button>
    `;

  return `
    <header class="navbar">
      <div class="container navbar-inner">
        <div class="brand" id="sofia-brand-trigger" role="button" tabindex="0" aria-label="${escapeHtml(siteName)}" title="${escapeHtml(siteName)}">
          <img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(siteName)}" class="brand-logo" />
          <div class="brand-text">
            <span class="brand-name">${escapeHtml(siteName)}</span>
            <span class="brand-sub">${escapeHtml(pickField(settings, 'welcome_message'))}</span>
          </div>
        </div>

        <nav class="nav-links" aria-label="${escapeHtml(t('aria_main_navigation'))}">
          <a href="#/" class="nav-link ${route === '/' ? 'active' : ''}" data-nav="/">${escapeHtml(t('nav_home'))}</a>
          <a href="#languages" class="nav-link" data-scroll="languages">${escapeHtml(t('nav_languages'))}</a>
          <a href="#courses" class="nav-link" data-scroll="courses">${escapeHtml(t('nav_courses'))}</a>
          <a href="#recorded" class="nav-link" data-scroll="recorded">${escapeHtml(t('nav_recorded'))}</a>
          <a href="#resources" class="nav-link" data-scroll="resources">${escapeHtml(t('nav_resources'))}</a>
          <a href="#live" class="nav-link" data-scroll="live">${escapeHtml(t('nav_live'))}</a>
          <a href="#contact" class="nav-link" data-scroll="contact">${escapeHtml(t('nav_contact'))}</a>
        </nav>

        <div class="nav-actions">
          <div class="lang-switcher" role="group" aria-label="${escapeHtml(t('aria_language_switcher'))}">
            <button class="lang-btn ${currentLang === 'ar' ? 'active' : ''}" data-set-lang="ar">AR</button>
            <button class="lang-btn ${currentLang === 'fr' ? 'active' : ''}" data-set-lang="fr">FR</button>
            <button class="lang-btn ${currentLang === 'en' ? 'active' : ''}" data-set-lang="en">EN</button>
          </div>
          <button class="theme-toggle" data-theme-toggle aria-label="${escapeHtml(t(typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'dark' ? 'theme_to_light' : 'theme_to_dark'))}">
            ${typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'dark' ? '☀️' : '🌙'}
          </button>
          <div class="desktop-only">
            ${authButtons}
          </div>
          <button class="mobile-menu-btn" id="mobile-menu-toggle" aria-label="${escapeHtml(t('aria_menu'))}">☰</button>
        </div>
      </div>

      <div class="mobile-drawer" id="mobile-drawer">
        <a href="#/" class="nav-link" data-nav="/">${escapeHtml(t('nav_home'))}</a>
        <a href="#languages" class="nav-link" data-scroll="languages">${escapeHtml(t('nav_languages'))}</a>
        <a href="#courses" class="nav-link" data-scroll="courses">${escapeHtml(t('nav_courses'))}</a>
        <a href="#recorded" class="nav-link" data-scroll="recorded">${escapeHtml(t('nav_recorded'))}</a>
        <a href="#resources" class="nav-link" data-scroll="resources">${escapeHtml(t('nav_resources'))}</a>
        <a href="#live" class="nav-link" data-scroll="live">${escapeHtml(t('nav_live'))}</a>
        <a href="#contact" class="nav-link" data-scroll="contact">${escapeHtml(t('nav_contact'))}</a>
        <div class="mobile-drawer-actions" style="display:flex;gap:8px;flex-wrap:wrap;padding-top:8px;border-top:1px solid var(--border);">
          ${authButtons}
        </div>
      </div>
    </header>
  `;
}

export function renderHomePage({ bootstrap, selectedLanguageId, onSelectLanguage, onRefresh }) {
  const { settings, languages, courses, recorded_lessons, live_lessons, resources = [], auth } = bootstrap;
  const customJson = settings.custom_translations_json || '{}';
  const availableResources = resources.filter((resource) => resource.is_unlocked && resource.url);

  const filteredCourses = selectedLanguageId
    ? courses.filter((c) => Number(c.language_id) === Number(selectedLanguageId))
    : courses;

  const contactAddress = pickField(settings, 'contact_address') || settings.contact_address || '';
  const rawHeroTitle = pickField(settings, 'hero_title') || '';
  const dashIdx = rawHeroTitle.indexOf('—');
  const heroTitleHtml =
    dashIdx !== -1
      ? `<span class="hero-gold">${escapeHtml(rawHeroTitle.slice(0, dashIdx).trim())}</span><span class="hero-title-separator"> — </span><br><span class="hero-title-secondary">${escapeHtml(rawHeroTitle.slice(dashIdx + 1).trim())}</span>`
      : escapeHtml(rawHeroTitle);

  const heroBgUrl =
    getLang() === 'ar' && (!settings.hero_image_url || settings.hero_image_url === '/images/hero-banner.jpg')
      ? '/images/hero-banner-ar.jpg'
      : settings.hero_image_url || '/images/hero-banner.jpg';

  return `
    <main>
      <!-- HERO -->
      <section class="hero">
        <div class="hero-bg-layer" style="background-image: url('${escapeHtml(heroBgUrl)}')"></div>
        <div class="container hero-main-area">
          <div class="hero-content-wrap">
            <div class="hero-tagline">✨ ${escapeHtml(pickField(settings, 'welcome_message'))}</div>
            <h1>${heroTitleHtml}</h1>
            <p class="hero-subtitle">${escapeHtml(pickField(settings, 'hero_subtitle'))}</p>
          </div>
          <div class="hero-cta">
            <button class="btn btn-gold" id="hero-start-btn">▶ ${escapeHtml(t('btn_start_learning', customJson))} ›</button>
            <button class="btn btn-outline-light" id="hero-book-btn">📅 ${escapeHtml(t('btn_book_lesson', customJson))} ›</button>
          </div>
        </div>
        <div class="hero-bottom-bar">
          <div class="container">
            <div class="hero-highlights">
              <div class="hero-stat">🎥 ${escapeHtml(t('hero_stat_1', customJson))}</div>
              <div class="hero-stat">🌍 ${escapeHtml(t('hero_stat_2', customJson))}</div>
              <div class="hero-stat">🏆 ${escapeHtml(t('hero_stat_3', customJson))}</div>
              <div class="hero-stat">📈 ${escapeHtml(t('hero_stat_4', customJson))}</div>
            </div>
          </div>
        </div>
        <div class="hero-bottom-bar-mobile">
          <div class="container">
            <div class="hero-highlights">
              <div class="hero-stat">
                <svg class="hero-stat-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M3 14v-2a9 9 0 0 1 18 0v2" />
                  <path d="M5 13h2v7H6a3 3 0 0 1-3-3v-1a3 3 0 0 1 2-3Z" />
                  <path d="M19 13h-2v7h1a3 3 0 0 0 3-3v-1a3 3 0 0 0-2-3Z" />
                </svg>
                <span>${escapeHtml(t('hero_mobile_stat_support', customJson))}</span>
              </div>
              <div class="hero-stat">
                <svg class="hero-stat-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="12" cy="8" r="6" />
                  <path d="m8 13-1 9 5-3 5 3-1-9" />
                  <path d="m10 8 1.3 1.3L14 7" />
                </svg>
                <span>${escapeHtml(t('hero_mobile_stat_certificates', customJson))}</span>
              </div>
              <div class="hero-stat">
                <svg class="hero-stat-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18M5.6 6.5h12.8M5.6 17.5h12.8" />
                </svg>
                <span>${escapeHtml(t('hero_mobile_stat_languages', customJson))}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- LANGUAGES -->
      <section class="section" id="languages">
        <div class="container">
          <div class="section-header">
            <span class="section-eyebrow">${escapeHtml(t('sec_languages_eyebrow', customJson))}</span>
            <h2>${escapeHtml(t('sec_languages_title', customJson))}</h2>
            <p>${escapeHtml(t('sec_languages_sub', customJson))}</p>
          </div>
          <div class="grid-4">
            ${languages
              .map(
                (lang) => `
              <article class="card">
                <div class="card-top">
                  <span class="lang-flag">${escapeHtml(lang.flag || '🌐')}</span>
                  <span class="badge badge-level">${escapeHtml(lang.code.toUpperCase())}</span>
                </div>
                <h3 class="card-title">${escapeHtml(pickField(lang, 'name'))}</h3>
                <p class="card-desc">${escapeHtml(pickField(lang, 'description'))}</p>
                <div class="card-footer">
                  <button class="btn btn-outline btn-sm" data-filter-lang="${lang.id}">${escapeHtml(t('btn_explore_courses', customJson))}</button>
                </div>
              </article>
            `
              )
              .join('')}
          </div>
        </div>
      </section>

      <!-- COURSES -->
      <section class="section section-alt" id="courses">
        <div class="container">
          <div class="section-header">
            <span class="section-eyebrow">${escapeHtml(t('sec_courses_eyebrow', customJson))}</span>
            <h2>${escapeHtml(t('sec_courses_title', customJson))}</h2>
            <p>${escapeHtml(t('sec_courses_sub', customJson))}</p>
          </div>
          <div class="filter-pills">
            <button class="filter-pill ${!selectedLanguageId ? 'active' : ''}" data-filter-lang="">${escapeHtml(t('btn_all', customJson))}</button>
            ${languages
              .map(
                (l) => `
              <button class="filter-pill ${Number(selectedLanguageId) === l.id ? 'active' : ''}" data-filter-lang="${l.id}">
                ${escapeHtml(l.flag)} ${escapeHtml(pickField(l, 'name'))}
              </button>
            `
              )
              .join('')}
          </div>
          <div class="grid-2 course-grid">
            ${filteredCourses
              .map(
                (c) => `
              <article class="card">
                <div class="card-top">
                  <span class="badge badge-level">${escapeHtml(c.language_flag)} ${escapeHtml(pickField(c, 'language_name'))} • ${escapeHtml(translateLevel(c.level))}</span>
                </div>
                <h3 class="card-title">${escapeHtml(pickField(c, 'title'))}</h3>
                <p class="card-desc">${escapeHtml(pickField(c, 'description'))}</p>
                <div class="card-footer">
                  <button class="btn btn-primary btn-sm" data-enroll-course="${c.id}">
                    ${escapeHtml(t('btn_enroll', customJson))}
                  </button>
                  <button class="btn btn-outline btn-sm" data-book-course="${c.id}">📅 ${escapeHtml(t('btn_book_lesson', customJson))}</button>
                </div>
                <a class="btn btn-outline btn-sm course-detail-link" href="/courses/${c.id}" data-nav="/courses/${c.id}">${escapeHtml(t('btn_details', customJson))}</a>
              </article>
            `
              )
              .join('')}
          </div>
        </div>
      </section>

      <!-- RECORDED LESSONS -->
      <section class="section" id="recorded">
        <div class="container">
          <div class="section-header">
            <span class="section-eyebrow">${escapeHtml(t('sec_recorded_eyebrow', customJson))}</span>
            <h2>${escapeHtml(t('sec_recorded_title', customJson))}</h2>
            <p>${escapeHtml(t('sec_recorded_sub', customJson))}</p>
          </div>
          <div class="grid-3">
            ${recorded_lessons
              .map(
                (rl) => `
              <article class="card">
                <div class="card-top">
                  <span class="badge badge-level">🎬 ${Number(rl.duration_minutes)} ${escapeHtml(t('minutes', customJson))}</span>
                </div>
                <h3 class="card-title">${escapeHtml(pickField(rl, 'title'))}</h3>
                <p style="font-size:0.82rem;color:var(--purple);font-weight:700;margin:0;">${escapeHtml(pickField(rl, 'course_title'))}</p>
                <p class="card-desc">${escapeHtml(pickField(rl, 'description'))}</p>
                <div class="card-footer">
                  <a class="btn btn-primary btn-sm mobile-lesson-watch" href="/lessons/${rl.id}" data-nav="/lessons/${rl.id}">
                    ▶ ${escapeHtml(t('btn_watch_lesson', customJson))}
                  </a>
                  <a class="btn btn-primary btn-sm desktop-lesson-detail" href="/lessons/${rl.id}" data-nav="/lessons/${rl.id}">
                    ▶ ${escapeHtml(t('btn_details', customJson))}
                  </a>
                </div>
              </article>
            `
              )
              .join('')}
          </div>
        </div>
      </section>

      <!-- EDUCATIONAL RESOURCES -->
      <section class="section section-alt" id="resources">
        <div class="container">
          <div class="section-header">
            <span class="section-eyebrow">${escapeHtml(t('resource_library', customJson))}</span>
            <h2>${escapeHtml(t('resource_section_title', customJson))}</h2>
            <p>${escapeHtml(t('resource_section_description', customJson))}</p>
          </div>
          <div class="grid-3">
            ${availableResources
              .map((resource) => `
                <article class="card">
                  <div class="card-top">
                    <span class="badge badge-level">${resource.resource_type === 'video' ? '🎬' : resource.resource_type === 'image' ? '🖼️' : resource.resource_type === 'file' ? '📄' : '🔗'} ${escapeHtml(translateResourceType(resource.resource_type))}</span>
                  </div>
                  <h3 class="card-title">${escapeHtml(pickField(resource, 'title'))}</h3>
                  <p style="font-size:.82rem;color:var(--purple);font-weight:700;margin:0">${escapeHtml(pickField(resource, 'course_title'))}</p>
                  <p class="card-desc">${escapeHtml(pickField(resource, 'description'))}</p>
                  <div class="card-footer">
                    <a class="btn btn-primary btn-sm" href="${escapeHtml(resource.url)}" target="_blank" rel="noopener" ${resource.resource_type === 'file' && resource.is_downloadable ? 'download' : ''}>${escapeHtml(resource.resource_type === 'file' ? t('resource_download_open', customJson) : t('resource_open', customJson))}</a>
                  </div>
                </article>
              `)
              .join('') || `<div class="alert-info" style="grid-column:1/-1">${escapeHtml(t('resources_empty', customJson))}</div>`}
          </div>
        </div>
      </section>

      <!-- LIVE LESSONS -->
      <section class="section section-alt" id="live">
        <div class="container">
          <div class="section-header">
            <span class="section-eyebrow">${escapeHtml(t('sec_live_eyebrow', customJson))}</span>
            <h2>${escapeHtml(t('sec_live_title', customJson))}</h2>
            <p>${escapeHtml(t('sec_live_sub', customJson))}</p>
          </div>
          <div class="grid-3">
            ${live_lessons
              .map(
                (ll) => `
              <article class="card">
                <div class="card-top">
                  <span class="badge badge-level">${escapeHtml(ll.language_flag)} ${escapeHtml(pickField(ll, 'language_name'))}</span>
                </div>
                <h3 class="card-title">${escapeHtml(pickField(ll, 'title'))}</h3>
                <p class="card-desc">${escapeHtml(pickField(ll, 'description'))}</p>
                <div style="font-size:0.85rem;color:var(--text-muted);display:flex;flex-direction:column;gap:4px;">
                  <span>🗓 <strong>${escapeHtml(ll.scheduled_at.replace('T', ' '))}</strong> (${ll.duration_minutes} ${escapeHtml(t('minutes', customJson))})</span>
                  <span>👩‍🏫 ${escapeHtml(ll.instructor_name)} • 💺 <strong>${ll.seats_remaining}</strong> ${escapeHtml(t('seats_left', customJson))}</span>
                </div>
                <div class="card-footer">
                  <button class="btn btn-primary btn-sm" data-book-live="${ll.id}" ${ll.seats_remaining <= 0 ? 'disabled' : ''}>
                    📅 ${escapeHtml(t('btn_book_seat', customJson))}
                  </button>
                  <a class="btn btn-outline btn-sm" href="/live-lessons/${ll.id}" data-nav="/live-lessons/${ll.id}">${escapeHtml(t('btn_details', customJson))}</a>
                </div>
              </article>
            `
              )
              .join('')}
          </div>
        </div>
      </section>

      <!-- HOW IT WORKS -->
      <section class="section">
        <div class="container">
          <div class="section-header">
            <span class="section-eyebrow">${escapeHtml(t('sec_how_eyebrow', customJson))}</span>
            <h2>${escapeHtml(t('sec_how_title', customJson))}</h2>
          </div>
          <div class="grid-4">
            ${[1, 2, 3, 4]
              .map(
                (n) => `
              <div class="card">
                <h3 class="card-title">${escapeHtml(t(`how_${n}_t`, customJson))}</h3>
                <p class="card-desc">${escapeHtml(t(`how_${n}_d`, customJson))}</p>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      </section>

      <!-- WHY CHOOSE SOFIA -->
      <section class="section section-alt">
        <div class="container">
          <div class="section-header">
            <span class="section-eyebrow">${escapeHtml(t('sec_why_eyebrow', customJson))}</span>
            <h2>${escapeHtml(t('sec_why_title', customJson))}</h2>
          </div>
          <div class="grid-4">
            ${[1, 2, 3, 4]
              .map(
                (n) => `
              <div class="card">
                <h3 class="card-title">${escapeHtml(t(`why_${n}_t`, customJson))}</h3>
                <p class="card-desc">${escapeHtml(t(`why_${n}_d`, customJson))}</p>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      </section>

      <!-- TESTIMONIALS -->
      <section class="section">
        <div class="container">
          <div class="section-header">
            <span class="section-eyebrow">${escapeHtml(t('sec_testi_eyebrow', customJson))}</span>
            <h2>${escapeHtml(t('sec_testi_title', customJson))}</h2>
          </div>
          <div class="grid-3">
            ${[1, 2, 3]
              .map(
                (n) => `
              <div class="card">
                <p class="card-desc" style="font-style:italic;color:var(--text)">${escapeHtml(t(`testi_${n}_q`, customJson))}</p>
                <strong style="color:var(--purple);font-size:0.9rem;">${escapeHtml(t(`testi_${n}_a`, customJson))}</strong>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      </section>

      <!-- FAQ -->
      <section class="section section-alt">
        <div class="container">
          <div class="section-header">
            <span class="section-eyebrow">${escapeHtml(t('sec_faq_eyebrow', customJson))}</span>
            <h2>${escapeHtml(t('sec_faq_title', customJson))}</h2>
          </div>
          <div class="faq-list">
            ${[1, 2, 3, 4]
              .map(
                (n, idx) => `
              <div class="faq-item ${idx === 0 ? 'open' : ''}">
                <button class="faq-q" type="button">
                  <span>${escapeHtml(t(`faq_${n}_q`, customJson))}</span>
                  <span>+</span>
                </button>
                <div class="faq-a">${escapeHtml(t(`faq_${n}_a`, customJson))}</div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      </section>

      <!-- CONTACT -->
      <section class="section" id="contact">
        <div class="container">
          <div class="section-header">
            <span class="section-eyebrow">${escapeHtml(t('sec_contact_eyebrow', customJson))}</span>
            <h2>${escapeHtml(t('sec_contact_title', customJson))}</h2>
            <p>${escapeHtml(t('sec_contact_sub', customJson))}</p>
          </div>
          <div class="grid-2" style="max-width:920px;margin:0 auto;">
            <div class="card">
              <h3 class="card-title">${escapeHtml(settings.site_name || 'SOFIA LANGUAGES')}</h3>
              <p class="card-desc">${escapeHtml(pickField(settings, 'about_text'))}</p>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:0.92rem;">
                <span>📍 ${escapeHtml(contactAddress)}</span>
                <span>✉️ ${escapeHtml(settings.contact_email || '')}</span>
              </div>
            </div>
            <div class="card" style="justify-content:center;">
              <h3 class="card-title">📅 ${escapeHtml(t('btn_book_lesson', customJson))}</h3>
              <p class="card-desc">${escapeHtml(t('sec_live_sub', customJson))}</p>
              <button class="btn btn-primary" id="contact-book-btn">${escapeHtml(t('btn_book_lesson', customJson))}</button>
            </div>
          </div>
        </div>
      </section>
    </main>

    <!-- FOOTER -->
    <footer class="footer">
      <div class="container">
        <div class="footer-grid">
          <div>
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
              <img src="${escapeHtml(getSiteLogoUrl(settings))}" alt="${escapeHtml(settings.site_name || 'SOFIA LANGUAGES')}" class="footer-logo" />
              <h4 style="margin:0;color:#fff;font-size:1.15rem;">${escapeHtml(settings.site_name || 'SOFIA LANGUAGES')}</h4>
            </div>
            <p style="margin:0;font-size:0.9rem;">${escapeHtml(pickField(settings, 'about_text'))}</p>
          </div>
          <div>
            <h4 style="margin:0 0 10px;color:#fff;">${escapeHtml(t('nav_languages', customJson))}</h4>
            <div style="display:flex;flex-direction:column;gap:6px;font-size:0.9rem;">
              ${languages.map((l) => `<a href="#courses" data-filter-lang="${l.id}">${escapeHtml(l.flag)} ${escapeHtml(pickField(l, 'name'))}</a>`).join('')}
            </div>
          </div>
          <div>
            <h4 style="margin:0 0 10px;color:#fff;">${escapeHtml(t('nav_contact', customJson))}</h4>
            <div style="display:flex;flex-direction:column;gap:6px;font-size:0.9rem;">
              <span>${escapeHtml(settings.contact_email || '')}</span>
              <span>${escapeHtml(contactAddress)}</span>
              ${settings.facebook_url ? `<a href="${escapeHtml(settings.facebook_url)}" target="_blank" rel="noopener">Facebook</a>` : ''}
              ${settings.instagram_url ? `<a href="${escapeHtml(settings.instagram_url)}" target="_blank" rel="noopener">Instagram</a>` : ''}
              ${settings.youtube_url ? `<a href="${escapeHtml(settings.youtube_url)}" target="_blank" rel="noopener">YouTube</a>` : ''}
            </div>
          </div>
        </div>
        <div class="footer-bottom">
          ${escapeHtml(pickField(settings, 'footer_text'))}
        </div>
      </div>
    </footer>
  `;
}

export function renderCourseDetails({ bootstrap, courseId }) {
  const { courses, recorded_lessons, tests = [], resources = [] } = bootstrap;
  const course = courses.find((item) => item.id === Number(courseId));
  if (!course) return `<main class="container section"><div class="alert-warn">${escapeHtml(t('error_course_not_found'))}</div></main>`;

  const lessons = recorded_lessons.filter((lesson) => lesson.course_id === course.id);
  const courseTests = tests.filter((test) => test.course_id === course.id);
  const courseResources = resources.filter((resource) => resource.course_id === course.id && resource.is_unlocked);

  return `
    <main class="container section detail-page">
      <button class="btn btn-outline btn-sm detail-back" data-nav="/">${escapeHtml(t('back_to_courses'))}</button>
      <section class="card detail-card">
        <div class="card-top">
          <span class="badge badge-level">${escapeHtml(course.language_flag)} ${escapeHtml(pickField(course, 'language_name'))} · ${escapeHtml(translateLevel(course.level))}</span>
        </div>
        <h1 class="card-title">${escapeHtml(pickField(course, 'title'))}</h1>
        <p class="card-desc">${escapeHtml(pickField(course, 'description'))}</p>
        <div class="detail-price"><strong>${priceLabel(course)}</strong></div>
        <p class="detail-access-note">${escapeHtml(course.pricing_type === 'PAID' ? t('price_paid') : t('learning_info'))}</p>
        <div class="card-footer">
          <button class="btn btn-primary" data-enroll-course="${course.id}">${escapeHtml(t('btn_enroll'))}</button>
        </div>
      </section>
      <section class="section detail-section">
        <h2>${escapeHtml(t('course_lessons'))}</h2>
        <div class="grid-2">
          ${lessons.map((lesson) => `
            <article class="card">
              <span class="badge badge-level">🎬 ${Number(lesson.duration_minutes)} ${escapeHtml(t('minutes'))}</span>
              <h3 class="card-title">${escapeHtml(pickField(lesson, 'title'))}</h3>
              <p class="card-desc">${escapeHtml(pickField(lesson, 'description'))}</p>
              <div class="detail-price">${priceLabel(lesson)}</div>
              <a class="btn btn-outline btn-sm" href="/lessons/${lesson.id}" data-nav="/lessons/${lesson.id}">${escapeHtml(t('lesson_details'))}</a>
            </article>
          `).join('') || `<div class="alert-info">${escapeHtml(t('course_no_lessons'))}</div>`}
        </div>
      </section>
      ${courseTests.length || courseResources.length ? `
        <section class="section detail-section">
          <h2>${escapeHtml(t('learning_info'))}</h2>
          ${courseTests.length ? `<p>${escapeHtml(t('stu_certs_title'))}: ${courseTests.length}</p>` : ''}
          ${courseResources.map((resource) => `<p><a href="${escapeHtml(resource.url)}" target="_blank" rel="noopener">${escapeHtml(pickField(resource, 'title'))}</a></p>`).join('')}
        </section>
      ` : ''}
    </main>
  `;
}

export async function renderLessonDetails({ lessonId, auth }) {
  const { lesson } = await api(`/api/public/lessons/${Number(lessonId)}`);
  const accessNote = lesson.pricing_type === 'PAID' ? t('price_paid') : t('lesson_locked');

  return `
    <main class="container section detail-page">
      <button class="btn btn-outline btn-sm detail-back" data-nav="/courses/${lesson.course_id}">${escapeHtml(t('back_to_courses'))}</button>
      <article class="card detail-card">
        <div class="card-top">
          <span class="badge badge-level">${escapeHtml(lesson.language_flag)} ${escapeHtml(pickField(lesson, 'language_name'))} · ${escapeHtml(translateLevel(lesson.level))}</span>
        </div>
        <h1 class="card-title">${escapeHtml(pickField(lesson, 'title'))}</h1>
        <p class="detail-course-name">${escapeHtml(pickField(lesson, 'course_title'))}</p>
        <p class="card-desc">${escapeHtml(pickField(lesson, 'description'))}</p>
        <div class="detail-price">${priceLabel(lesson)}</div>
        ${
          lesson.is_unlocked && lesson.video_url
            ? `<div class="lesson-page-player" data-inline-lesson-player="${lesson.id}">${renderLessonVideoPlayer(lesson)}</div>
               ${auth.role === 'student' ? `<button class="btn btn-success" data-mark-lesson-complete="${lesson.id}">✓ ${escapeHtml(t('mark_completed'))}</button>` : ''}`
            : lesson.is_unlocked
              ? `<p class="alert-info">${escapeHtml(t('no_video_attached'))}</p>`
              : `<p class="detail-access-note">${escapeHtml(accessNote)}</p>`
        }
      </article>
    </main>
  `;
}

export function renderLiveLessonDetails({ bootstrap, liveLessonId }) {
  const lesson = bootstrap.live_lessons.find((item) => item.id === Number(liveLessonId));
  if (!lesson) {
    return `<main class="container section"><div class="alert-warn">${escapeHtml(t('error_live_lesson_not_found'))}</div><button class="btn btn-outline" data-nav="/"> ${escapeHtml(t('back_to_courses'))}</button></main>`;
  }
  const meetingUrl = safeHttpUrl(lesson.meeting_url);

  return `
    <main class="container section detail-page">
      <button class="btn btn-outline btn-sm detail-back" data-nav="/">${escapeHtml(t('back_to_courses'))}</button>
      <article class="card detail-card">
        <div class="card-top">
          <span class="badge badge-level">${escapeHtml(lesson.language_flag)} ${escapeHtml(pickField(lesson, 'language_name'))}</span>
        </div>
        <h1 class="card-title">${escapeHtml(pickField(lesson, 'title'))}</h1>
        <p class="card-desc">${escapeHtml(pickField(lesson, 'description'))}</p>
        <div class="detail-course-name">${escapeHtml(t('booking_selected_time'))}: <strong>${escapeHtml(lesson.scheduled_at.replace('T', ' '))}</strong></div>
        <p class="detail-course-name">${escapeHtml(t('instructor'))}: ${escapeHtml(lesson.instructor_name)}</p>
        <p class="detail-course-name">${Number(lesson.duration_minutes)} ${escapeHtml(t('minutes'))} · ${Number(lesson.seats_remaining)} ${escapeHtml(t('seats_left'))}</p>
        <div class="detail-price">${priceLabel(lesson)}</div>
        ${
          meetingUrl
            ? `<a class="btn btn-success" href="${escapeHtml(meetingUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('stu_join_live'))}</a>`
            : `<p class="detail-access-note">${escapeHtml(t('live_join_unavailable'))}</p>`
        }
        <div class="card-footer">
          <button class="btn btn-primary" data-book-live="${lesson.id}" ${lesson.seats_remaining <= 0 ? 'disabled' : ''}>${escapeHtml(t('btn_book_seat'))}</button>
        </div>
      </article>
    </main>
  `;
}

export function bindHomeEvents({ bootstrap, onRefresh, onNavigate }) {
  const requireStudentThen = (fn) => {
    if (bootstrap.auth.authenticated && bootstrap.auth.role === 'student') {
      fn();
    } else if (bootstrap.auth.authenticated && bootstrap.auth.role === 'admin') {
      showToast(t('admin_student_account_hint'), 'info');
    } else {
      openAuthModal('login', () => onRefresh().then(fn));
    }
  };

  document.getElementById('hero-start-btn')?.addEventListener('click', () => {
    if (bootstrap.auth.authenticated && bootstrap.auth.role === 'student') {
      onNavigate('/dashboard');
    } else {
      openAuthModal('register', onRefresh);
    }
  });
  const handleBookClick = (liveId = null, courseId = null) => {
    requireStudentThen(() => {
      openBookingModal({
        bootstrap,
        preselectedLiveId: liveId,
        preselectedCourseId: courseId,
        onSuccess: onRefresh,
      });
    });
  };

  document.getElementById('hero-book-btn')?.addEventListener('click', () => handleBookClick());
  document.getElementById('contact-book-btn')?.addEventListener('click', () => handleBookClick());

  document.querySelectorAll('[data-enroll-course]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const courseId = Number(btn.getAttribute('data-enroll-course'));
      requireStudentThen(async () => {
        try {
          await api('/api/student/enroll', { method: 'POST', body: { course_id: courseId } });
          showToast(t('toast_enrolled'), 'success');
          onNavigate('/dashboard');
        } catch (err) {
          if (err.status === 402) {
            showToast(t('price_paid'), 'info');
          } else {
            showToast(err.message, 'error');
          }
        }
      });
    });
  });

  document.querySelectorAll('[data-book-live]').forEach((btn) => {
    btn.addEventListener('click', () => {
      handleBookClick(Number(btn.getAttribute('data-book-live')), null);
    });
  });

  document.querySelectorAll('[data-book-course]').forEach((btn) => {
    btn.addEventListener('click', () => {
      handleBookClick(null, Number(btn.getAttribute('data-book-course')));
    });
  });

  document.querySelectorAll('[data-inline-lesson-player]').forEach(async (player) => {
    try {
      const { lesson } = await api(`/api/public/lessons/${Number(player.getAttribute('data-inline-lesson-player'))}`);
      bindLessonVideoPlayer(player, lesson);
    } catch (error) {
      player.innerHTML = `<div class="alert-warn">${escapeHtml(error.message)}</div>`;
    }
  });

  document.querySelectorAll('[data-mark-lesson-complete]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      try {
        await api('/api/student/progress', {
          method: 'POST',
          body: { lesson_id: Number(btn.getAttribute('data-mark-lesson-complete')), completed: true },
        });
        showToast(t('toast_lesson_completed'), 'success');
      } catch (error) {
        showToast(error.message, 'error');
        btn.disabled = false;
      }
    });
  });

  document.querySelectorAll('.faq-q').forEach((qBtn) => {
    qBtn.addEventListener('click', () => {
      qBtn.closest('.faq-item').classList.toggle('open');
    });
  });
}
