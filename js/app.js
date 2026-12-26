(() => {
  let portfolioData = null;

  const detectBrowserMode = () =>
    window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';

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

  const getUiText = (key, fallback) => {
    return portfolioData?.translations?.[activeLang]?.ui?.[key] ?? fallback;
  };

  // 1. Theme toggle (defaults to browser prefers-color-scheme, persists only overrides)
  const toggle = document.getElementById('mode-toggle');
  const syncToggle = () => {
    if (!toggle) return;
    const isLight = document.documentElement.dataset.mode === 'light';
    toggle.setAttribute('aria-pressed', String(isLight));
    const label = isLight
      ? getUiText('modeToDark', activeLang === 'id' ? 'Ganti ke dark mode' : 'Switch to dark theme')
      : getUiText('modeToLight', activeLang === 'id' ? 'Ganti ke light mode' : 'Switch to light theme');
    toggle.setAttribute('aria-label', label);
    toggle.setAttribute('title', label);
  };
  if (toggle) {
    syncToggle();
    toggle.addEventListener('click', () => {
      const next = document.documentElement.dataset.mode === 'light' ? 'dark' : 'light';
      document.documentElement.dataset.mode = next;
      try {
        if (next === detectBrowserMode()) {
          localStorage.removeItem('portfolio-mode');
        } else {
          localStorage.setItem('portfolio-mode', next);
        }
      } catch (_) {}
      syncToggle();
    });
  }

  if (window.matchMedia) {
    const schemeQuery = window.matchMedia('(prefers-color-scheme: light)');
    schemeQuery.addEventListener('change', (e) => {
      let savedMode = null;
      try { savedMode = localStorage.getItem('portfolio-mode'); } catch (_) {}
      if (savedMode === 'light' || savedMode === 'dark') return;
      document.documentElement.dataset.mode = e.matches ? 'light' : 'dark';
      syncToggle();
    });
  }

  // 2. Scrollspy + animated popping pill indicator for sticky pilled nav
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

  const createExternalLink = (href, label) => {
    const link = createEl('a', 'archive-link');
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.append(document.createTextNode(`${label} `));
    const arrow = createEl('span', null, '↗');
    arrow.setAttribute('aria-hidden', 'true');
    link.append(arrow);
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
      const img = document.createElement('img');
      img.src = asset.image.src;
      if (asset.image.width) img.width = asset.image.width;
      if (asset.image.height) img.height = asset.image.height;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.alt = proj.imageAlt || proj.title || '';
      figure.append(img);
    }

    const body = createEl('div', 'case-card__body');
    const meta = createEl('p', 'case-card__meta');
    if (proj.kindLabel) meta.append(createEl('span', 'case-card__kind', proj.kindLabel));
    const year = asset.year || proj.year;
    if (year) meta.append(buildYearRange(asset, proj, t.ui));
    body.append(meta);

    body.append(createEl('h3', 'case-card__title', proj.title));

    body.append(createEl('p', 'case-card__summary', proj.summary));

    if (Array.isArray(asset.stack) && asset.stack.length) {
      body.append(createEl('p', 'case-card__stack', asset.stack.join(' · ')));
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
    if (asset.design) links.append(createExternalLink(asset.design, t.ui?.designLink || 'Design file'));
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
    const setText = (selector, value) => {
      const el = document.querySelector(selector);
      if (el && value) el.textContent = value;
    };

    if (t.meta?.title) document.title = t.meta.title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && t.meta?.description) metaDesc.setAttribute('content', t.meta.description);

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
      syncToggle();
    }

    if (animateBadge && langCodeEl) {
      langCodeEl.classList.remove('is-swapping');
      void langCodeEl.offsetWidth;
      langCodeEl.classList.add('is-swapping');
    }

    const slotUpdates = {};

    if (t.profile) {
      setText('[data-field="headline"]', t.profile.headline || shared.name);
      setText('[data-field="intro"]', t.profile.intro);
      setText('[data-fill="location"]', t.profile.location);
      setText('[data-fill="availability"]', t.profile.availability);
      document.querySelectorAll('[data-field="resume-link"]').forEach((a) => {
        if (shared.resumeUrl) a.href = shared.resumeUrl;
        if (t.profile.resumeLabel) a.textContent = t.profile.resumeLabel;
      });
      document.querySelectorAll('[data-field="email-link"]').forEach((a) => {
        if (shared.email) a.href = `mailto:${shared.email}`;
      });
      setText('[data-field-text="email-label"]', t.profile.emailLabel);
      setText('[data-field="email-text"]', shared.email);
      if (copyBtn && shared.email) copyBtn.dataset.email = shared.email;
      if (shared.portrait) {
        const darkPortrait = document.querySelector('.hero__portrait--dark');
        const lightPortrait = document.querySelector('.hero__portrait--light');
        if (darkPortrait && shared.portrait.dark && darkPortrait.getAttribute('src') !== shared.portrait.dark) {
          darkPortrait.src = shared.portrait.dark;
        }
        if (lightPortrait && shared.portrait.light && lightPortrait.getAttribute('src') !== shared.portrait.light) {
          lightPortrait.src = shared.portrait.light;
        }
        [darkPortrait, lightPortrait].forEach((img) => {
          if (img && t.profile.portraitAlt) img.alt = t.profile.portraitAlt;
        });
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
      setText('[data-field="roles-heading"]', t.sections.rolesHeading);
      setText('[data-field="roles-lead"]', t.sections.rolesLead);
      setText('[data-field="skills-heading"]', t.sections.skillsHeading);
      setText('[data-field="skills-lead"]', t.sections.skillsLead);
      setText('[data-field="projects-heading"]', t.sections.projectsHeading);
      setText('[data-field="projects-lead"]', t.sections.projectsLead);
      setText('[data-field="case-heading"]', t.sections.caseHeading);
      setText('[data-field="case-lead"]', t.sections.caseLead);
    }

    if (Array.isArray(t.skills)) {
      const skillGroups = document.querySelector('[data-field="skill-groups"]');
      if (skillGroups) {
        skillGroups.replaceChildren(
          ...t.skills.map((group) => {
            const row = document.createElement('div');
            row.className = 'skill-row';
            const dt = document.createElement('dt');
            dt.className = 'skill-row__title';
            dt.textContent = group.title || '';
            const dd = document.createElement('dd');
            dd.className = 'skill-row__content';
            if (group.note) {
              const note = document.createElement('p');
              note.className = 'skill-row__note';
              note.textContent = group.note;
              dd.append(note);
            }
            const list = document.createElement('ul');
            list.className = 'skill-tags';
            (Array.isArray(group.items) ? group.items : []).forEach((item) => {
              const li = document.createElement('li');
              li.className = 'skill-tag';
              li.textContent = item;
              list.append(li);
            });
            dd.append(list);
            row.append(dt, dd);
            return row;
          })
        );
      }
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
      const lead = t.projects.find((proj) => proj.id === 'ARC-01') || t.projects[0];
      const cases = t.projects.filter(isCase);
      const rows = t.projects.filter((proj) => proj !== lead && !isCase(proj));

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
            leadLink.textContent = t.ui?.repoLink || 'Lihat repositori';
            leadLink.hidden = false;
          } else {
            leadLink.hidden = true;
          }
        }
        if (leadAsset.image?.src) {
          slotUpdates['work-2'] = {
            src: leadAsset.image.src,
            alt: lead.imageAlt || ''
          };
        }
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
              link.textContent = t.ui?.repoLink || 'Lihat repositori';
              li.append(link);
            }
            return li;
          })
        );
      }

      const caseGrid = document.querySelector('[data-field="case-grid"]');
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
    }

    if (t.contact) {
      setText('[data-field="contact-headline"]', t.contact.headline);
      setText('[data-field="contact-lead"]', t.contact.lead);
    }

    if (window.hallmarkSlots && Object.keys(slotUpdates).length) {
      const filtered = {};
      for (const [key, val] of Object.entries(slotUpdates)) {
        const existing = document.querySelector(`[data-slot="${key}"] > img`);
        if (!existing || existing.getAttribute('src') !== val.src) {
          filtered[key] = val;
        } else if (val.alt) {
          existing.alt = val.alt;
        }
      }
      if (Object.keys(filtered).length) window.hallmarkSlots(filtered);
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

  // 7. Hydrate from single bilingual JSON data file (data/portfolio.json)
  fetch('./data/portfolio.json')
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
