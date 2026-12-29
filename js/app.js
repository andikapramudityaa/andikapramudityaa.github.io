(() => {
  let portfolioData = null;

  const detectBrowserLang = (fallback = 'en') => {
    const langs = Array.isArray(navigator.languages) && navigator.languages.length
      ? navigator.languages
      : [navigator.language || fallback];
    for (const locale of langs) {
      const code = String(locale || '').toLowerCase();
      if (code.startsWith('id')) return 'id';
      if (code.startsWith('en')) return 'en';
    }
    return fallback;
  };

  let activeLang = document.documentElement.dataset.lang === 'id' ? 'id' : detectBrowserLang('en');
  const roleKey = document.documentElement.dataset.roleView || null;
  const pageBase = document.documentElement.dataset.base || './';
  const assetUrl = (path) => {
    if (!path) return '';
    if (/^(?:[a-z]+:)?\/\//i.test(path) || path.startsWith('#') || path.startsWith('/')) return path;
    return `${pageBase}${path.replace(/^\.\//, '')}`;
  };

  const getUiText = (key, fallback) => {
    return portfolioData?.translations?.[activeLang]?.ui?.[key] ?? fallback;
  };

  // 1. Scrollspy + animated popping pill indicator for sticky pilled nav
  const navList = document.querySelector('.pill-nav__links');
  const navLinks = Array.from(document.querySelectorAll('.pill-nav__link'));
  const targetSections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  let indicator = null;
  let lastActiveLink = null;

  if (navList && navLinks.length) {
    indicator = document.createElement('span');
    indicator.className = 'pill-nav__indicator';
    indicator.setAttribute('aria-hidden', 'true');
    indicator.addEventListener('animationend', () => indicator.classList.remove('is-popping'));
    navList.prepend(indicator);
    navList.classList.add('has-indicator');
  }

  const moveIndicator = (activeLink, shouldPop = true) => {
    if (!indicator || !navList || !activeLink) return;
    const listRect = navList.getBoundingClientRect();
    const linkRect = activeLink.getBoundingClientRect();
    if (!listRect.width || !linkRect.width) return;

    const left = Math.max(0, linkRect.left - listRect.left);
    const right = Math.max(0, listRect.right - linkRect.right);
    const center = left + linkRect.width / 2;

    indicator.style.setProperty('--pill-left', `${left.toFixed(1)}px`);
    indicator.style.setProperty('--pill-right', `${right.toFixed(1)}px`);
    indicator.style.setProperty('--pill-center', `${center.toFixed(1)}px`);

    if (shouldPop && lastActiveLink && lastActiveLink !== activeLink) {
      indicator.classList.remove('is-popping');
      void indicator.offsetWidth;
      indicator.classList.add('is-popping');
    }
    lastActiveLink = activeLink;
  };

  const realignIndicator = () => {
    const current =
      document.querySelector('.pill-nav__link:target-current') ||
      document.querySelector('.pill-nav__link[aria-current="true"]') ||
      navLinks[0];
    if (current) moveIndicator(current, false);
  };

  // Expandable navigation for narrow viewports
  const pillNav = document.querySelector('.pill-nav');
  const navToggle = document.getElementById('nav-toggle');
  const mobileNavQuery = window.matchMedia('(max-width: 48rem)');
  let menuOpen = false;

  const syncMenuToggleLabel = () => {
    if (!navToggle) return;
    const isOpen = menuOpen && mobileNavQuery.matches;
    const fallbackOpen = activeLang === 'id' ? 'Buka navigasi' : 'Open navigation';
    const fallbackClose = activeLang === 'id' ? 'Tutup navigasi' : 'Close navigation';
    const label = getUiText(isOpen ? 'menuClose' : 'menuOpen', isOpen ? fallbackClose : fallbackOpen);
    navToggle.setAttribute('aria-label', label);
    navToggle.setAttribute('title', label);
  };

  const setMenuOpen = (open, focusToggle = false) => {
    if (!pillNav || !navToggle) return;
    menuOpen = Boolean(open) && mobileNavQuery.matches;
    pillNav.classList.toggle('is-open', menuOpen);
    navToggle.setAttribute('aria-expanded', String(menuOpen));
    syncMenuToggleLabel();
    if (!menuOpen && focusToggle) navToggle.focus();
  };

  if (pillNav && navToggle) {
    navToggle.addEventListener('click', () => setMenuOpen(!menuOpen));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menuOpen) setMenuOpen(false, true);
    });
    document.addEventListener('click', (e) => {
      if (menuOpen && !pillNav.contains(e.target)) setMenuOpen(false);
    });
    document.addEventListener('focusin', (e) => {
      if (menuOpen && !pillNav.contains(e.target)) setMenuOpen(false);
    });
    const handleNavViewportChange = () => {
      setMenuOpen(false);
      requestAnimationFrame(realignIndicator);
    };
    if (mobileNavQuery.addEventListener) mobileNavQuery.addEventListener('change', handleNavViewportChange);
    else if (mobileNavQuery.addListener) mobileNavQuery.addListener(handleNavViewportChange);
    syncMenuToggleLabel();
  }

  const setActiveNav = (activeId, shouldPop = true) => {
    let activeLink = null;
    navLinks.forEach((link) => {
      const match = link.getAttribute('href') === `#${activeId}`;
      link.classList.toggle('target-current', match);
      link.setAttribute('aria-current', match ? 'true' : 'false');
      if (match) activeLink = link;
    });
    if (activeLink) moveIndicator(activeLink, shouldPop);
  };

  const supportsNativeSpy = CSS.supports('scroll-target-group: auto');

  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      if (menuOpen) {
        setMenuOpen(false);
        const target = document.querySelector(link.getAttribute('href'));
        if (target) requestAnimationFrame(() => target.focus({ preventScroll: true }));
      }
      if (supportsNativeSpy) {
        moveIndicator(link, true);
      } else {
        const id = link.getAttribute('href')?.slice(1);
        if (id) setActiveNav(id, true);
      }
    });
  });

  if (supportsNativeSpy) {
    navLinks.forEach((link) => link.classList.remove('target-current'));
    let rafPending = false;
    const syncNativeCurrent = (shouldPop = true) => {
      const currentLink = document.querySelector('.pill-nav__link:target-current') || navLinks[0];
      if (!currentLink) return;
      navLinks.forEach((link) => {
        link.setAttribute('aria-current', link === currentLink ? 'true' : 'false');
      });
      moveIndicator(currentLink, shouldPop);
    };
    syncNativeCurrent(false);
    document.addEventListener('scrollend', () => syncNativeCurrent(true), { passive: true });
    window.addEventListener(
      'scroll',
      () => {
        if (rafPending) return;
        rafPending = true;
        requestAnimationFrame(() => {
          rafPending = false;
          syncNativeCurrent(true);
        });
      },
      { passive: true }
    );
  } else if (targetSections.length) {
    moveIndicator(navLinks[0], false);
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveNav(entry.target.id, true);
          }
        });
      },
      { rootMargin: '-35% 0px -50% 0px', threshold: 0 }
    );
    targetSections.forEach((sec) => spy.observe(sec));

    window.addEventListener(
      'scroll',
      () => {
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24) {
          const last = targetSections[targetSections.length - 1];
          if (last) setActiveNav(last.id, true);
        }
      },
      { passive: true }
    );
  }

  if (navList && 'ResizeObserver' in window) {
    new ResizeObserver(realignIndicator).observe(navList);
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(realignIndicator);
  }

  // 3. Discipline switcher (accessible tabs with arrow-key navigation)
  const tablist = document.querySelector('[data-switch] [role="tablist"]');
  if (tablist) {
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));

    const activateTab = (nextTab, focusTab = false) => {
      tabs.forEach((tab, i) => {
        const selected = tab === nextTab;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        if (panels[i]) panels[i].hidden = !selected;
      });
      if (focusTab) nextTab.focus();
    };

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => activateTab(tab));
    });

    tablist.addEventListener('keydown', (e) => {
      const idx = tabs.indexOf(document.activeElement);
      if (idx < 0) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        activateTab(tabs[(idx + 1) % tabs.length], true);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        activateTab(tabs[(idx - 1 + tabs.length) % tabs.length], true);
      } else if (e.key === 'Home') {
        e.preventDefault();
        activateTab(tabs[0], true);
      } else if (e.key === 'End') {
        e.preventDefault();
        activateTab(tabs[tabs.length - 1], true);
      }
    });
  }

  // 4. Copy email helper
  const copyBtn = document.getElementById('copy-email');
  if (copyBtn && navigator.clipboard) {
    let copyTimer = null;
    copyBtn.addEventListener('click', async () => {
      const addr = copyBtn.dataset.email;
      if (!addr) return;
      try {
        await navigator.clipboard.writeText(addr);
        const copiedLabel = getUiText('copiedLabel', activeLang === 'id' ? 'Alamat email disalin' : 'Email address copied');
        copyBtn.classList.add('is-copied');
        copyBtn.setAttribute('aria-label', copiedLabel);
        copyBtn.setAttribute('title', copiedLabel);
        clearTimeout(copyTimer);
        copyTimer = setTimeout(() => {
          const copyLabel = getUiText('copyLabel', activeLang === 'id' ? 'Salin alamat email' : 'Copy email address');
          copyBtn.classList.remove('is-copied');
          copyBtn.setAttribute('aria-label', copyLabel);
          copyBtn.setAttribute('title', copyLabel);
        }, 1800);
      } catch (_) {}
    });
  }

  // 5. Soft section content reveals (visible without JS via .js scoping)
  const revealEls = document.querySelectorAll('[data-reveal]');
  if (revealEls.length && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-in'));
  }

  // 6. Language renderer + EN / ID toggle
  const createEl = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const expandIconSvg =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"></path></svg>';

  const setExternalLinkLabel = (link, label) => {
    link.replaceChildren(document.createTextNode(`${label} `));
    const arrow = createEl('span', null, '↗');
    arrow.setAttribute('aria-hidden', 'true');
    link.append(arrow);
  };

  const createExternalLink = (href, label) => {
    const link = createEl('a', 'archive-link');
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    setExternalLinkLabel(link, label);
    return link;
  };

  const buildYearRange = (asset, proj, ui) => {
    const current = asset.year || proj.year || '';
    const previous = asset.previousYear || proj.previousYear || '';
    if (!previous || previous === current) return createEl('span', 'measured', current);

    const range = createEl('span', 'year-range');
    const beforeLabel = ui?.beforeYear || 'before';
    const afterLabel = ui?.afterYear || 'after';
    range.setAttribute('aria-label', `${previous} (${beforeLabel}) → ${current} (${afterLabel})`);
    range.append(createEl('span', 'year-range__from', previous));
    const arrow = createEl('span', 'year-range__arrow', '→');
    arrow.setAttribute('aria-hidden', 'true');
    range.append(arrow, createEl('span', 'year-range__to', current));
    return range;
  };

  const buildCaseCard = (proj, asset, t, isOpen) => {
    const card = createEl('article', `case-card case-card--${asset.kind || 'case'}`);
    card.id = `case-${proj.id}`;
    card.dataset.caseId = proj.id;

    const figure = createEl('figure', 'case-card__media');
    if (asset.image?.src) {
      const imgSrc = assetUrl(asset.image.src);
      const shot = createEl('a', 'project-shot');
      shot.href = imgSrc;
      shot.target = '_blank';
      shot.rel = 'noopener noreferrer';
      const img = document.createElement('img');
      img.src = imgSrc;
      if (asset.image.width) img.width = asset.image.width;
      if (asset.image.height) img.height = asset.image.height;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.alt = proj.imageAlt || proj.title || '';
      const hint = createEl('span', 'project-shot__hint');
      hint.setAttribute('aria-hidden', 'true');
      hint.innerHTML = expandIconSvg;
      shot.append(img, hint);
      figure.append(shot);
    }

    const body = createEl('div', 'case-card__body');
    const meta = createEl('p', 'case-card__meta');
    if (proj.kindLabel) meta.append(createEl('span', 'case-card__kind', proj.kindLabel));
    const year = asset.year || proj.year;
    if (year) meta.append(buildYearRange(asset, proj, t.ui));
    body.append(meta);

    body.append(createEl('h3', 'case-card__title', proj.title));

    body.append(createEl('p', 'case-card__summary', proj.summary));

    const stack = Array.isArray(proj.stack) ? proj.stack : asset.stack;
    if (Array.isArray(stack) && stack.length) {
      body.append(createEl('p', 'case-card__stack', stack.join(' · ')));
    }

    if (Array.isArray(proj.record) && proj.record.length) {
      const details = document.createElement('details');
      details.className = 'build-record';
      details.open = Boolean(isOpen);

      const summary = createEl('summary', 'build-record__summary');
      summary.append(createEl('span', 'build-record__label', t.ui?.buildRecord || 'Build record'));
      summary.append(
        createEl('span', 'build-record__count', `${proj.record.length} ${t.ui?.phaseUnit || 'phases'}`)
      );
      details.append(summary);

      const list = createEl('ol', 'build-record__list');
      proj.record.forEach((step, index) => {
        const item = createEl('li', 'build-record__step');
        const num = createEl('span', 'build-record__num', String(index + 1).padStart(2, '0'));
        num.setAttribute('aria-hidden', 'true');
        const copy = createEl('div', 'build-record__copy');
        copy.append(createEl('h4', 'build-record__title', step.title || ''));
        copy.append(createEl('p', 'build-record__detail', step.detail || ''));
        item.append(num, copy);
        list.append(item);
      });
      details.append(list);
      body.append(details);
    }

    const links = createEl('div', 'case-card__links');
    if (asset.href) links.append(createExternalLink(asset.href, t.ui?.repoLink || 'View repository'));
    if (asset.docs) links.append(createExternalLink(asset.docs, t.ui?.docsLink || 'Technical notes'));
    if (links.childElementCount) body.append(links);

    card.append(figure, body);
    return card;
  };

  const langToggle = document.getElementById('lang-toggle');
  const langCodeEl = langToggle?.querySelector('.lang-toggle__code');
  if (langCodeEl) {
    langCodeEl.addEventListener('animationend', () => langCodeEl.classList.remove('is-swapping'));
  }

  const applyLanguage = (lang, animateBadge = false) => {
    if (!portfolioData || !portfolioData.translations?.[lang]) return;
    activeLang = lang;
    document.documentElement.dataset.lang = lang;
    document.documentElement.lang = lang;

    const t = portfolioData.translations[lang];
    const shared = portfolioData.shared || {};
    const roleMeta = roleKey ? shared.roleViews?.[roleKey] : null;
    const roleContent = roleKey ? t.roleViews?.[roleKey] : null;
    const activeRole = roleMeta && roleContent ? { meta: roleMeta, content: roleContent } : null;
    const setText = (selector, value) => {
      const el = document.querySelector(selector);
      if (el && value) el.textContent = value;
    };

    const metaDesc = document.querySelector('meta[name="description"]');
    if (activeRole) {
      document.title = `${activeRole.content.title} | ${shared.name}`;
      if (metaDesc && activeRole.content.metaDescription) metaDesc.setAttribute('content', activeRole.content.metaDescription);
    } else {
      if (t.meta?.title) document.title = t.meta.title;
      if (metaDesc && t.meta?.description) metaDesc.setAttribute('content', t.meta.description);
    }
    const ogTitle = document.querySelector('meta[property="og:title"]');
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (activeRole && ogTitle) ogTitle.setAttribute('content', document.title);
    if (activeRole && ogDesc) ogDesc.setAttribute('content', activeRole.content.metaDescription || '');

    if (t.ui) {
      document.querySelectorAll('[data-i18n]').forEach((el) => {
        const val = t.ui[el.dataset.i18n];
        if (val) el.textContent = val;
      });
      if (langToggle && t.ui.langLabel) {
        langToggle.setAttribute('aria-label', t.ui.langLabel);
        langToggle.setAttribute('title', t.ui.langLabel);
      }
      if (copyBtn && !copyBtn.classList.contains('is-copied') && t.ui.copyLabel) {
        copyBtn.setAttribute('aria-label', t.ui.copyLabel);
        copyBtn.setAttribute('title', t.ui.copyLabel);
      }
      const closeLightboxButton = document.querySelector('[data-lightbox-close]');
      if (closeLightboxButton && t.ui.closeImage) {
        closeLightboxButton.setAttribute('aria-label', t.ui.closeImage);
        closeLightboxButton.setAttribute('title', t.ui.closeImage);
      }
      syncMenuToggleLabel();
    }

    if (animateBadge && langCodeEl) {
      langCodeEl.classList.remove('is-swapping');
      void langCodeEl.offsetWidth;
      langCodeEl.classList.add('is-swapping');
    }

    if (t.profile) {
      setText('[data-field="headline"]', shared.name || t.profile.headline);
      setText('[data-field="intro"]', activeRole ? activeRole.content.hero : t.profile.intro);
      setText('[data-fill="location"]', t.profile.location);
      setText('[data-fill="availability"]', t.profile.availability);
      const resumeHref = activeRole ? assetUrl(shared.cvs?.[activeRole.meta.cv]) : '#contact-resume';
      document.querySelectorAll('[data-field="resume-link"]').forEach((a) => {
        if (resumeHref) a.href = resumeHref;
        if (t.profile.resumeLabel) a.textContent = t.profile.resumeLabel;
      });
      document.querySelectorAll('[data-cv]').forEach((a) => {
        const href = shared.cvs?.[a.dataset.cv];
        if (href) a.href = assetUrl(href);
      });
      const cvSummary = document.querySelector('[data-field="cv-summary"]');
      if (cvSummary) {
        cvSummary.textContent = activeRole
          ? t.ui?.resumeFormat || 'Curriculum vitae (PDF)'
          : t.ui?.cvSummary || '';
      }
      document.querySelectorAll('[data-field="email-link"]').forEach((a) => {
        if (shared.email) a.href = `mailto:${shared.email}`;
      });
      setText('[data-field-text="email-label"]', t.profile.emailLabel);
      setText('[data-field="email-text"]', shared.email);
      if (copyBtn && shared.email) copyBtn.dataset.email = shared.email;
      if (shared.portrait) {
        const portrait = document.querySelector('.hero__portrait');
        if (portrait) {
          const portraitSrc = assetUrl(shared.portrait.src);
          if (portraitSrc && portrait.getAttribute('src') !== portraitSrc) {
            portrait.src = portraitSrc;
          }
          if (t.profile.portraitAlt) portrait.alt = t.profile.portraitAlt;
        }
      }
    }

    if (Array.isArray(shared.socials)) {
      document.querySelectorAll('[data-social-id]').forEach((link) => {
        const match = shared.socials.find((s) => s.id === link.dataset.socialId);
        if (!match) return;
        if (match.href) link.href = match.href;
        const span = link.querySelector('span');
        if (span && match.label) span.textContent = match.label;
      });
    }

    if (t.sections) {
      setText('[data-field="roles-heading"]', activeRole ? activeRole.content.rolesHeading : t.sections.rolesHeading);
      setText('[data-field="roles-lead"]', activeRole ? activeRole.content.rolesLead : t.sections.rolesLead);
      setText('[data-field="projects-heading"]', activeRole ? activeRole.content.projectsHeading : t.sections.projectsHeading);
      setText('[data-field="projects-lead"]', activeRole ? activeRole.content.projectsLead : t.sections.projectsLead);
    }

    if (Array.isArray(t.disciplines)) {
      t.disciplines.forEach((disc) => {
        const tab = document.getElementById(`tab-${disc.id}`);
        if (tab && disc.label) tab.textContent = disc.label;
        const panel = document.getElementById(`panel-${disc.id}`);
        const list = panel && panel.querySelector('.scope-list');
        if (list && Array.isArray(disc.items)) {
          list.replaceChildren(
            ...disc.items.map((item) => {
              const row = document.createElement('div');
              row.className = 'scope-row';
              const dt = document.createElement('dt');
              dt.textContent = item.title;
              const ddDetail = document.createElement('dd');
              ddDetail.textContent = item.detail;
              const ddDomain = document.createElement('dd');
              ddDomain.className = 'scope-row__domain';
              ddDomain.textContent = item.domain;
              row.append(dt, ddDetail, ddDomain);
              return row;
            })
          );
        }
      });
    }

    if (Array.isArray(t.projects) && t.projects.length) {
      const assets = shared.projectAssets || {};
      const isCase = (proj) => Array.isArray(proj.record) && proj.record.length > 0;
      let projectList = t.projects;
      if (activeRole) {
        projectList = activeRole.meta.projects
          .map((id) => {
            const base = t.projects.find((proj) => proj.id === id);
            if (!base) return null;
            const copy = activeRole.content.projectCopy?.[id];
            return copy ? { ...base, ...copy } : base;
          })
          .filter(Boolean);
      }
      const lead = projectList.find((proj) => proj.id === 'ARC-01') || (roleKey ? null : projectList[0]);
      const cases = projectList.filter(isCase);
      const rows = projectList.filter((proj) => proj !== lead && !isCase(proj));

      if (lead) {
        const leadAsset = assets[lead.id] || {};
        setText('[data-field="archive-lead-role"]', lead.role);
        setText('[data-field="archive-lead-year"]', leadAsset.year || lead.year);
        setText('[data-field="archive-lead-title"]', lead.title);
        setText('[data-field="archive-lead-summary"]', lead.summary);
        const leadLink = document.querySelector('[data-field="archive-lead-link"]');
        if (leadLink) {
          if (leadAsset.href) {
            leadLink.href = leadAsset.href;
            setExternalLinkLabel(leadLink, t.ui?.repoLink || 'Lihat repositori');
            leadLink.hidden = false;
          } else {
            leadLink.hidden = true;
          }
        }
        const leadImg = document.querySelector('.archive-lead__media img');
        const leadImgSrc = leadAsset.image?.src ? assetUrl(leadAsset.image.src) : '';
        if (leadImg && leadImgSrc) {
          if (leadImg.getAttribute('src') !== leadImgSrc) leadImg.src = leadImgSrc;
          if (lead.imageAlt) leadImg.alt = lead.imageAlt;
          const leadShot = leadImg.closest('.project-shot');
          if (leadShot) leadShot.href = leadImgSrc;
        }
      } else {
        const archiveGrid = document.querySelector('.archive-grid');
        if (archiveGrid) archiveGrid.hidden = true;
      }

      const rowsEl = document.querySelector('[data-field="archive-rows"]');
      if (rowsEl) {
        rowsEl.replaceChildren(
          ...rows.map((proj) => {
            const asset = assets[proj.id] || {};
            const li = document.createElement('li');
            li.className = 'archive-row';
            const h3 = document.createElement('h3');
            h3.className = 'archive-row__title';
            h3.textContent = proj.title;
            const meta = document.createElement('div');
            meta.className = 'archive-row__meta';
            const roleSpan = document.createElement('span');
            roleSpan.textContent = proj.role;
            const yearSpan = document.createElement('span');
            yearSpan.className = 'measured';
            yearSpan.textContent = asset.year || proj.year || '';
            meta.append(roleSpan, yearSpan);
            const summary = document.createElement('p');
            summary.className = 'archive-row__summary';
            summary.textContent = proj.summary;
            li.append(h3, meta, summary);
            if (asset.href) {
              const link = document.createElement('a');
              link.className = 'archive-link archive-row__link';
              link.href = asset.href;
              link.target = '_blank';
              link.rel = 'noopener noreferrer';
              setExternalLinkLabel(link, t.ui?.repoLink || 'Lihat repositori');
              li.append(link);
            }
            return li;
          })
        );
      }

      const caseGrid = document.querySelector('[data-field="case-grid"]');
      if (caseGrid) caseGrid.classList.toggle('case-grid--two', cases.length === 2);
      if (caseGrid && cases.length) {
        const openIds = new Set(
          Array.from(caseGrid.querySelectorAll('details[open]')).map(
            (details) => details.closest('[data-case-id]')?.dataset.caseId
          )
        );
        caseGrid.replaceChildren(
          ...cases.map((proj) => buildCaseCard(proj, assets[proj.id] || {}, t, openIds.has(proj.id)))
        );
      }

      document.querySelectorAll('.project-shot').forEach((shot) => {
        const title =
          shot.closest('.case-card')?.querySelector('.case-card__title')?.textContent ||
          shot.closest('.archive-lead')?.querySelector('.archive-lead__title')?.textContent ||
          '';
        const label = t.ui?.enlargeImage || 'Enlarge image';
        shot.setAttribute('aria-label', title ? `${label}: ${title}` : label);
      });
    }

    if (activeRole) {
      setText('[data-field="contact-headline"]', activeRole.content.contactHeadline);
      setText('[data-field="contact-lead"]', activeRole.content.contactLead);
    } else if (t.contact) {
      setText('[data-field="contact-headline"]', t.contact.headline);
      setText('[data-field="contact-lead"]', t.contact.lead);
    }

    syncMenuToggleLabel();
    requestAnimationFrame(realignIndicator);
  };

  if (langToggle) {
    langToggle.addEventListener('click', () => {
      const next = activeLang === 'id' ? 'en' : 'id';
      const fallback = portfolioData?.fallbackLang || 'en';
      try {
        if (next === detectBrowserLang(fallback)) {
          localStorage.removeItem('portfolio-lang');
        } else {
          localStorage.setItem('portfolio-lang', next);
        }
      } catch (_) {}
      applyLanguage(next, true);
    });
  }

  window.addEventListener('languagechange', () => {
    let savedLang = null;
    try { savedLang = localStorage.getItem('portfolio-lang'); } catch (_) {}
    if (savedLang === 'id' || savedLang === 'en') return;
    applyLanguage(detectBrowserLang(portfolioData?.fallbackLang || 'en'), false);
  });

  // 7. Project image lightbox
  const lightbox = document.getElementById('project-lightbox');
  const lightboxImage = lightbox?.querySelector('.lightbox__image');
  const lightboxTitle = lightbox?.querySelector('.lightbox__title');
  const lightboxCaption = lightbox?.querySelector('.lightbox__caption');
  const lightboxCloseButton = lightbox?.querySelector('[data-lightbox-close]');
  let lastShot = null;

  if (lightbox && lightboxImage && lightboxTitle && lightboxCaption && typeof lightbox.showModal === 'function') {
    const openLightbox = (shot) => {
      const img = shot.querySelector('img');
      if (!img || lightbox.open) return;
      lastShot = shot;
      lightboxImage.src = img.currentSrc || img.src;
      lightboxImage.alt = img.alt || '';
      const title =
        shot.closest('.case-card')?.querySelector('.case-card__title')?.textContent ||
        shot.closest('.archive-lead')?.querySelector('.archive-lead__title')?.textContent ||
        '';
      lightboxTitle.textContent = title;
      lightboxTitle.hidden = !title;
      lightboxCaption.textContent = img.alt || '';
      lightboxCaption.hidden = !img.alt;
      lightbox.showModal();
    };

    document.addEventListener('click', (e) => {
      const shot = e.target.closest?.('.project-shot');
      if (!shot) return;
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      openLightbox(shot);
    });

    lightboxCloseButton?.addEventListener('click', () => lightbox.close());
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) lightbox.close();
    });
    lightbox.addEventListener('close', () => {
      if (lastShot) {
        lastShot.focus({ preventScroll: true });
        lastShot = null;
      }
      lightboxImage.removeAttribute('src');
      lightboxImage.alt = '';
    });
  }

  // 8. Hydrate from single bilingual JSON data file (data/portfolio.json)
  fetch(assetUrl('data/portfolio.json'))
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (!data) return;
      portfolioData = data;
      let savedLang = null;
      try { savedLang = localStorage.getItem('portfolio-lang'); } catch (_) {}
      const initialLang =
        savedLang === 'id' || savedLang === 'en'
          ? savedLang
          : detectBrowserLang(data.fallbackLang || 'en');
      applyLanguage(initialLang, false);
    })
    .catch(() => {
      // Static HTML fallback remains intact on file:// or offline environments.
    });
})();
