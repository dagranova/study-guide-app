const startStudyGuideApp = () => {
  if ('scrollRestoration' in window.history) {
    window.history.scrollRestoration = 'manual';
  }
  window.scrollTo(0, 0);
  document.querySelectorAll('.dashboard-main, .subject-main, .main-content').forEach(main => {
    main.style.transform = 'translateX(0)';
    main.style.opacity = '1';
  });
  document.querySelectorAll('.dashboard-main, .subject-main, .main-content').forEach(main => {
    main.addEventListener('animationend', () => {
      main.style.willChange = 'auto';
    }, { once: true });
  });

  document.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return;
    const interactiveTarget = event.target.closest('button, a, [role="button"]');
    if (!interactiveTarget) return;
    if (typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(15);
      } catch (error) {
        console.debug('Haptic feedback unavailable.', error);
      }
    }
  });

  const bottomNav = document.querySelector('.bottom-nav');
  if (bottomNav) {
    let previousScrollY = window.scrollY;
    let scrollFrame = 0;
    let suppressScrollHandling = false;
    const showBottomNav = () => {
      bottomNav.classList.remove('nav-hidden');
      bottomNav.style.pointerEvents = 'auto';
    };
    showBottomNav();
    window.addEventListener('pageshow', () => {
      suppressScrollHandling = true;
      window.scrollTo(0, 0);
      showBottomNav();
      window.requestAnimationFrame(() => { suppressScrollHandling = false; });
    });
    window.addEventListener('popstate', () => {
      suppressScrollHandling = true;
      window.scrollTo(0, 0);
      showBottomNav();
      window.requestAnimationFrame(() => { suppressScrollHandling = false; });
    });
    document.addEventListener('click', event => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!link) return;
      const href = link.getAttribute('href') || '';
      if (href.startsWith('#')) return;
      suppressScrollHandling = true;
      showBottomNav();
      window.scrollTo(0, 0);
    }, true);
    window.addEventListener('scroll', () => {
      if (scrollFrame) return;
      scrollFrame = window.requestAnimationFrame(() => {
        scrollFrame = 0;
        if (suppressScrollHandling) {
          previousScrollY = Math.max(0, window.scrollY);
          return;
        }
        const activeElement = document.activeElement;
        if (activeElement?.matches('input, textarea, [contenteditable="true"]') ||
            window.visualViewport?.height < window.innerHeight * 0.75) {
          showBottomNav();
          previousScrollY = Math.max(0, window.scrollY);
          return;
        }
        const currentScrollY = window.scrollY;
        const difference = currentScrollY - previousScrollY;
        if (difference > 10 && currentScrollY > 80) {
          bottomNav.classList.add('nav-hidden');
          bottomNav.style.pointerEvents = 'none';
        } else if (difference < -10 || currentScrollY <= 80) {
          showBottomNav();
        }
        previousScrollY = Math.max(0, currentScrollY);
      });
    }, { passive: true });
  }

  const setupSearchDelegation = () => {
    if (document.documentElement.dataset.searchDelegationReady === 'true') return;

    document.addEventListener('click', event => {
      const target = event.target;
      const searchButton = target instanceof Element ? target.closest('.capsule-search') : null;
      if (!searchButton) return;

      console.log('Search clicked');
      searchButton.classList.add('search-active');
      searchButton.setAttribute('aria-expanded', 'true');

      const searchModal = document.getElementById('search-modal');
      const searchInput = document.getElementById('search-input');
      const searchResults = document.getElementById('search-results');
      if (!searchModal || !searchInput || !searchResults) {
        console.error('Search modal markup is incomplete on this page.');
        return;
      }

      searchInput.value = '';
      searchResults.replaceChildren();
      if (!searchModal.open) {
        try {
          if (typeof searchModal.showModal === 'function') {
            searchModal.showModal();
          } else {
            searchModal.setAttribute('open', '');
            searchModal.classList.add('search-open');
          }
        } catch (error) {
          console.warn('Unable to open the native search dialog; using the visible fallback.', error);
          searchModal.setAttribute('open', '');
          searchModal.classList.add('search-open');
        }
      }
      searchInput.focus();
    });

    document.documentElement.dataset.searchDelegationReady = 'true';
  };
  setupSearchDelegation();
  window.setTimeout(setupSearchDelegation, 200);
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      document.querySelector('.capsule-search')?.click();
    }
  });

  const root = document.documentElement;
  const progressKeys = ['studyStreak', 'lastVisitDate', 'lastSubject', 'viewedLessons'];
  const pageName = window.location.pathname.split('/').pop() || 'index.html';
  const subject = pageName.replace(/\.html$/, '');
  const isHome = pageName === 'index.html' || pageName === '';
  const sections = [...document.querySelectorAll('.subject-main .lesson-section, .main-content .lesson-section')];
  const minFontSize = 14;
  const maxFontSize = 22;
  const savedFontSize = Number.parseInt(localStorage.getItem('fontSizePref') || '16', 10);
  let fontSize = Number.isFinite(savedFontSize)
    ? Math.min(maxFontSize, Math.max(minFontSize, savedFontSize))
    : 16;
  const applyFontSize = () => {
    root.style.setProperty('--base-font-size', `${fontSize}px`);
    const value = document.getElementById('font-size-value');
    if (value) value.textContent = `${fontSize}px`;
  };
  applyFontSize();

  const readViewedLessons = () => {
    try {
      const stored = JSON.parse(localStorage.getItem('viewedLessons') || '{}');
      return stored && typeof stored === 'object' && !Array.isArray(stored) ? stored : {};
    } catch (error) {
      console.warn('Ignoring invalid saved lesson progress.', error);
      return {};
    }
  };

  const readRecentlyViewed = () => {
    try {
      const stored = JSON.parse(localStorage.getItem('recentlyViewed') || '[]');
      return Array.isArray(stored)
        ? stored.filter(item => item && typeof item.url === 'string' && typeof item.title === 'string').slice(0, 3)
        : [];
    } catch (error) {
      console.warn('Ignoring invalid recently viewed history.', error);
      return [];
    }
  };

  const saveRecentlyViewed = () => {
    if (!sections.length || isHome || pageName === 'settings.html') return;
    let sectionId = window.location.hash.slice(1);
    try {
      sectionId = decodeURIComponent(sectionId);
    } catch (error) {
      console.warn('Ignoring an invalid lesson URL fragment.', error);
      sectionId = '';
    }
    const section = sectionId ? document.getElementById(sectionId) : null;
    const title = section?.querySelector('h2')?.textContent.trim() ||
      document.querySelector('.app-bar-title')?.textContent.trim() ||
      document.title;
    const url = `${pageName}${window.location.hash}`;
    const recent = readRecentlyViewed().filter(item => item.url !== url);
    recent.unshift({ url, title });
    localStorage.setItem('recentlyViewed', JSON.stringify(recent.slice(0, 3)));
  };

  let viewedLessons = readViewedLessons();

  const showToast = message => {
    let toast = document.querySelector('.app-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'app-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.append(toast);
    }
    toast.textContent = message;
    toast.classList.add('visible');
    window.clearTimeout(showToast.timeoutId);
    showToast.timeoutId = window.setTimeout(() => toast.classList.remove('visible'), 2000);
  };

  const showDialog = ({ title, message, confirmLabel, cancelLabel, danger = false, onConfirm }) => {
    const dialog = document.createElement('dialog');
    dialog.className = 'app-dialog';
    const content = document.createElement('div');
    content.className = 'app-dialog-content';
    const heading = document.createElement('h2');
    heading.textContent = title;
    const body = document.createElement('p');
    body.textContent = message;
    const actions = document.createElement('div');
    actions.className = 'app-dialog-actions';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'dialog-button';
    cancel.textContent = cancelLabel;
    const confirm = document.createElement('button');
    confirm.type = 'button';
    confirm.className = danger ? 'dialog-button danger' : 'dialog-button primary';
    confirm.textContent = confirmLabel;
    actions.append(cancel, confirm);
    content.append(heading, body, actions);
    dialog.append(content);
    document.body.append(dialog);

    return new Promise(resolve => {
      let completed = false;
      const finish = result => {
        if (completed) return;
        completed = true;
        dialog.close();
        dialog.remove();
        resolve(result);
      };
      cancel.addEventListener('click', () => finish(false), { once: true });
      confirm.addEventListener('click', () => {
        finish(true);
        if (onConfirm) onConfirm();
      }, { once: true });
      dialog.addEventListener('cancel', event => {
        event.preventDefault();
        finish(false);
      }, { once: true });
      dialog.addEventListener('click', event => {
        if (event.target === dialog) finish(false);
      });
      dialog.showModal();
    });
  };

  const parseVersion = version => {
    if (typeof version !== 'string' || !/^\d+(?:\.\d+){0,3}$/.test(version)) return null;
    return version.split('.').map(part => Number.parseInt(part, 10));
  };

  const isNewerVersion = (candidate, current) => {
    const nextParts = parseVersion(candidate);
    const currentParts = parseVersion(current);
    if (!nextParts || !currentParts) return false;
    const length = Math.max(nextParts.length, currentParts.length);
    for (let index = 0; index < length; index += 1) {
      const nextPart = nextParts[index] || 0;
      const currentPart = currentParts[index] || 0;
      if (nextPart !== currentPart) return nextPart > currentPart;
    }
    return false;
  };

  const otaBaseUrl = 'https://raw.githubusercontent.com/dagranova/study-guide-app/main/www';
  const updateAppVersionDisplay = async () => {
    const versionElements = [...document.querySelectorAll('[data-app-version]')];
    if (!versionElements.length) return;
    const installedVersion = localStorage.getItem('appVersion');
    if (installedVersion) {
      versionElements.forEach(element => { element.textContent = installedVersion; });
      return;
    }
    try {
      const response = await fetch(`version.json?ts=${Date.now()}`, { cache: 'no-store' });
      if (!response.ok) return;
      const manifest = await response.json();
      if (!parseVersion(manifest.version)) return;
      versionElements.forEach(element => { element.textContent = manifest.version; });
    } catch (error) {
      console.warn('Unable to read the bundled app version.', error);
    }
  };
  updateAppVersionDisplay();
  const otaFiles = [
    'index.html',
    'math.html',
    'coding.html',
    'social.html',
    'cwts.html',
    'settings.html',
    'css/style.css',
    'js/app.js',
    'js/search-index.js'
  ];

  const checkForUpdates = async ({ manual = false } = {}) => {
    try {
      const network = window.Capacitor?.Plugins?.Network;
      let connected = navigator.onLine !== false;
      if (network && typeof network.getStatus === 'function') {
        const status = await network.getStatus();
        connected = Boolean(status.connected);
      }
      if (!connected) return;

      const versionResponse = await fetch(`${otaBaseUrl}/version.json?ts=${Date.now()}`, { cache: 'no-store' });
      if (!versionResponse.ok) throw new Error(`Version check failed: HTTP ${versionResponse.status}`);
      const manifest = await versionResponse.json();
      if (!parseVersion(manifest.version)) throw new Error('The update manifest contains an invalid version.');

      const currentVersion = localStorage.getItem('appVersion') || '0.0';
      if (!isNewerVersion(manifest.version, currentVersion)) {
        if (manual) showToast('You are up to date');
        return;
      }

      const filesystem = window.Capacitor?.Plugins?.Filesystem;
      if (!filesystem || typeof filesystem.writeFile !== 'function') return;

      const files = await Promise.all(otaFiles.map(async path => {
        const response = await fetch(`${otaBaseUrl}/${path}?ts=${Date.now()}`, { cache: 'no-store' });
        if (!response.ok) throw new Error(`Update download failed for ${path}: HTTP ${response.status}`);
        return { path, data: await response.text() };
      }));

      await Promise.all(files.map(({ path, data }) => filesystem.writeFile({
        path: `study-guide-updates/${manifest.version}/${path}`,
        data,
        directory: 'DATA',
        encoding: 'utf8',
        recursive: true
      })));

      localStorage.setItem('appVersion', manifest.version);
      showToast('Update files saved');
      window.setTimeout(() => window.location.reload(), 900);
    } catch (error) {
      console.warn('Study Guide update check failed; continuing with bundled files.', error);
    }
  };
  window.checkForUpdates = () => checkForUpdates({ manual: true });
  checkForUpdates();

  const greetingEl = document.getElementById('greeting');
  if (greetingEl) {
    const hour = new Date().getHours();
    greetingEl.textContent = hour < 12 ? 'Good Morning!' : hour < 18 ? 'Good Afternoon!' : 'Good Evening!';
  }

  const countdownEl = document.getElementById('countdown');
  const countdownDesc = document.querySelector('[data-countdown-description]');
  const updateCountdown = () => {
    if (!countdownEl) return;
    const examDate = localStorage.getItem('examDate');
    const examName = (localStorage.getItem('examName') || '').trim();
    if (!examDate) {
      countdownEl.textContent = 'Set Exam Date';
      if (countdownDesc) countdownDesc.textContent = 'Open Settings';
      return;
    }
    const selected = new Date(`${examDate}T00:00:00`);
    if (Number.isNaN(selected.getTime())) {
      countdownEl.textContent = 'Set Exam Date';
      if (countdownDesc) countdownDesc.textContent = 'Open Settings';
      return;
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = Math.ceil((selected.getTime() - today.getTime()) / 86400000);
    const name = examName || 'Exam';
    countdownEl.textContent = days < 0 ? 'Exam passed' : days === 0 ? 'Today!' : `${days} ${days === 1 ? 'Day' : 'Days'} until ${name}`;
    if (countdownDesc) countdownDesc.textContent = selected.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  };
  if (countdownEl) {
    updateCountdown();
    window.setInterval(updateCountdown, 3600000);
  }

  const offlineBanner = document.createElement('div');
  offlineBanner.className = 'offline-banner';
  offlineBanner.setAttribute('role', 'status');
  offlineBanner.setAttribute('aria-live', 'polite');
  offlineBanner.textContent = 'You are offline';

  const setOfflineState = connected => {
    offlineBanner.classList.toggle('visible', !connected);
  };

  document.body.prepend(offlineBanner);
  if (window.Capacitor?.Plugins?.Network) {
    const network = window.Capacitor.Plugins.Network;
    if (typeof network.getStatus === 'function') {
      network.getStatus().then(status => setOfflineState(Boolean(status.connected))).catch(() => {});
    }
    if (typeof network.addListener === 'function') {
      try {
        network.addListener('networkStatusChange', status => setOfflineState(Boolean(status.connected)));
      } catch (error) {
        console.warn('Unable to listen for native network changes.', error);
      }
    }
  } else if (typeof navigator !== 'undefined' && 'onLine' in navigator) {
    setOfflineState(navigator.onLine);
    window.addEventListener('online', () => setOfflineState(true));
    window.addEventListener('offline', () => setOfflineState(false));
  }

  const updateStudyStreak = () => {
    const streakEl = document.getElementById('streak-value');
    const today = new Date();
    const dayKey = date => [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0')
    ].join('-');
    const todayKey = dayKey(today);
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const lastVisit = localStorage.getItem('lastVisitDate');
    const storedStreak = Number.parseInt(localStorage.getItem('studyStreak') || '', 10);
    let streak = Number.isFinite(storedStreak) && storedStreak >= 1 ? storedStreak : 1;
    const renderStreak = value => {
      if (!streakEl) return;
      const label = streakEl.querySelector('span') || streakEl;
      label.textContent = `${value} ${value === 1 ? 'Day' : 'Days'}`;
    };

    if (lastVisit === todayKey) {
      renderStreak(streak);
      return;
    }
    if (!lastVisit) {
      streak = 1;
    } else if (lastVisit === dayKey(yesterday)) {
      streak += 1;
    } else {
      streak = 1;
    }
    localStorage.setItem('studyStreak', String(streak));
    localStorage.setItem('lastVisitDate', todayKey);
    renderStreak(streak);
  };
  updateStudyStreak();

  document.querySelectorAll('.subject-card[href], .subject-nav a[href], .drawer a[href], .lesson-nav a[href$=".html"], .sidebar .lesson-nav a[href$=".html"]').forEach(link => {
    link.addEventListener('click', () => {
      const url = link.getAttribute('href');
      if (!url || url === 'index.html' || url === 'settings.html') return;
      let text = link.querySelector('h3')?.textContent?.trim();
      if (!text) {
        const fileName = url.split('/').pop().replace('.html', '');
        text = fileName.charAt(0).toUpperCase() + fileName.slice(1);
      }
      localStorage.setItem('lastSubject', url);
      localStorage.setItem('resumeUrl', url);
      localStorage.setItem('resumeText', text);
    });
  });

  const resumeText = document.getElementById('resume-text');
  const resumeLink = document.getElementById('resume-link');
  if (resumeText && resumeLink) {
    const savedUrl = localStorage.getItem('lastSubject');
    if (savedUrl) {
      const savedText = localStorage.getItem('resumeText') ||
        savedUrl.split('/').pop().replace('.html', '').replace(/^./, char => char.toUpperCase());
      resumeText.textContent = savedText;
      resumeLink.setAttribute('href', savedUrl);
    } else {
      resumeText.textContent = 'Start Learning';
      resumeLink.setAttribute('href', '#subjects-title');
    }
  }

  const subjectCards = [...document.querySelectorAll('.subject-card[data-subject]')];
  const updateDashboardProgress = () => {
    viewedLessons = readViewedLessons();
    subjectCards.forEach(card => {
      const subjectName = card.dataset.subject;
      const total = Number.parseInt(card.dataset.totalLessons || '0', 10);
      const completed = viewedLessons[subjectName] && typeof viewedLessons[subjectName] === 'object'
        ? Math.min(total, Object.values(viewedLessons[subjectName]).filter(Boolean).length)
        : 0;
      const percent = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;
      const progress = card.querySelector('.card-progress-track');
      const fill = card.querySelector('.card-progress-fill');
      const label = card.querySelector('[data-progress-label]');
      if (progress) progress.setAttribute('aria-valuenow', String(percent));
      if (fill) fill.style.width = `${percent}%`;
      if (label) label.textContent = `${completed} of ${total} ${total === 1 ? 'lesson' : 'lessons'} complete`;
      card.setAttribute('aria-label', `${subjectName}, ${percent}% complete`);
    });
  };
  updateDashboardProgress();

  const recentlyViewedList = document.getElementById('recently-viewed-list');
  if (recentlyViewedList) {
    const safeRecentItems = readRecentlyViewed().filter(item =>
      /^[a-z0-9-]+\.html(?:#[a-z0-9_-]+)?$/i.test(item.url)
    );
    safeRecentItems.forEach(item => {
      const listItem = document.createElement('li');
      const link = document.createElement('a');
      link.href = item.url;
      link.textContent = item.title;
      listItem.append(link);
      recentlyViewedList.append(listItem);
    });
    const emptyMessage = document.getElementById('recently-viewed-empty');
    if (emptyMessage) emptyMessage.hidden = safeRecentItems.length > 0;
  }

  const surpriseMeButton = document.getElementById('surprise-me');
  surpriseMeButton?.addEventListener('click', async () => {
    try {
      const files = [...new Set(subjectCards
        .map(card => card.getAttribute('href'))
        .filter(href => href && href.endsWith('.html')))];
      const lessonsByPage = await Promise.all(files.map(async file => {
        const response = await fetch(file, { cache: 'no-store' });
        if (!response.ok) throw new Error(`Unable to load ${file}: HTTP ${response.status}`);
        const markup = await response.text();
        const page = new DOMParser().parseFromString(markup, 'text/html');
        return [...page.querySelectorAll('.lesson-nav a[href^="#"], aside.sidebar a[href^="#"]')]
          .map(link => ({
            file,
            subject: file.replace(/\.html$/i, ''),
            anchor: link.getAttribute('href').slice(1)
          }));
      }));
      const allLessons = lessonsByPage.flat();
      const savedProgress = readViewedLessons();
      const uncompleted = allLessons.filter(lesson =>
        !savedProgress[lesson.subject]?.[lesson.anchor]
      );
      if (!uncompleted.length) {
        showToast('All lessons are complete');
        return;
      }
      const selected = uncompleted[Math.floor(Math.random() * uncompleted.length)];
      window.location.assign(`${selected.file}#${encodeURIComponent(selected.anchor)}`);
    } catch (error) {
      console.warn('Unable to build the uncompleted lesson list.', error);
      showToast('Unable to load lessons');
    }
  });

  const setLessonButtonState = (button, complete) => {
    button.textContent = complete ? 'Completed' : 'Mark as Done';
    button.classList.toggle('completed', complete);
    button.setAttribute('aria-label', complete ? 'Lesson completed' : 'Mark lesson as done');
    button.setAttribute('aria-pressed', String(complete));
    button.disabled = complete;
  };

  const triggerConfetti = () => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.className = 'confetti-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = width * scale;
    canvas.height = height * scale;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.scale(scale, scale);
    document.body.append(canvas);

    const colors = ['#6750A4', '#1976D2', '#2E6B3F', '#C45100'];
    const particles = Array.from({ length: 64 }, () => ({
      x: width / 2,
      y: height * 0.25,
      vx: (Math.random() - 0.5) * 10,
      vy: Math.random() * -7 - 2,
      size: Math.random() * 7 + 4,
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.2,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));
    let frame = 0;
    const animate = () => {
      context.clearRect(0, 0, width, height);
      particles.forEach(particle => {
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.vy += 0.16;
        particle.rotation += particle.spin;
        context.save();
        context.translate(particle.x, particle.y);
        context.rotate(particle.rotation);
        context.fillStyle = particle.color;
        context.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size * 0.65);
        context.restore();
      });
      frame += 1;
      if (frame < 100) window.requestAnimationFrame(animate);
      else canvas.remove();
    };
    window.requestAnimationFrame(animate);
  };

  const refreshLessonCompletionButtons = () => {
    viewedLessons = readViewedLessons();
    sections.forEach(section => {
      const button = section.querySelector('.mark-complete');
      if (button) setLessonButtonState(button, Boolean(viewedLessons[subject]?.[section.id]));
    });
  };

  if (sections.length) {
    sections.forEach((section, index) => {
      if (!section.id) section.id = `lesson-${index + 1}`;
      const subjectProgress = viewedLessons[subject];
      const isComplete = Boolean(subjectProgress && subjectProgress[section.id]);
      let button = section.querySelector('.mark-complete');
      if (!button) {
        button = document.createElement('button');
        button.type = 'button';
        button.className = 'mark-complete';
        section.append(button);
      }
      setLessonButtonState(button, isComplete);
      button.addEventListener('click', () => {
        viewedLessons = readViewedLessons();
        if (!viewedLessons[subject] || typeof viewedLessons[subject] !== 'object') {
          viewedLessons[subject] = {};
        }
        const wasComplete = Boolean(viewedLessons[subject][section.id]);
        viewedLessons[subject][section.id] = true;
        localStorage.setItem('viewedLessons', JSON.stringify(viewedLessons));
        setLessonButtonState(button, true);
        updateDashboardProgress();
        showToast('Lesson marked complete');
        if (!wasComplete && sections.every(lesson => viewedLessons[subject]?.[lesson.id])) {
          triggerConfetti();
        }
      });
    });
  }
  saveRecentlyViewed();

  const resetProgressButton = document.getElementById('reset-progress');
  if (resetProgressButton) {
    resetProgressButton.addEventListener('click', async () => {
      const confirmed = await showDialog({
        title: 'Reset Progress?',
        message: 'Are you sure? This will erase your streak and completed lessons.',
        confirmLabel: 'Reset',
        cancelLabel: 'Cancel',
        danger: true
      });
      if (!confirmed) return;

      progressKeys.forEach(key => localStorage.removeItem(key));
      viewedLessons = {};
      document.querySelectorAll('#streak-value, #viewed-lessons, #lessons-viewed, .viewed-lessons').forEach(counter => {
        counter.textContent = '0';
      });
      document.querySelectorAll('.mark-complete').forEach(button => {
        button.textContent = 'Mark as Done';
        button.classList.remove('completed');
        button.setAttribute('aria-pressed', 'false');
        button.disabled = false;
      });
      updateDashboardProgress();
      refreshLessonCompletionButtons();
      const resumeLabel = document.getElementById('resume-text');
      const resumeAnchor = document.getElementById('resume-link');
      if (resumeLabel) resumeLabel.textContent = 'Start Learning';
      if (resumeAnchor) resumeAnchor.setAttribute('href', '#subjects-title');
      showToast('Progress reset');
    });
  }

  const examNameInput = document.getElementById('exam-name');
  const examDateInput = document.getElementById('exam-date');
  if (examNameInput) {
    examNameInput.value = localStorage.getItem('examName') || '';
    examNameInput.addEventListener('input', () => {
      localStorage.setItem('examName', examNameInput.value.trim());
      window.dispatchEvent(new StorageEvent('storage', { key: 'examName' }));
    });
  }
  if (examDateInput) {
    examDateInput.value = localStorage.getItem('examDate') || '';
    examDateInput.addEventListener('change', () => {
      localStorage.setItem('examDate', examDateInput.value);
      window.dispatchEvent(new StorageEvent('storage', { key: 'examDate' }));
    });
  }

  const updateButton = document.getElementById('check-for-updates');
  updateButton?.addEventListener('click', () => checkForUpdates({ manual: true }));

  const shareButton = document.getElementById('share-app');
  shareButton?.addEventListener('click', async () => {
    const url = 'https://dagranova.github.io/study-guide-app/';
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = url;
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        document.body.append(textArea);
        textArea.select();
        const copied = document.execCommand('copy');
        textArea.remove();
        if (!copied) throw new Error('Clipboard copy was not permitted.');
      }
      showToast('Link Copied!');
    } catch (error) {
      console.error('Unable to copy the app link.', error);
      showToast('Unable to copy link');
    }
  });

  const clearCacheButton = document.getElementById('clear-cache');
  clearCacheButton?.addEventListener('click', async () => {
    const confirmed = await showDialog({
      title: 'Clear Cache?',
      message: 'This clears saved app data except your theme and color preferences.',
      confirmLabel: 'Clear',
      cancelLabel: 'Cancel',
      danger: true
    });
    if (!confirmed) return;
    const preserved = {
      theme: localStorage.getItem('theme'),
      colorTheme: localStorage.getItem('colorTheme'),
      fontSizePref: localStorage.getItem('fontSizePref'),
      accentColorPref: localStorage.getItem('accentColorPref')
    };
    localStorage.clear();
    Object.entries(preserved).forEach(([key, value]) => {
      if (value !== null) localStorage.setItem(key, value);
    });
    window.location.reload();
  });

  const backupButton = document.getElementById('backup-data');
  backupButton?.addEventListener('click', () => {
    try {
      const backup = {};
      for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index);
        if (key !== null) backup[key] = localStorage.getItem(key);
      }
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const downloadUrl = URL.createObjectURL(blob);
      const downloadLink = document.createElement('a');
      downloadLink.href = downloadUrl;
      downloadLink.download = 'study-guide-backup.json';
      document.body.append(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
      showToast('Backup downloaded');
    } catch (error) {
      console.error('Unable to back up study data.', error);
      showToast('Unable to create backup');
    }
  });

  const restoreButton = document.getElementById('restore-data');
  const restoreFileInput = document.getElementById('restore-data-file');
  restoreButton?.addEventListener('click', () => restoreFileInput?.click());
  restoreFileInput?.addEventListener('change', () => {
    const file = restoreFileInput.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const backup = JSON.parse(String(reader.result));
        if (!backup || typeof backup !== 'object' || Array.isArray(backup)) {
          throw new Error('The backup must contain a JSON object.');
        }
        const entries = Object.entries(backup);
        if (entries.some(([key, value]) => !key || typeof value !== 'string')) {
          throw new Error('The backup contains an invalid storage entry.');
        }
        localStorage.clear();
        entries.forEach(([key, value]) => localStorage.setItem(key, value));
        window.location.reload();
      } catch (error) {
        console.error('Unable to restore study data.', error);
        showToast('Invalid backup file');
        restoreFileInput.value = '';
      }
    };
    reader.onerror = () => {
      console.error('Unable to read the selected backup file.', reader.error);
      showToast('Unable to read backup file');
      restoreFileInput.value = '';
    };
    reader.readAsText(file);
  });

  window.addEventListener('storage', event => {
    if (event.key === 'examDate' || event.key === 'examName' || event.key === null) {
      updateCountdown();
    }
    if (event.key === 'viewedLessons' || event.key === null) {
      updateDashboardProgress();
      refreshLessonCompletionButtons();
    }
    if (event.key === 'lastSubject' || event.key === null) {
      const savedSubject = localStorage.getItem('lastSubject');
      const resumeLabel = document.getElementById('resume-text');
      const resumeAnchor = document.getElementById('resume-link');
      if (resumeLabel && resumeAnchor) {
        resumeLabel.textContent = savedSubject
          ? localStorage.getItem('resumeText') || savedSubject.split('/').pop().replace('.html', '')
          : 'Start Learning';
        resumeAnchor.setAttribute('href', savedSubject || '#subjects-title');
      }
    }
    if (event.key === 'studyStreak' || event.key === 'lastVisitDate' || event.key === null) {
      const streakValue = localStorage.getItem('studyStreak');
      const streakElement = document.getElementById('streak-value');
      if (streakElement) {
        const streak = Number.parseInt(streakValue || '0', 10);
        const safeStreak = Number.isFinite(streak) && streak >= 0 ? streak : 0;
        const label = streakElement.querySelector('span') || streakElement;
        label.textContent = `${safeStreak} ${safeStreak === 1 ? 'Day' : 'Days'}`;
      }
    }
  });

  const systemMedia = typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;
  const applyTheme = mode => {
    root.setAttribute('data-theme', mode === 'system' ? (systemMedia?.matches ? 'dark' : 'light') : mode);
    document.querySelectorAll('.theme-option').forEach(button => {
      const active = button.dataset.theme === mode;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  };
  const savedTheme = localStorage.getItem('theme') || 'system';
  applyTheme(savedTheme);
  document.querySelectorAll('.theme-option').forEach(button => {
    button.addEventListener('click', () => {
      localStorage.setItem('theme', button.dataset.theme);
      applyTheme(button.dataset.theme);
    });
  });
  const legacyThemeToggle = document.querySelector('.theme-toggle');
  if (legacyThemeToggle) {
    legacyThemeToggle.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      localStorage.setItem('theme', next);
      applyTheme(next);
    });
  }
  if (systemMedia && typeof systemMedia.addEventListener === 'function') {
    systemMedia.addEventListener('change', () => {
      if ((localStorage.getItem('theme') || 'system') === 'system') applyTheme('system');
    });
  } else if (systemMedia && typeof systemMedia.addListener === 'function') {
    systemMedia.addListener(() => {
      if ((localStorage.getItem('theme') || 'system') === 'system') applyTheme('system');
    });
  }

  const colorPresets = {
    default: { primary: '#6750A4', container: '#EADDFF', onContainer: '#21005D' },
    sits: { primary: '#0F2C59', container: '#E8EDF5', onContainer: '#0F2C59' },
    rizal: { primary: '#2E6B3F', container: '#DCEADF', onContainer: '#173B24' },
    coding: { primary: '#1976D2', container: '#D9E9FF', onContainer: '#0A3D7A' }
  };
  window.updateColorTheme = presetName => {
    const selected = colorPresets[presetName] ? presetName : 'default';
    const preset = colorPresets[selected];
    root.style.setProperty('--primary-color', preset.primary);
    root.style.setProperty('--primary', preset.primary);
    root.style.setProperty('--primary-container', preset.container);
    root.style.setProperty('--on-primary-container', preset.onContainer);
    localStorage.setItem('colorTheme', selected);
    document.querySelectorAll('.color-option').forEach(button => {
      const active = button.dataset.color === selected;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  };
  window.updateColorTheme(localStorage.getItem('colorTheme') || 'default');
  const accentColors = {
    violet: '#6750A4',
    blue: '#1976D2',
    green: '#2E6B3F',
    orange: '#C45100'
  };
  const applyAccentColor = colorName => {
    const color = accentColors[colorName];
    if (!color) return;
    root.style.setProperty('--primary-color', color);
    root.style.setProperty('--primary', color);
    document.querySelectorAll('.accent-color-option').forEach(button => {
      const active = button.dataset.accentColor === colorName;
      button.setAttribute('aria-pressed', String(active));
    });
  };
  const savedAccentColor = localStorage.getItem('accentColorPref');
  if (savedAccentColor) applyAccentColor(savedAccentColor);
  document.querySelectorAll('.accent-color-option').forEach(button => {
    button.addEventListener('click', () => {
      const colorName = button.dataset.accentColor;
      localStorage.setItem('accentColorPref', colorName);
      applyAccentColor(colorName);
    });
  });
  document.querySelectorAll('.color-option').forEach(button => {
    button.addEventListener('click', () => {
      localStorage.removeItem('accentColorPref');
      window.updateColorTheme(button.dataset.color);
      document.querySelectorAll('.accent-color-option').forEach(option => {
        option.setAttribute('aria-pressed', 'false');
      });
    });
  });

  document.getElementById('font-size-decrease')?.addEventListener('click', () => {
    fontSize = Math.max(minFontSize, fontSize - 1);
    localStorage.setItem('fontSizePref', String(fontSize));
    applyFontSize();
  });
  document.getElementById('font-size-increase')?.addEventListener('click', () => {
    fontSize = Math.min(maxFontSize, fontSize + 1);
    localStorage.setItem('fontSizePref', String(fontSize));
    applyFontSize();
  });

  const drawer = document.querySelector('.drawer');
  const drawerBackdrop = document.querySelector('.drawer-backdrop');
  const menuButton = document.querySelector('.menu-btn');
  const lessonDrawer = document.querySelector('.subject-layout > .lesson-nav, .subject-layout > .sidebar');
  const lessonBackdrop = document.querySelector('.nav-backdrop, .mobile-backdrop');
  const closeDrawers = () => {
    document.body.classList.remove('drawer-open', 'nav-open');
    lessonDrawer?.classList.remove('sidebar--open');
    if (menuButton) menuButton.setAttribute('aria-expanded', 'false');
    if (lessonBackdrop) lessonBackdrop.setAttribute('hidden', '');
  };
  if (menuButton && (drawer || lessonDrawer)) {
    menuButton.addEventListener('click', () => {
      const openClass = drawer ? 'drawer-open' : 'nav-open';
      const open = document.body.classList.toggle(openClass);
      if (lessonDrawer?.classList.contains('sidebar')) {
        lessonDrawer.classList.toggle('sidebar--open', open);
      }
      menuButton.setAttribute('aria-expanded', String(open));
      if (lessonBackdrop) {
        if (open) lessonBackdrop.removeAttribute('hidden');
        else lessonBackdrop.setAttribute('hidden', '');
      }
    });
  }
  drawerBackdrop?.addEventListener('click', closeDrawers);
  lessonBackdrop?.addEventListener('click', closeDrawers);
  document.querySelectorAll('.drawer a, .lesson-nav a').forEach(link => link.addEventListener('click', closeDrawers));

  const focusModeButton = document.querySelector('.focus-mode-toggle');
  const setFocusMode = enabled => {
    document.body.classList.toggle('focus-mode', enabled);
    if (!enabled) {
      document.querySelector('.bottom-nav')?.classList.remove('nav-hidden');
    }
    if (focusModeButton) {
      focusModeButton.setAttribute('aria-pressed', String(enabled));
      focusModeButton.setAttribute('aria-label', enabled ? 'Exit Focus Mode' : 'Enter Focus Mode');
    }
  };
  setFocusMode(document.body.classList.contains('focus-mode'));
  focusModeButton?.addEventListener('click', event => {
    event.stopPropagation();
    setFocusMode(!document.body.classList.contains('focus-mode'));
  });
  document.addEventListener('click', event => {
    if (!document.body.classList.contains('focus-mode')) return;
    if (event.target instanceof Element && event.target.closest('.focus-mode-toggle')) return;
    setFocusMode(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && document.body.classList.contains('focus-mode')) {
      setFocusMode(false);
    }
  });

  const backButton = document.querySelector('.back-button');
  if (backButton && !isHome) {
    backButton.hidden = false;
    backButton.addEventListener('click', () => {
      if (window.history.length > 1) window.history.back();
      else window.location.assign('index.html');
    });
  }

  if (window.Capacitor?.Plugins?.App) {
    const appPlugin = window.Capacitor.Plugins.App;
    if (typeof appPlugin.addListener === 'function') {
      try {
        const listener = appPlugin.addListener('backButton', () => {
          if (window.history.length > 1) {
            window.history.back();
          } else if (isHome && window.Capacitor?.Plugins?.App &&
              typeof window.Capacitor.Plugins.App.exitApp === 'function') {
            try {
              window.Capacitor.Plugins.App.exitApp();
            } catch (error) {
              console.error('Unable to exit the native app.', error);
            }
          }
        });
        if (listener && typeof listener.catch === 'function') {
          listener.catch(error => console.error('Unable to register the native back button handler.', error));
        }
      } catch (error) {
        console.error('Unable to register the native back button handler.', error);
      }
    }
  }

  const copyButtons = [];
  document.querySelectorAll('pre').forEach(pre => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy-code-button';
    button.textContent = 'Copy';
    button.setAttribute('aria-label', 'Copy code');
    pre.append(button);
    copyButtons.push({ pre, button });
  });
  copyButtons.forEach(({ pre, button }) => {
    button.addEventListener('click', async () => {
      const copySource = pre.cloneNode(true);
      copySource.querySelectorAll('.copy-code-button').forEach(copyButton => copyButton.remove());
      const text = copySource.textContent;
      try {
        if (navigator.clipboard?.writeText) {
          try {
            await navigator.clipboard.writeText(text);
          } catch (clipboardError) {
            const textArea = document.createElement('textarea');
            textArea.value = text;
            textArea.style.position = 'fixed';
            textArea.style.opacity = '0';
            document.body.append(textArea);
            textArea.select();
            const copied = document.execCommand('copy');
            textArea.remove();
            if (!copied) throw clipboardError;
          }
        } else {
          const textArea = document.createElement('textarea');
          textArea.value = text;
          textArea.style.position = 'fixed';
          textArea.style.opacity = '0';
          document.body.append(textArea);
          textArea.select();
          const copied = document.execCommand('copy');
          textArea.remove();
          if (!copied) throw new Error('Clipboard copy was not permitted.');
        }
        button.textContent = 'Copied!';
        button.setAttribute('aria-label', 'Code copied');
        window.setTimeout(() => {
          button.textContent = 'Copy';
          button.setAttribute('aria-label', 'Copy code');
        }, 1800);
      } catch (error) {
        console.error('Unable to copy the code block.', error);
        showToast('Copy failed. Select and copy the code manually.');
      }
    });
  });

  const openFlashcards = section => {
    const terms = [];
    section.querySelectorAll('strong, b').forEach(element => {
      const text = element.textContent.replace(/\s+/g, ' ').trim();
      if (text && !terms.includes(text)) terms.push(text);
    });
    if (!terms.length) {
      showToast('No flashcard terms found');
      return;
    }

    const dialog = document.createElement('dialog');
    dialog.className = 'app-dialog flashcard-dialog';
    dialog.innerHTML = `
      <div class="flashcard-dialog-content">
        <div class="flashcard-heading">
          <h2>Test Me</h2>
          <button class="icon-btn flashcard-close" type="button" aria-label="Close flashcards">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m18.3 5.71-1.42-1.42L12 9.17 7.12 4.29 5.7 5.71 10.59 10.6 5.7 15.47l1.42 1.42L12 12.01l4.88 4.88 1.42-1.42-4.88-4.88 4.88-4.88Z"/></svg>
          </button>
        </div>
        <div class="flashcard-counter"></div>
        <button class="flashcard" type="button" aria-label="Flip flashcard">
          <span class="flashcard-front"></span>
          <span class="flashcard-back" aria-hidden="true">Recall this term</span>
        </button>
        <div class="flashcard-actions">
          <button class="dialog-button flashcard-prev" type="button">Previous</button>
          <button class="dialog-button primary flashcard-next" type="button">Next</button>
        </div>
      </div>
    `;
    document.body.append(dialog);
    let index = 0;
    const card = dialog.querySelector('.flashcard');
    const front = dialog.querySelector('.flashcard-front');
    const back = dialog.querySelector('.flashcard-back');
    const counter = dialog.querySelector('.flashcard-counter');
    const renderCard = () => {
      card.classList.remove('flipped');
      front.textContent = terms[index];
      back.textContent = 'Recall this term';
      counter.textContent = `${index + 1} / ${terms.length}`;
    };
    card.addEventListener('click', () => {
      card.classList.toggle('flipped');
      back.setAttribute('aria-hidden', String(!card.classList.contains('flipped')));
    });
    dialog.querySelector('.flashcard-next').addEventListener('click', () => {
      index = (index + 1) % terms.length;
      renderCard();
    });
    dialog.querySelector('.flashcard-prev').addEventListener('click', () => {
      index = (index - 1 + terms.length) % terms.length;
      renderCard();
    });
    const close = () => {
      dialog.close();
      dialog.remove();
    };
    dialog.querySelector('.flashcard-close').addEventListener('click', close);
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      close();
    });
    dialog.addEventListener('click', event => {
      if (event.target === dialog) close();
    });
    renderCard();
    dialog.showModal();
  };

  sections.forEach(section => {
    let testButton = section.querySelector('.test-me-button');
    if (!testButton) {
      testButton = document.createElement('button');
      testButton.type = 'button';
      testButton.className = 'test-me-button';
      testButton.textContent = 'Test Me';
      section.append(testButton);
    }
    testButton.addEventListener('click', () => openFlashcards(section));
  });

  const subjectPageNames = ['coding.html', 'social.html', 'cwts.html', 'math.html'];
  if (subjectPageNames.includes(pageName)) {
    let scrollButton = document.querySelector('.scroll-to-top');
    if (!scrollButton) {
      scrollButton = document.createElement('button');
      scrollButton.type = 'button';
      scrollButton.className = 'scroll-to-top';
      scrollButton.setAttribute('aria-label', 'Scroll to top');
      scrollButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 5-7 7 1.41 1.41L11 8.83V19h2V8.83l4.59 4.58L19 12l-7-7Z"/></svg>';
      document.body.append(scrollButton);
    }
    const updateScrollButton = () => scrollButton.classList.toggle('visible', window.scrollY > 300);
    window.addEventListener('scroll', updateScrollButton, { passive: true });
    updateScrollButton();
    scrollButton.addEventListener('click', () => {
      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  }

  if (sections.length) {
    const progressTrack = document.createElement('div');
    progressTrack.className = 'reading-progress-track';
    progressTrack.setAttribute('role', 'progressbar');
    progressTrack.setAttribute('aria-label', 'Reading progress');
    progressTrack.setAttribute('aria-valuemin', '0');
    progressTrack.setAttribute('aria-valuemax', '100');
    const progressFill = document.createElement('div');
    progressFill.className = 'reading-progress-fill';
    progressTrack.append(progressFill);
    document.body.prepend(progressTrack);

    const updateReadingProgress = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const value = scrollable > 0 ? Math.min(100, Math.round((window.scrollY / scrollable) * 100)) : 0;
      progressFill.style.width = `${value}%`;
      progressTrack.setAttribute('aria-valuenow', String(value));
    };
    let updateScheduled = false;
    const scheduleReadingProgressUpdate = () => {
      if (updateScheduled) return;
      updateScheduled = true;
      const update = () => {
        updateScheduled = false;
        updateReadingProgress();
      };
      if (typeof window.requestAnimationFrame === 'function') window.requestAnimationFrame(update);
      else window.setTimeout(update, 16);
    };
    window.addEventListener('scroll', scheduleReadingProgressUpdate, { passive: true });
    window.addEventListener('resize', scheduleReadingProgressUpdate);
    updateReadingProgress();
  }

  const searchModal = document.getElementById('search-modal');
  const searchInput = document.getElementById('search-input');
  const searchResults = document.getElementById('search-results');
  const searchIndex = Array.isArray(window.STUDY_SEARCH_INDEX) ? window.STUDY_SEARCH_INDEX : [];
  const renderSearchMessage = message => {
    if (!searchResults) return;
    searchResults.replaceChildren();
    const empty = document.createElement('li');
    empty.className = 'search-empty';
    empty.textContent = message;
    searchResults.append(empty);
  };
  const renderSearchResults = () => {
    if (!searchInput || !searchResults) return;
    const query = searchInput.value.trim().toLocaleLowerCase();
    if (!query) {
      searchResults.replaceChildren();
      return;
    }

    const matches = searchIndex.filter(item => {
      const searchableText = [item.title, item.subject, item.text].join(' ').toLocaleLowerCase();
      return searchableText.includes(query);
    });

    searchResults.replaceChildren();
    if (!matches.length) {
      renderSearchMessage('No matches found.');
      return;
    }

    matches.forEach(item => {
      const listItem = document.createElement('li');
      const result = document.createElement('a');
      const title = document.createElement('span');
      const badge = document.createElement('span');
      const samePage = item.file === pageName;
      result.className = 'search-result';
      result.href = samePage ? `#${item.anchor}` : `${item.file}#${encodeURIComponent(item.anchor)}`;
      title.className = 'search-result-title';
      title.textContent = item.title;
      badge.className = 'search-subject-badge';
      badge.textContent = item.subject;
      result.append(title, badge);
      result.addEventListener('click', event => {
        if (!samePage) return;
        const target = document.getElementById(item.anchor);
        if (!target) return;
        event.preventDefault();
        closeSearchModal();
        const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      });
      listItem.append(result);
      searchResults.append(listItem);
    });
  };

  const searchButton = document.querySelector('.capsule-search');
  const searchCloseButton = document.querySelector('.search-close');
  const closeSearchModal = () => {
    if (!searchModal) return;
    if (typeof searchModal.close === 'function' && searchModal.open) {
      searchModal.close();
    } else {
      searchModal.removeAttribute('open');
      searchModal.classList.remove('search-open');
      searchButton?.classList.remove('search-active');
      searchButton?.setAttribute('aria-expanded', 'false');
    }
  };
  if (searchModal) {
    searchModal.addEventListener('close', () => {
      searchModal.classList.remove('search-open');
      searchButton?.classList.remove('search-active');
      searchButton?.setAttribute('aria-expanded', 'false');
    });
  }
  if (searchModal && searchInput && searchResults) {
    searchCloseButton?.addEventListener('click', closeSearchModal);
    searchInput.addEventListener('input', renderSearchResults);
    searchModal.addEventListener('click', event => {
      if (event.target === searchModal) closeSearchModal();
    });
  }

  const navLinks = [...document.querySelectorAll('.lesson-nav a[href^="#"]')];
  if (navLinks.length && 'IntersectionObserver' in window) {
    const observedSections = [...document.querySelectorAll('.lesson-section')];
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          navLinks.forEach(link => {
            const active = link.getAttribute('href') === `#${entry.target.id}`;
            link.classList.toggle('active', active);
            if (active) link.setAttribute('aria-current', 'page');
            else link.removeAttribute('aria-current');
          });
        }
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    observedSections.forEach(section => observer.observe(section));
  }
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startStudyGuideApp, { once: true });
} else {
  startStudyGuideApp();
}
